import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, request } from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  createLoopbackDockerProxy,
  dockerSocketPath,
  isContainerCreate,
  loopbackCreateBody,
  proxyEndpoint,
  startLoopbackDockerProxy,
} from "./docker-loopback-proxy.mjs";

test("container creation gets 127.0.0.1 on every published port without an address", () => {
  const body = JSON.stringify({
    Image: "kong",
    Env: ["KONG_DNS_ORDER=LAST,A"],
    HostConfig: {
      NetworkMode: "minddy_local",
      PortBindings: {
        "8000/tcp": [{ HostIp: "", HostPort: "54321" }],
        "8443/tcp": [{ HostPort: "54320" }, { HostIp: "::1", HostPort: "54320" }],
        "5432/tcp": [{ HostIp: "0.0.0.0", HostPort: "54322" }],
      },
    },
  });
  const rewritten = JSON.parse(loopbackCreateBody(body));
  assert.deepEqual(rewritten.HostConfig.PortBindings, {
    "8000/tcp": [{ HostIp: "127.0.0.1", HostPort: "54321" }],
    "8443/tcp": [{ HostPort: "54320", HostIp: "127.0.0.1" }, { HostIp: "::1", HostPort: "54320" }],
    // An address the caller chose is kept.
    "5432/tcp": [{ HostIp: "0.0.0.0", HostPort: "54322" }],
  });
  assert.deepEqual(rewritten.Env, ["KONG_DNS_ORDER=LAST,A"]);
  // Nothing to change, or nothing readable: the body goes through as it came.
  const unpublished = JSON.stringify({ Image: "x", HostConfig: { PortBindings: {} } });
  assert.equal(loopbackCreateBody(unpublished), unpublished);
  assert.equal(loopbackCreateBody("not json"), "not json");
  assert.equal(loopbackCreateBody("null"), "null");
});

test("only container creation is rewritten, whatever the API version", () => {
  assert.equal(isContainerCreate("POST", "/containers/create"), true);
  assert.equal(isContainerCreate("POST", "/v1.51/containers/create?name=supabase_db_minddy"), true);
  assert.equal(isContainerCreate("GET", "/v1.51/containers/create"), false);
  assert.equal(isContainerCreate("POST", "/v1.51/containers/abc/start"), false);
  assert.equal(isContainerCreate("POST", "/v1.51/containers/createx"), false);
  assert.equal(isContainerCreate("POST", "/v1.51/exec/create"), false);
});

test("the proxy reaches named pipes and Unix sockets, never TCP", () => {
  assert.equal(dockerSocketPath("npipe:////./pipe/dockerDesktopLinuxEngine"), "\\\\.\\pipe\\dockerDesktopLinuxEngine");
  assert.equal(dockerSocketPath("npipe:////./pipe/docker_engine\n"), "\\\\.\\pipe\\docker_engine");
  assert.equal(dockerSocketPath("unix:///var/run/docker.sock"), "/var/run/docker.sock");
  assert.equal(dockerSocketPath("tcp://localhost:2375"), null);
  assert.equal(dockerSocketPath("npipe://remote/pipe/docker"), null);
  assert.equal(dockerSocketPath("unix://relative.sock"), null);
  assert.equal(dockerSocketPath(null), null);

  assert.deepEqual(proxyEndpoint("win32", null, "ab12"), {
    socketPath: "\\\\.\\pipe\\minddy-docker-ab12",
    dockerHost: "npipe:////./pipe/minddy-docker-ab12",
  });
  assert.deepEqual(proxyEndpoint("linux", "/tmp/x", "ab12"), {
    socketPath: "/tmp/x/docker.sock",
    dockerHost: "unix:///tmp/x/docker.sock",
  });
});

/** A stand-in Docker engine on a socket of `folder`, recording what reaches it. */
async function fakeEngine(folder) {
  const seen = [];
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      seen.push({ method: req.method, url: req.url, body: Buffer.concat(chunks).toString() });
      if (req.url.endsWith("/wait")) {
        // Headers first, the answer later, as the engine does for `wait`.
        res.writeHead(200, { "Content-Type": "application/json" });
        res.flushHeaders();
        setTimeout(() => res.end('{"StatusCode":0}'), 50);
        return;
      }
      res.writeHead(201, { "Content-Type": "application/json", "Api-Version": "1.51" });
      res.end('{"Id":"abc"}');
    });
  });
  server.on("upgrade", (req, socket, head) => {
    seen.push({ method: req.method, url: req.url, body: head.toString(), upgrade: true });
    socket.write("HTTP/1.1 101 UPGRADED\r\nContent-Type: application/vnd.docker.raw-stream\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n");
    socket.on("data", (chunk) => socket.write(`echo:${chunk}`));
    socket.on("end", () => socket.end());
  });
  const socketPath = proxyEndpoint(process.platform, folder, `engine-${process.pid}`).socketPath.replace("docker.sock", "engine.sock");
  await new Promise((resolve) => server.listen(socketPath, resolve));
  return { server, socketPath, seen };
}

function send(socketPath, { method = "GET", path, body, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = request({ socketPath, method, path, headers, agent: false }, (res) => {
      const headersAt = Date.now();
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString(), headersAt, endedAt: Date.now() }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

test("the proxy forwards requests, streams answers and rewrites container creation", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "minddy-proxy-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const engine = await fakeEngine(folder);
  t.after(() => {
    engine.server.closeAllConnections();
    engine.server.close();
  });
  const proxy = createLoopbackDockerProxy(engine.socketPath);
  const socketPath = proxyEndpoint(process.platform, folder, `proxy-${process.pid}`).socketPath;
  await new Promise((resolve) => proxy.listen(socketPath, resolve));
  t.after(() => proxy.close());

  const created = await send(socketPath, {
    method: "POST",
    path: "/v1.51/containers/create?name=supabase_kong_minddy",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ HostConfig: { PortBindings: { "8000/tcp": [{ HostIp: "", HostPort: "54321" }] } } }),
  });
  assert.equal(created.status, 201);
  assert.equal(created.headers["api-version"], "1.51");
  assert.equal(created.body, '{"Id":"abc"}');
  assert.deepEqual(JSON.parse(engine.seen[0].body).HostConfig.PortBindings, {
    "8000/tcp": [{ HostIp: "127.0.0.1", HostPort: "54321" }],
  });

  // Headers of a long request reach the client before its body.
  const waited = await send(socketPath, { method: "POST", path: "/v1.51/containers/abc/wait" });
  assert.equal(waited.body, '{"StatusCode":0}');
  assert.ok(waited.endedAt - waited.headersAt >= 30, "the headers came only with the body");

  // `exec start`: its body reaches the engine, then the stream flows both ways.
  const stream = await new Promise((resolve, reject) => {
    const socket = connect(socketPath, () => {
      socket.write(
        'POST /v1.51/exec/abc/start HTTP/1.1\r\nHost: api.moby.localhost\r\nConnection: Upgrade\r\nUpgrade: tcp\r\nContent-Type: application/json\r\nContent-Length: 28\r\n\r\n{"Detach":false,"Tty":false}',
      );
    });
    let received = "";
    socket.on("data", (chunk) => {
      received += chunk;
      if (received.includes("\r\n\r\n") && !received.includes("echo:")) socket.write("ping");
      if (received.includes("echo:ping")) {
        socket.destroy();
        resolve(received);
      }
    });
    socket.on("error", reject);
  });
  assert.match(stream, /^HTTP\/1\.1 101 UPGRADED\r\n/);
  const upgrade = engine.seen.find((entry) => entry.upgrade);
  assert.equal(upgrade.url, "/v1.51/exec/abc/start");
  assert.equal(upgrade.body, '{"Detach":false,"Tty":false}');
});

test("the proxy worker listens until it is stopped", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "minddy-proxy-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const engine = await fakeEngine(folder);
  t.after(() => {
    engine.server.closeAllConnections();
    engine.server.close();
  });
  const { socketPath } = proxyEndpoint(process.platform, folder, `worker-${process.pid}`);
  const proxy = await startLoopbackDockerProxy({ upstream: engine.socketPath, socketPath });
  const answer = await send(socketPath, { path: "/_ping" });
  assert.equal(answer.status, 201);
  await proxy.stop();
  await assert.rejects(send(socketPath, { path: "/_ping" }));
});
