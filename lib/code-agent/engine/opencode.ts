import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { parseCliVersion } from "@/lib/code-agent/cli-detection";
import {
  loadOpenCodeCapabilities, OpenCodeClient, opencodePath, type OpenCodeTransport,
} from "@/lib/code-agent/opencode-protocol";
import {
  loadOpenCodeV2Capabilities, OpenCodeV2Client, opencodeConfigContent, opencodeV2Version,
} from "@/lib/code-agent/opencode-v2-protocol";
import { runTool, toolEnvironment } from "./tools";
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
 *
 * A repository's own configuration (`opencode.json`, `.opencode/`) is a
 * setting of the whole server, and its plugins run as soon as a call names the
 * folder: a second server that reads none serves the repositories that are not
 * trusted (repo-trust.ts, MIN-1275).
 *
 * The server hands its environment to the agent's commands, so the password
 * leaves it before any runs (MIN-1283): `serve --stdio` does it in OpenCode 2,
 * a plugin of minddy's in OpenCode 1.
 */

const START_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 30_000;
/**
 * With a plugin to load, the first call that names a folder waits while
 * OpenCode 1 installs its own npm package there: over 30 seconds on a computer
 * that never ran it.
 */
const V1_REQUEST_TIMEOUT_MS = 120_000;
const VERSION_TIMEOUT_MS = 15_000;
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
  // OpenCode 2 reads this one before the password minddy sets.
  "OPENCODE_PASSWORD",
]);

/** The server has read its password when a plugin loads, and no command has run yet. */
const PASSWORD_PLUGIN = `export default {
  id: "minddy-server-password",
  server: async () => {
    delete process.env.OPENCODE_SERVER_PASSWORD;
    return {};
  },
};
`;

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

/** The server of one kind of folder, trusted or not, while something uses it. */
interface ServerSlot {
  trusted: boolean;
  server: Promise<Server> | null;
  users: number;
  idleTimer: ReturnType<typeof setTimeout> | null;
}

const slots = {
  trusted: { trusted: true, server: null, users: 0, idleTimer: null } as ServerSlot,
  untrusted: { trusted: false, server: null, users: 0, idleTimer: null } as ServerSlot,
};

async function launch(slot: ServerSlot): Promise<Server> {
  const executable = await findCodeCli("opencode");
  if (!executable) throw new Error("OpenCode is not installed");
  const version = parseCliVersion((await runTool([executable, "--version"], { timeoutMs: VERSION_TIMEOUT_MS })).output);
  // Guessing could leave the password to the agent's commands.
  if (!version) throw new Error("OpenCode did not say its version");
  // OpenCode 1 refuses the option. This mode also stops the server when minddy goes away.
  const stdio = Number.parseInt(version, 10) >= 2;
  const own = (await toolEnvironment()).OPENCODE_CONFIG_CONTENT;
  const pluginDir = stdio ? null : mkdtempSync(path.join(os.tmpdir(), "minddy-opencode-"));
  const removePlugin = () => {
    if (pluginDir) rmSync(pluginDir, { recursive: true, force: true });
  };
  let plugin: string | undefined;
  if (pluginDir) {
    const file = path.join(pluginDir, "server-password.mjs");
    writeFileSync(file, PASSWORD_PLUGIN, { mode: 0o600 });
    plugin = pathToFileURL(file).href;
  }
  const password = randomBytes(24).toString("hex");
  let listening: (url: string) => void = () => {};
  const url = new Promise<string>((resolve) => {
    listening = resolve;
  });
  const child = await startCodeProcess({
    argv: [executable, "serve", "--port", "0", "--hostname", "127.0.0.1", ...(stdio ? ["--stdio"] : [])],
    cwd: os.homedir(),
    env: { OPENCODE_SERVER_PASSWORD: password,
      // Of each pair, the second name wins over the first where both exist, and the person may have set it.
      // Watching its files, the server would load a plugin a branch brings to a repository that is not trusted.
      ...(slot.trusted ? {} : { OPENCODE_DISABLE_FILEWATCHER: "1", OPENCODE_FILEWATCHER_DISABLE: "1",
        OPENCODE_DISABLE_PROJECT_CONFIG: "1", OPENCODE_CONFIG_PROJECT_DISABLE: "1" }),
      OPENCODE_CONFIG_CONTENT: opencodeConfigContent(own, plugin) },
    // The app may itself run inside OpenCode: its session variables must not leak into the server.
    removeEnv: (name) => INHERITED_SESSION_ENV.has(name.toUpperCase()),
    onStdoutLine: (line) => {
      // `--stdio` announces the address as JSON.
      const match = /(?:listening on |"url":\s*")(http:\/\/127\.0\.0\.1:\d+)/.exec(line);
      if (match) listening(match[1]);
    },
  }).catch((error: unknown) => {
    removePlugin();
    throw error;
  });
  const current = slot.server;
  const exits = new Set<() => void>();
  void child.exited.then(() => {
    removePlugin();
    if (slot.server === current) slot.server = null;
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

async function acquire(slot: ServerSlot): Promise<Server> {
  if (slot.idleTimer) clearTimeout(slot.idleTimer);
  slot.idleTimer = null;
  slot.users += 1;
  if (!slot.server) {
    const pending = launch(slot);
    slot.server = pending;
    pending.catch(() => {
      if (slot.server === pending) slot.server = null;
    });
  }
  try {
    return await slot.server;
  } catch (error) {
    slot.users -= 1;
    throw error;
  }
}

function release(slot: ServerSlot, linger: boolean): void {
  slot.users = Math.max(0, slot.users - 1);
  if (slot.users > 0) return;
  const stop = () => {
    slot.idleTimer = null;
    const current = slot.server;
    slot.server = null;
    void current?.then((running) => running.process.stop(), () => {});
  };
  if (!linger) {
    stop();
    return;
  }
  if (slot.idleTimer) clearTimeout(slot.idleTimer);
  slot.idleTimer = setTimeout(stop, IDLE_STOP_MS);
}

function transport(running: Server): OpenCodeTransport {
  return {
    async request(method, path, body) {
      const response = await fetch(running.url + path, {
        method,
        headers: { authorization: running.auth, ...(body === undefined ? {} : { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(running.v2 === null ? V1_REQUEST_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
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

let cached: { cwd: string; trusted: boolean; at: number; value: Promise<CodeAgentCapabilities> } | null = null;

export const opencodeAdapter: CodeAgentAdapter = {
  cli: "opencode",

  capabilities(cwd, trusted) {
    if (cached && cached.cwd === cwd && cached.trusted === trusted && Date.now() - cached.at < CAPABILITIES_TTL_MS) return cached.value;
    const slot = trusted ? slots.trusted : slots.untrusted;
    const value = (async () => {
      const running = await acquire(slot);
      try {
        return running.v2 !== null
          ? await loadOpenCodeV2Capabilities(transport(running), cwd)
          : await loadOpenCodeCapabilities(transport(running), cwd);
      } finally {
        release(slot, true);
      }
    })();
    const entry = { cwd, trusted, at: Date.now(), value };
    cached = entry;
    value.catch(() => {
      if (cached === entry) cached = null;
    });
    return value;
  },

  async start({ cwd, resumeId, forkId, mcp, mcpAlone, untrusted, instructions, emit, ended }) {
    // One OpenCode server serves every conversation of the folder, with the
    // person's own MCP servers: a teammate's conversation can't be kept apart (MIN-1215).
    if (mcpAlone) throw new Error("OpenCode can't run another member's conversation on this computer. Use Claude Code or Codex.");
    const slot = untrusted?.length ? slots.untrusted : slots.trusted;
    const running = await acquire(slot);
    const controller = new AbortController();
    const options = { transport: transport(running), cwd, emit, connected: running.connected, instructions };
    const client = running.v2 !== null ? new OpenCodeV2Client({ ...options, version: running.v2 }) : new OpenCodeClient(options);
    let over = false;
    const finish = (notify: boolean) => {
      if (over) return;
      over = true;
      controller.abort();
      running.exits.delete(onExit);
      release(slot, false);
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
      await client.start(resumeId, mcp, forkId);
    } catch (error) {
      finish(false);
      throw error;
    }

    return {
      send: (text, options, files) => client.send(text, options, files),
      // OpenCode 1 declares no mode, and leaves no command in the background.
      ...(client instanceof OpenCodeV2Client ? {
        setPermissionMode: (mode: string) => client.setPermissionMode(mode),
        stopCommand: (toolId: string) => client.stopCommand(toolId),
      } : {}),
      interrupt: () => client.interrupt(),
      respond: (requestId, answer) => client.respond(requestId, answer),
      async close(abrupt) {
        if (over) return;
        // A call that names the folder may load its settings again.
        if (!abrupt) await client.close();
        finish(true);
      },
    };
  },
};
