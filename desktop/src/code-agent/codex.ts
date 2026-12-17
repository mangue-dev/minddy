import { app } from "electron";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { CodexClient } from "@/lib/code-agent/codex-protocol";
import type { CodeEventInput } from "@/lib/code-agent/events";
import type { CodeAgentAdapter } from "./adapter";
import { findCodeCli } from "./detect";
import { startCodeProcess, type CodeProcess } from "./process";

/**
 * The Codex adapter (MIN-1132): one `codex app-server` process per session,
 * driven by `CodexClient`. The person's `~/.codex` configuration (MCP
 * servers, instructions, approval policy, sandbox) applies as is.
 */

/** How long the model list stays fresh: it is read again before each start. */
const CAPABILITIES_TTL_MS = 5 * 60_000;

let cachedCapabilities: { at: number; value: Promise<CodeAgentCapabilities> } | null = null;

async function launch(cwd: string, emit: (event: CodeEventInput) => void): Promise<{
  client: CodexClient;
  server: CodeProcess;
}> {
  const executable = await findCodeCli("codex");
  if (!executable) throw new Error("Codex is not installed");
  let child: CodeProcess | null = null;
  const client = new CodexClient({
    cwd,
    emit,
    clientVersion: app.getVersion(),
    write: (line) => child?.writeLine(line),
  });
  child = await startCodeProcess({
    argv: [executable, "app-server"],
    cwd,
    onStdoutLine: (line) => client.receive(line),
  });
  void child.exited.then(() => client.closed());
  return { client, server: child };
}

async function readCapabilities(cwd: string): Promise<CodeAgentCapabilities> {
  const { client, server } = await launch(cwd, () => {});
  try {
    await client.initialize();
    return await client.capabilities();
  } finally {
    await server.stop();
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

  async start(options) {
    const { client, server } = await launch(options.cwd, options.emit);
    void server.exited.then(() => options.ended());
    try {
      await client.initialize();
      await client.open(options.resumeId, options.model);
    } catch (error) {
      await server.stop();
      throw error;
    }
    return {
      send: (text, turn) => client.send(text, turn),
      interrupt: () => client.interrupt(),
      respond: async (requestId, answer) => client.respond(requestId, answer),
      close: () => server.stop(),
    };
  },
};
