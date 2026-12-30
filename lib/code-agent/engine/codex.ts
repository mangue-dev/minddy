import os from "node:os";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { CodexClient, codexTrustArgs } from "@/lib/code-agent/codex-protocol";
import { codexUsageOf } from "@/lib/code-agent/usage";
import type { CodeEventInput } from "@/lib/code-agent/events";
import { codeAccountEnv } from "./accounts";
import type { CodeAgentAdapter } from "./adapter";
import { findCodeCli } from "./detect";
import { codeEngineHost } from "./host";
import { startCodeProcess, type CodeProcess } from "./process";

/**
 * The Codex adapter (MIN-1132): one `codex app-server` process per session,
 * driven by `CodexClient`. The person's `~/.codex` configuration (MCP
 * servers, instructions, approval policy, sandbox) applies as is; a
 * repository's own `.codex` in the folders it trusts, and in `trustFolders`.
 */

/** How long the model list stays fresh: it is read again before each start. */
const CAPABILITIES_TTL_MS = 5 * 60_000;

/** By account. */
const capabilityCache = new Map<string, { at: number; value: Promise<CodeAgentCapabilities> }>();

async function launch(cwd: string, emit: (event: CodeEventInput) => void, processCwd = cwd,
  { trustFolders = [], accountFolder = null }: { trustFolders?: readonly string[]; accountFolder?: string | null } = {}): Promise<{
  client: CodexClient;
  server: CodeProcess;
  /** Stops the CLI: a turn it cuts reads as interrupted, not as a failure. */
  stop: () => Promise<void>;
}> {
  const executable = await findCodeCli("codex");
  if (!executable) throw new Error("Codex is not installed");
  let child: CodeProcess | null = null;
  const client = new CodexClient({
    cwd,
    emit,
    clientVersion: codeEngineHost().version(),
    write: (line) => child?.writeLine(line),
    stop: () => child?.stop(),
  });
  child = await startCodeProcess({
    argv: [executable, ...codexTrustArgs(trustFolders), "app-server"],
    cwd: processCwd,
    env: codeAccountEnv("codex", accountFolder),
    onStdoutLine: (line) => client.receive(line),
  });
  const server = child;
  let stopping = false;
  void server.exited.then(() => client.closed(stopping));
  return {
    client,
    server,
    stop: () => {
      stopping = true;
      return server.stop();
    },
  };
}

async function readCapabilities(cwd: string, accountFolder: string | null): Promise<CodeAgentCapabilities> {
  // Outside the folder: the models are the person's.
  const { client, stop } = await launch(cwd, () => {}, os.homedir(), { accountFolder });
  try {
    await client.initialize();
    return await client.capabilities();
  } finally {
    await stop();
  }
}

async function readUsage(accountFolder: string | null = null) {
  const { client, stop } = await launch(os.homedir(), () => {}, os.homedir(), { accountFolder });
  try {
    await client.initialize();
    return codexUsageOf(await client.rateLimits());
  } finally {
    await stop();
  }
}

async function deleteSession(nativeSessionId: string): Promise<void> {
  const { client, stop } = await launch(os.homedir(), () => {});
  try {
    await client.initialize();
    await client.deleteThread(nativeSessionId);
  } finally {
    await stop();
  }
}

export const codexAdapter: CodeAgentAdapter = {
  cli: "codex",

  capabilities(cwd, accountFolder = null) {
    const key = accountFolder ?? "";
    const cached = capabilityCache.get(key);
    if (cached && Date.now() - cached.at <= CAPABILITIES_TTL_MS) return cached.value;
    const entry = { at: Date.now(), value: readCapabilities(cwd, accountFolder) };
    capabilityCache.set(key, entry);
    // A failed read is not kept: the next call tries again.
    entry.value.catch(() => {
      if (capabilityCache.get(key) === entry) capabilityCache.delete(key);
    });
    return entry.value;
  },

  usage: readUsage,

  deleteSession,

  async start(options) {
    const { client, server, stop } = await launch(options.cwd, options.emit, options.cwd,
      { trustFolders: options.trustFolders, accountFolder: options.accountFolder });
    let started = false;
    // A process that fails to start makes `start` throw instead.
    void server.exited.then(() => {
      if (started) options.ended();
    });
    try {
      await client.initialize();
      client.startFast(options.fast === true);
      await client.open({ ...options, mcpAlone: options.mcpAlone === true });
    } catch (error) {
      await stop();
      throw error;
    }
    started = true;
    return {
      send: (text, turn, files, messageId) => client.send(text, turn, files, messageId),
      setPermissionMode: async (mode) => client.setPermissionMode(mode),
      permissionMode: () => client.permissionMode,
      interrupt: () => client.interrupt(),
      stopCommand: (toolId) => client.stopCommand(toolId),
      backgroundCommands: () => client.backgroundCommands(),
      respond: async (requestId, answer) => client.respond(requestId, answer),
      close: stop,
    };
  },
};
