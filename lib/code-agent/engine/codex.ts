import os from "node:os";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { CodexClient } from "@/lib/code-agent/codex-protocol";
import { codexUsageOf } from "@/lib/code-agent/usage";
import type { CodeEventInput } from "@/lib/code-agent/events";
import type { CodeAgentAdapter } from "./adapter";
import { findCodeCli } from "./detect";
import { codeEngineHost } from "./host";
import { startCodeProcess, type CodeProcess } from "./process";

/**
 * The Codex adapter (MIN-1132): one `codex app-server` process per session,
 * driven by `CodexClient`. The person's `~/.codex` configuration (MCP
 * servers, instructions, approval policy, sandbox) applies as is; a
 * repository's own `.codex` only where it is trusted (repo-trust.ts).
 */

/** How long the model list stays fresh: it is read again before each start. */
const CAPABILITIES_TTL_MS = 5 * 60_000;

let cachedCapabilities: { at: number; value: Promise<CodeAgentCapabilities> } | null = null;

async function launch(cwd: string, emit: (event: CodeEventInput) => void, processCwd = cwd): Promise<{
  client: CodexClient;
  server: CodeProcess;
  /** Stops the CLI: a turn it cuts reads as interrupted, not as a failure. */
  stop: (abrupt?: boolean) => Promise<void>;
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
    argv: [executable, "app-server"],
    cwd: processCwd,
    onStdoutLine: (line) => client.receive(line),
  });
  const server = child;
  let stopping = false;
  void server.exited.then(() => client.closed(stopping));
  return {
    client,
    server,
    stop: (abrupt) => {
      stopping = true;
      return server.stop(abrupt);
    },
  };
}

async function readCapabilities(cwd: string): Promise<CodeAgentCapabilities> {
  // Outside the folder: nobody was asked about its settings, and the models are the person's.
  const { client, stop } = await launch(cwd, () => {}, os.homedir());
  try {
    await client.initialize();
    return await client.capabilities();
  } finally {
    await stop();
  }
}

async function readUsage() {
  const { client, stop } = await launch(os.homedir(), () => {});
  try {
    await client.initialize();
    return codexUsageOf(await client.rateLimits());
  } finally {
    await stop();
  }
}

export const codexAdapter: CodeAgentAdapter = {
  cli: "codex",

  capabilities(cwd) {
    if (!cachedCapabilities || Date.now() - cachedCapabilities.at > CAPABILITIES_TTL_MS) {
      const value = readCapabilities(cwd);
      const entry = { at: Date.now(), value };
      cachedCapabilities = entry;
      // A failed read is not kept: the next call tries again.
      value.catch(() => {
        if (cachedCapabilities === entry) cachedCapabilities = null;
      });
    }
    return cachedCapabilities.value;
  },

  usage: readUsage,

  async start(options) {
    const { client, server, stop } = await launch(options.cwd, options.emit);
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
      send: (text, turn, files) => client.send(text, turn, files),
      interrupt: () => client.interrupt(),
      stopCommand: (toolId) => client.stopCommand(toolId),
      respond: async (requestId, answer) => client.respond(requestId, answer),
      close: stop,
    };
  },
};
