import { randomBytes } from "node:crypto";
import os from "node:os";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import {
  loadOpenCodeCapabilities, OpenCodeClient, opencodePath, type OpenCodeTransport,
} from "@/lib/code-agent/opencode-protocol";
import {
  loadOpenCodeV2Capabilities, OpenCodeV2Client, opencodeConfigContent, opencodeV2Version,
} from "@/lib/code-agent/opencode-v2-protocol";
import { toolEnvironment } from "./tools";
import type { CodeAgentAdapter } from "./adapter";
import { findCodeCli } from "./detect";
import { startCodeProcess, type CodeProcess } from "./process";

/**
 * The OpenCode adapter (MIN-1132). One `opencode serve` process, bound to
 * 127.0.0.1 with a random password, serves every OpenCode session of the
 * app; each call names its working folder. The server starts with the first
 * use and stops once no session uses it.
 *
 * OpenCode 2 replaced the server's API: the v2 API under `/api/` has its own
 * client (`./opencode-v2-protocol`), OpenCode 1 keeps the first one. The
 * server says which when it starts, through `GET /api/info`.
 */

const START_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 30_000;
/** The picker reloads the model list when it opens: keep it only briefly. */
const CAPABILITIES_TTL_MS = 30_000;
/** A server started only to list models waits this long for a session before stopping. */
const IDLE_STOP_MS = 60_000;
/**
 * Variables an OpenCode session sets for what runs inside it. When minddy was
 * itself started from OpenCode they would make the server believe it is part
 * of that session. The person's own settings (`OPENCODE_CONFIG`, keys) pass.
 */
const INHERITED_SESSION_ENV = new Set([
  "OPENCODE", "OPENCODE_CLIENT", "OPENCODE_SESSION_ID", "OPENCODE_TERMINAL", "OPENCODE_PID",
  "OPENCODE_SERVER_USERNAME", "OPENCODE_SERVER_PASSWORD",
]);

interface Server {
  url: string;
  auth: string;
  process: CodeProcess;
  /** Runs on this server, told when it exits. */
  exits: Set<() => void>;
  /** The minddy token given to each folder. */
  connected: Map<string, string>;
  /** The version of an OpenCode 2 server, which serves the v2 API; null for OpenCode 1. */
  v2: string | null;
}

let server: Promise<Server> | null = null;
let users = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

async function launch(): Promise<Server> {
  const executable = await findCodeCli("opencode");
  if (!executable) throw new Error("OpenCode is not installed");
  const password = randomBytes(24).toString("hex");
  let listening: (url: string) => void = () => {};
  const url = new Promise<string>((resolve) => {
    listening = resolve;
  });
  const child = await startCodeProcess({
    argv: [executable, "serve", "--port", "0", "--hostname", "127.0.0.1"],
    cwd: os.homedir(),
    env: { OPENCODE_SERVER_PASSWORD: password,
      OPENCODE_CONFIG_CONTENT: opencodeConfigContent((await toolEnvironment()).OPENCODE_CONFIG_CONTENT) },
    // The app may itself run inside OpenCode: its session variables must not leak into the server.
    removeEnv: (name) => INHERITED_SESSION_ENV.has(name.toUpperCase()),
    onStdoutLine: (line) => {
      const match = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(line);
      if (match) listening(match[1]);
    },
  });
  const current = server;
  const exits = new Set<() => void>();
  void child.exited.then(() => {
    if (server === current) server = null;
    for (const listener of exits) listener();
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const address = await Promise.race([
      url,
      child.exited.then(() => Promise.reject(new Error("The OpenCode server exited while starting"))),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The OpenCode server did not start")), START_TIMEOUT_MS);
      }),
    ]);
    const running: Server = { url: address, auth: `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}`,
      process: child, exits, connected: new Map(), v2: null };
    running.v2 = await opencodeV2Version(transport(running));
    return running;
  } catch (error) {
    await child.stop();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function acquire(): Promise<Server> {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  users += 1;
  if (!server) {
    const pending = launch();
    server = pending;
    pending.catch(() => {
      if (server === pending) server = null;
    });
  }
  try {
    return await server;
  } catch (error) {
    users -= 1;
    throw error;
  }
}

function release(linger: boolean): void {
  users = Math.max(0, users - 1);
  if (users > 0) return;
  const stop = () => {
    idleTimer = null;
    const current = server;
    server = null;
    void current?.then((running) => running.process.stop(), () => {});
  };
  if (!linger) {
    stop();
    return;
  }
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(stop, IDLE_STOP_MS);
}

function transport(running: Server): OpenCodeTransport {
  return {
    async request(method, path, body) {
      const response = await fetch(running.url + path, {
        method,
        headers: { authorization: running.auth, ...(body === undefined ? {} : { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const text = await response.text();
      let parsed: unknown = null;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = text;
        }
      }
      return { status: response.status, body: parsed };
    },
  };
}

/** Opens the event stream; `done` settles when the stream ends. */
async function openEvents(running: Server, path: string, onLine: (line: string) => void,
  signal: AbortSignal): Promise<{ done: Promise<void> }> {
  const response = await fetch(running.url + path, {
    headers: { authorization: running.auth, accept: "text/event-stream" },
    signal,
  });
  if (!response.ok || !response.body) throw new Error(`OpenCode refused the event stream (HTTP ${response.status})`);
  const reader = response.body.getReader();
  // Wrapped: an async function returning this promise would let `await` wait for the stream's end.
  return { done: (async () => {
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        onLine(buffer.slice(0, newline).replace(/\r$/, ""));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
  })() };
}

let cached: { cwd: string; at: number; value: Promise<CodeAgentCapabilities> } | null = null;

export const opencodeAdapter: CodeAgentAdapter = {
  cli: "opencode",

  capabilities(cwd) {
    if (cached && cached.cwd === cwd && Date.now() - cached.at < CAPABILITIES_TTL_MS) return cached.value;
    const value = (async () => {
      const running = await acquire();
      try {
        return running.v2 !== null
          ? await loadOpenCodeV2Capabilities(transport(running), cwd)
          : await loadOpenCodeCapabilities(transport(running), cwd);
      } finally {
        release(true);
      }
    })();
    const entry = { cwd, at: Date.now(), value };
    cached = entry;
    value.catch(() => {
      if (cached === entry) cached = null;
    });
    return value;
  },

  async start({ cwd, resumeId, mcp, mcpAlone, instructions, emit, ended }) {
    // One OpenCode server serves every conversation of the folder, with the
    // person's own MCP servers: a teammate's conversation can't be kept apart (MIN-1215).
    if (mcpAlone) throw new Error("OpenCode can't run another member's conversation on this computer. Use Claude Code or Codex.");
    const running = await acquire();
    const controller = new AbortController();
    const options = { transport: transport(running), cwd, emit, connected: running.connected, instructions };
    const client = running.v2 !== null ? new OpenCodeV2Client({ ...options, version: running.v2 }) : new OpenCodeClient(options);
    let over = false;
    const finish = (notify: boolean) => {
      if (over) return;
      over = true;
      controller.abort();
      running.exits.delete(onExit);
      release(false);
      if (notify) ended();
    };
    const onExit = () => finish(true);
    running.exits.add(onExit);

    try {
      // The v2 stream carries every folder's events; the client keeps its session's.
      const stream = await openEvents(running, running.v2 !== null ? "/api/event" : opencodePath("/event", cwd),
        (line) => client.feedSseLine(line), controller.signal);
      // The stream only ends with the server or the run.
      void stream.done.then(() => finish(true), () => finish(true));
      await client.start(resumeId, mcp);
    } catch (error) {
      finish(false);
      throw error;
    }

    return {
      send: (text, options, files) => client.send(text, options, files),
      interrupt: () => client.interrupt(),
      respond: (requestId, answer) => client.respond(requestId, answer),
      async close() {
        if (over) return;
        await client.close();
        finish(true);
      },
    };
  },
};
