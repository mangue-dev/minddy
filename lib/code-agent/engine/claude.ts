import { homedir } from "node:os";
import path from "node:path";

import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { ClaudeStreamParser } from "@/lib/code-agent/claude-parser";
import { CLAUDE_ALONE_ENV, CLAUDE_ENV, ClaudeProtocol, claudeArgs } from "@/lib/code-agent/claude-protocol";
import { claudeUsageOf, type CodeCliUsage } from "@/lib/code-agent/usage";
import { codeAccountEnv } from "./accounts";
import type { CodeAdapterEvent, CodeAgentAdapter } from "./adapter";
import { deleteClaudeSession } from "./claude-sessions";
import { trustClaudeFolders } from "./claude-trust";
import { findCodeCli } from "./detect";
import { startCodeProcess, type CodeProcess } from "./process";

/**
 * The Claude Code adapter (MIN-1132): one `claude -p` process per session,
 * driven through its stream-json control protocol. The person's own CLI
 * settings and the repository's apply, as in a terminal; minddy passes a
 * model and an effort only when chosen.
 */

/** How long the models a CLI declared are reused before asking it again. */
const CAPABILITIES_TTL_MS = 5 * 60_000;
/** Stderr lines kept to explain an unexpected exit (an unknown `--resume` id, a crash). */
const STDERR_TAIL = 3;

/** Inherited variables that would make the CLI believe another client drives it. */
const removeEnv = (name: string) => name === "CLAUDE_CODE_ENTRYPOINT" || name === "CLAUDECODE";

const capabilityCache = new Map<string, { at: number; value: Promise<CodeAgentCapabilities> }>();

interface Session {
  process: CodeProcess;
  protocol: ClaudeProtocol;
  parser: ClaudeStreamParser;
  stderr: string[];
}

async function launch(cwd: string, args: string[], emit: (event: CodeAdapterEvent) => void,
  env: Record<string, string> = CLAUDE_ENV, accountFolder: string | null = null): Promise<Session> {
  const executable = await findCodeCli("claude");
  if (!executable) throw new Error("Claude Code is not installed.");
  const parser = new ClaudeStreamParser({ cwd });
  const stderr: string[] = [];
  let handle: CodeProcess | null = null;
  const protocol = new ClaudeProtocol({ parser, emit, write: (line) => handle?.writeLine(line) ?? false });
  handle = await startCodeProcess({
    argv: [executable, ...args],
    cwd,
    env: { ...env, ...codeAccountEnv("claude", accountFolder) },
    removeEnv,
    onStdoutLine: (line) => protocol.receive(line),
    onStderrLine: (line) => {
      if (!line.trim()) return;
      stderr.push(line.slice(0, 500));
      if (stderr.length > STDERR_TAIL) stderr.shift();
    },
  });
  return { process: handle, protocol, parser, stderr };
}

/** The error to show when the CLI failed: what it printed, else the protocol's own error. */
function failure(session: Session, error: unknown): Error {
  const printed = session.stderr.join("\n");
  return printed ? new Error(printed) : error instanceof Error ? error : new Error("Claude Code stopped.");
}

async function readCapabilities(cwd: string, accountFolder: string | null): Promise<CodeAgentCapabilities> {
  const session = await launch(cwd, claudeArgs({}), () => {}, CLAUDE_ENV, accountFolder);
  void session.process.exited.then(() => session.protocol.close());
  try {
    return (await session.protocol.initialize()).capabilities;
  } catch (error) {
    throw failure(session, error);
  } finally {
    await session.process.stop();
  }
}

/**
 * Without a session to ask, a short-lived CLI reads it: no message is sent, so
 * nothing is used. The page reads it every minute, so the CLI starts without
 * the person's MCP servers and hooks.
 */
async function readUsage(accountFolder: string | null = null): Promise<CodeCliUsage | null> {
  const session = await launch(homedir(), claudeArgs({ mcpAlone: true, noHooks: true }), () => {}, CLAUDE_ALONE_ENV, accountFolder);
  void session.process.exited.then(() => session.protocol.close());
  try {
    await session.protocol.initialize();
    return claudeUsageOf(await session.protocol.usage());
  } catch (error) {
    throw failure(session, error);
  } finally {
    await session.process.stop();
  }
}

export const claudeAdapter: CodeAgentAdapter = {
  cli: "claude",

  capabilities(cwd, accountFolder = null) {
    const key = `${accountFolder ?? ""}\0${cwd}`;
    const cached = capabilityCache.get(key);
    if (cached && Date.now() - cached.at < CAPABILITIES_TTL_MS) return cached.value;
    const value = readCapabilities(cwd, accountFolder);
    capabilityCache.set(key, { at: Date.now(), value });
    value.catch(() => {
      if (capabilityCache.get(key)?.value === value) capabilityCache.delete(key);
    });
    return value;
  },

  usage: readUsage,

  deleteSession: (nativeSessionId) => deleteClaudeSession(nativeSessionId),

  async start(options) {
    const { accountFolder = null } = options;
    if (options.trustFolders?.length) {
      await trustClaudeFolders(options.trustFolders, accountFolder ? path.join(accountFolder, ".claude.json") : undefined);
    }
    const session = await launch(options.cwd,
      claudeArgs({ resumeId: options.resumeId, forkId: options.forkId, model: options.model, effort: options.effort, fast: options.fast,
        filesDir: options.filesDir, instructions: options.instructions, mcpAlone: options.mcpAlone }),
      options.emit, options.mcpAlone ? CLAUDE_ALONE_ENV : CLAUDE_ENV, accountFolder);
    let started = false;
    let closing = false;
    void session.process.exited.then(() => {
      session.protocol.close();
      // A process that fails to start makes `start` throw instead.
      if (!started) return;
      if (closing) session.parser.markInterrupted();
      for (const event of session.parser.end(session.stderr.join("\n") || null)) options.emit(event);
      options.ended();
    });
    try {
      await session.protocol.initialize({ model: options.model, effort: options.effort }, options.fast === true);
      if (options.mcp) await session.protocol.connectMinddy(options.mcp);
    } catch (error) {
      await session.process.stop();
      throw failure(session, error);
    }
    started = true;
    return {
      send: (text, turn, files, messageId) => session.protocol.send(text, turn, files, messageId),
      setPermissionMode: (mode) => session.protocol.setPermissionMode(mode),
      permissionMode: () => session.protocol.permissionMode,
      interrupt: () => session.protocol.interrupt(),
      stopCommand: (toolId) => session.protocol.stopCommand(toolId),
      backgroundCommands: (toolIds) => session.protocol.backgroundCommands(toolIds),
      scheduled: () => session.parser.scheduled,
      respond: async (requestId, answer) => session.protocol.respond(requestId, answer),
      close: async () => {
        closing = true;
        await session.process.stop();
      },
    };
  },
};
