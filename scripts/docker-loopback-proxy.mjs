/**
 * MIN-1174 — publishes the local Supabase stack on 127.0.0.1 on Windows.
 *
 * Docker Desktop ignores the loopback network's default address (MIN-1162),
 * and the Supabase CLI publishes its ports without one (`-p 54321:8000`). On
 * macOS and Linux a `docker` script first on PATH adds the address
 * (`loopbackDockerWrapper`). On Windows the CLI only starts `docker.exe`, and
 * no script can stand in for it.
 *
 * This proxy works one level lower, on the Docker Engine API, so it serves
 * every client the CLI runs (the `docker` command and its Go helper alike):
 * the CLI gets `DOCKER_HOST` pointing at a named pipe of this process, which
 * forwards each request to the real engine unchanged, except
 * `POST /containers/create`, whose published ports without an address get
 * 127.0.0.1. Streams, attach and exec upgrades pass through as raw bytes.
 *
 * The bootstrap runs the Supabase CLI with `spawnSync`, which blocks its event
 * loop, so the proxy serves from a worker thread (`startLoopbackDockerProxy`).
 */

import { randomBytes } from "node:crypto";
import { createServer, request as httpRequest } from "node:http";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

/** The address every published port without one gets. */
export const PROXY_LOOPBACK_ADDRESS = "127.0.0.1";

/** `/containers/create`, with or without the API version prefix the client negotiated. */
const CREATE_PATH = /^(?:\/v[0-9.]+)?\/containers\/create(?:\?|$)/;

/** Whether a request creates a container, the only request whose body changes. */
export function isContainerCreate(method, url) {
  return method === "POST" && CREATE_PATH.test(url ?? "");
}

/**
 * The `containers/create` body with 127.0.0.1 as the address of every
 * published port that names none (`HostIp` empty or missing). Ports already
 * bound to an address keep it. Returns the body unchanged when it is not a
 * JSON object.
 */
export function loopbackCreateBody(body) {
  let config;
  try {
    config = JSON.parse(body);
  } catch {
    return body;
  }
  const bindings = config?.HostConfig?.PortBindings;
  if (!bindings || typeof bindings !== "object") return body;
  let changed = false;
  for (const list of Object.values(bindings)) {
    if (!Array.isArray(list)) continue;
    for (const binding of list) {
      if (binding && typeof binding === "object" && !binding.HostIp) {
        binding.HostIp = PROXY_LOOPBACK_ADDRESS;
        changed = true;
      }
    }
  }
  return changed ? JSON.stringify(config) : body;
}

/**
 * How Node reaches a Docker endpoint (`DOCKER_HOST` syntax): a named pipe
 * (`npipe:////./pipe/docker_engine`) or a Unix socket
 * (`unix:///var/run/docker.sock`). Null for anything else, TCP included: a
 * TCP endpoint may need TLS, which this proxy does not speak.
 */
export function dockerSocketPath(host) {
  const value = String(host ?? "").trim();
  if (value.startsWith("npipe://")) {
    const pipe = value.slice("npipe://".length).replaceAll("/", "\\");
    return /^\\\\[.]\\pipe\\[^\\]+$/.test(pipe) ? pipe : null;
  }
  if (value.startsWith("unix://")) {
    const path = value.slice("unix://".length);
    return path.startsWith("/") ? path : null;
  }
  return null;
}

/** A private endpoint for the proxy: a named pipe on Windows, a socket in `folder` elsewhere. */
export function proxyEndpoint(platform, folder, token = randomBytes(12).toString("hex")) {
  if (platform === "win32") {
    return { socketPath: `\\\\.\\pipe\\minddy-docker-${token}`, dockerHost: `npipe:////./pipe/minddy-docker-${token}` };
  }
  const socketPath = `${folder}/docker.sock`;
  return { socketPath, dockerHost: `unix://${socketPath}` };
}

/** The request line and headers of a response, for a socket the server no longer frames. */
function rawHead(response) {
  const lines = [`HTTP/${response.httpVersion} ${response.statusCode} ${response.statusMessage ?? ""}`];
  for (let index = 0; index < response.rawHeaders.length; index += 2) {
    lines.push(`${response.rawHeaders[index]}: ${response.rawHeaders[index + 1]}`);
  }
  return `${lines.join("\r\n")}\r\n\r\n`;
}

/**
 * An HTTP server, not yet listening, that forwards every request to the
 * Docker engine at `upstream` (a socket path) and rewrites container creation
 * with `loopbackCreateBody`.
 */
export function createLoopbackDockerProxy(upstream) {
  const forward = (req, headers, onResponse, onUpgrade) => {
    const outgoing = httpRequest({ socketPath: upstream, method: req.method, path: req.url, headers, agent: false });
    outgoing.on("response", onResponse);
    if (onUpgrade) outgoing.on("upgrade", onUpgrade);
    return outgoing;
  };

  const server = createServer((req, res) => {
    const fail = () => {
      if (!res.headersSent) res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "minddy's Docker proxy could not reach the Docker engine." }));
    };
    const relay = (upstreamResponse) => {
      res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.statusMessage, upstreamResponse.rawHeaders);
      // `docker run` waits for the headers of its long `/wait` request before
      // it starts the container: they go out now, not with the first byte.
      res.flushHeaders();
      upstreamResponse.pipe(res);
      upstreamResponse.on("error", () => res.destroy());
    };
    // A client that goes away takes its request to the engine with it.
    res.on("close", () => outgoing?.destroy());
    let outgoing;
    if (!isContainerCreate(req.method, req.url)) {
      outgoing = forward(req, req.headers, relay);
      outgoing.on("error", fail);
      req.pipe(outgoing);
      return;
    }
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("error", () => res.destroy());
    req.on("end", () => {
      const body = Buffer.from(loopbackCreateBody(Buffer.concat(chunks).toString("utf8")), "utf8");
      const headers = { ...req.headers, "content-length": String(body.length) };
      delete headers["transfer-encoding"];
      outgoing = forward(req, headers, relay);
      outgoing.on("error", fail);
      outgoing.end(body);
    });
  });

  // `docker run`, `attach` and `exec` hijack the connection (`Upgrade: tcp`):
  // after the engine's 101 answer, bytes flow both ways untouched.
  // Node hands the body of such a request (`exec start` sends one) over in
  // `head`, before the stream: it goes to the engine as the request's body.
  server.on("upgrade", (req, socket, head) => {
    socket.on("error", () => socket.destroy());
    const length = Number.parseInt(req.headers["content-length"] ?? "0", 10);
    const bodyLength = Number.isFinite(length) && length > 0 ? Math.min(length, head.length) : 0;
    const body = head.subarray(0, bodyLength);
    const early = head.subarray(bodyLength);
    const outgoing = forward(
      req,
      req.headers,
      (upstreamResponse) => {
        // The engine refused the upgrade: hand its answer back and close.
        socket.write(rawHead(upstreamResponse));
        upstreamResponse.pipe(socket);
      },
      (upstreamResponse, upstreamSocket, upstreamHead) => {
        upstreamSocket.on("error", () => socket.destroy());
        socket.write(rawHead(upstreamResponse));
        if (upstreamHead.length > 0) socket.write(upstreamHead);
        if (early.length > 0) upstreamSocket.write(early);
        upstreamSocket.pipe(socket);
        socket.pipe(upstreamSocket);
        socket.on("close", () => upstreamSocket.destroy());
        upstreamSocket.on("close", () => socket.destroy());
      },
    );
    outgoing.on("error", () => socket.destroy());
    outgoing.end(body);
  });

  // Image pulls and container logs can last longer than Node's defaults allow.
  server.requestTimeout = 0;
  server.headersTimeout = 0;
  server.keepAliveTimeout = 0;
  server.timeout = 0;
  return server;
}

/**
 * Starts the proxy in a worker thread listening on `socketPath` and resolves
 * once it accepts connections. `stop` ends the worker and its endpoint.
 */
export function startLoopbackDockerProxy({ upstream, socketPath }) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { minddyLoopbackDockerProxy: { upstream, socketPath } },
    stdout: true,
    stderr: true,
  });
  return new Promise((resolve, reject) => {
    worker.once("error", reject);
    worker.once("exit", (code) => reject(new Error(`the Docker proxy stopped before it started (code ${code}).`)));
    worker.once("message", (message) => {
      if (message?.listening) {
        worker.removeAllListeners("exit");
        worker.removeAllListeners("error");
        worker.on("error", () => {});
        resolve({ stop: () => worker.terminate() });
      } else {
        reject(new Error(`the Docker proxy could not listen: ${message?.error ?? "unknown error"}`));
      }
    });
  });
}

if (!isMainThread && workerData?.minddyLoopbackDockerProxy) {
  const { upstream, socketPath } = workerData.minddyLoopbackDockerProxy;
  const server = createLoopbackDockerProxy(upstream);
  server.once("error", (error) => parentPort?.postMessage({ error: error.message }));
  server.listen(socketPath, () => parentPort?.postMessage({ listening: true }));
}
