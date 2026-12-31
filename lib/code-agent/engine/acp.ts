import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { ACP_PROFILES, keepsCodeConversations, type AcpCli } from "@/lib/code-agent/acp-profiles";
import { AcpClient } from "@/lib/code-agent/acp-protocol";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { CODE_AGENT_LOGIN_COMMANDS } from "@/lib/code-agent/cli-detection";
import type { CodeEventInput } from "@/lib/code-agent/events";
import { mcpUnavailable } from "@/lib/code-agent/mcp-server";
import { aloneLaunch, type AloneLaunch } from "./acp-alone";
import type { CodeAgentAdapter } from "./adapter";
import { customAgentProgram, isCodeCliShared, isCustomAgentShared, readCustomAgent } from "./custom-agents";
import { findCodeCli, findCustomAgent } from "./detect";
import { codeEngineHost } from "./host";
import { openMcpRelay } from "./mcp-relay";
import { startCodeProcess, type CodeProcess } from "./process";
import { runTool, toolEnvironment } from "./tools";

/**
 * The adapter of every agent that speaks the Agent Client Protocol (MIN-1281):
 * one process per session, driven by `AcpClient`. The agent's own settings
 * apply as they are, its MCP servers included, except in a teammate's
 * conversation (`acp-alone.ts`). What differs from one agent to
 * the next is in its profile (`acp-profiles.ts`); the command of one the
 * person added is in its folder, which the caller names as its account.
 */

/** How long what an agent offers stays fresh: it is read again before each start. */
const CAPABILITIES_TTL_MS = 5 * 60_000;
const DELETE_TIMEOUT_MS = 30_000;
const SESSION_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** How much of an agent's last words is told when it does not start. */
const STDERR_MAX = 300;

interface AcpProgram {
  label: string;
  argv: string[];
}

async function programOf(cli: AcpCli, accountFolder: string | null): Promise<AcpProgram> {
  const label = CODE_AGENT_CLI_LABELS[cli];
  if (cli !== "acp") {
    const executable = await findCodeCli(cli);
    if (!executable) throw new Error(`${label} is not installed`);
    return { label, argv: [executable, ...ACP_PROFILES[cli].args] };
  }
  const agent = accountFolder ? readCustomAgent(accountFolder) : null;
  if (!agent) throw new Error("This agent is no longer on this computer.");
  const program = customAgentProgram(agent);
  return { label: path.basename(program), argv: [await findCustomAgent(agent) ?? program, ...agent.args] };
}

interface Launched {
  client: AcpClient;
  server: CodeProcess;
  argv: string[];
  /** Stops the agent: a turn it cuts reads as interrupted, not as a failure. */
  stop(): Promise<void>;
}

/**
 * For a teammate's conversation. Its owner shared the agent on this machine,
 * or it does not start. Nothing is known of an added agent's own servers: that
 * one keeps them, which sharing it tells.
 */
async function aloneFor(cli: AcpCli, executable: string, cwd: string, accountFolder: string | null): Promise<AloneLaunch> {
  if (cli === "acp") {
    if (accountFolder && isCustomAgentShared(accountFolder)) return { args: [], env: {} };
  } else {
    const data = codeEngineHost().dataFolder();
    if (data && isCodeCliShared(data, cli)) return aloneLaunch(cli, executable, cwd);
  }
  throw new Error("This agent is not shared with the other members on this computer.");
}

/** An added agent is often a script of the `node` or `python` installed beside it, in a folder a service may not have on PATH. */
async function besideProgram(program: string): Promise<Record<string, string>> {
  if (process.platform === "win32" || !path.isAbsolute(program)) return {};
  const { PATH = "" } = await toolEnvironment();
  return { PATH: [PATH, path.dirname(program)].filter(Boolean).join(path.delimiter) };
}

/** Starts the agent and greets it. One that is no ACP agent, or fails to start, says why in its last line. */
async function launch(cli: AcpCli, cwd: string, accountFolder: string | null, emit: (event: CodeEventInput) => void = () => {},
  mcpAlone = false, signal?: AbortSignal): Promise<Launched> {
  const { label, argv: own } = await programOf(cli, accountFolder);
  const alone = mcpAlone ? await aloneFor(cli, own[0]!, cwd, accountFolder) : null;
  const argv = [...own, ...alone?.args ?? []];
  const env = { ...alone?.env, ...(cli === "acp" ? await besideProgram(own[0]!) : {}) };
  let child: CodeProcess | null = null;
  let lastWords = "";
  let stopping = false;
  let died = false;
  const stop = async () => {
    stopping = true;
    await child?.stop();
  };
  const client = new AcpClient({
    profile: ACP_PROFILES[cli], label, loginCommand: CODE_AGENT_LOGIN_COMMANDS[cli] || null, cwd, emit,
    clientVersion: codeEngineHost().version(),
    write: (line) => child?.writeLine(line),
    stop: () => void stop(),
  });
  child = await startCodeProcess({
    argv, cwd, env,
    onStdoutLine: (line) => client.receive(line),
    onStderrLine: (line) => {
      lastWords = line.trim().slice(0, STDERR_MAX) || lastWords;
    },
  });
  const server = child;
  if (signal?.aborted) void stop();
  signal?.addEventListener("abort", () => void stop(), { once: true });
  void server.exited.then(() => {
    died = !stopping;
    client.closed(stopping);
  });
  try {
    await client.initialize();
  } catch (error) {
    const alone = died;
    await stop();
    throw alone && lastWords ? new Error(`${label} did not start: ${lastWords}`) : error;
  }
  return { client, server, argv, stop };
}

/** Deletes one of the agent's sessions with its own command, when it has one; false when it does not. */
async function deleteByCommand(cli: AcpCli, executable: string, sessionId: string): Promise<boolean> {
  const { deleteArgs, leftoverFolder } = ACP_PROFILES[cli];
  if (!deleteArgs) return false;
  const args = deleteArgs(sessionId);
  const result = await runTool([executable, ...args], { timeoutMs: DELETE_TIMEOUT_MS });
  if (!result.ok && !/not found/i.test(result.output)) throw new Error(`${CODE_AGENT_CLI_LABELS[cli]} did not delete the conversation`);
  if (leftoverFolder && SESSION_ID.test(sessionId)) rmSync(path.join(os.homedir(), leftoverFolder, sessionId), { recursive: true, force: true });
  return true;
}

/**
 * An agent only says what it offers in an open session. This one is opened in
 * an empty folder, so that nothing of a project runs, and leaves nothing.
 */
async function readCapabilities(cli: AcpCli, accountFolder: string | null): Promise<CodeAgentCapabilities> {
  const folder = mkdtempSync(path.join(os.tmpdir(), "minddy-agent-"));
  try {
    const { client, argv, stop } = await launch(cli, folder, accountFolder);
    let sessionId: string | null = null;
    let deleted = false;
    try {
      await client.open({ resumeId: null });
      sessionId = client.openedSession;
      const capabilities = await client.capabilities();
      deleted = await client.discard();
      return capabilities;
    } finally {
      await stop();
      if (sessionId && !deleted) await forget(cli, argv[0]!, sessionId).catch(() => {});
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Removes what is left of a session in which nothing was said. */
async function forget(cli: AcpCli, executable: string, sessionId: string): Promise<void> {
  if (await deleteByCommand(cli, executable, sessionId)) return;
  if (cli !== "copilot" || !SESSION_ID.test(sessionId)) return;
  const state = path.join(process.env.COPILOT_HOME || path.join(os.homedir(), ".copilot"), "session-state", sessionId);
  // `events.jsonl` is the conversation: a session that holds one is not ours to remove.
  if (!existsSync(path.join(state, "events.jsonl"))) rmSync(state, { recursive: true, force: true });
}

/** Whether an agent without a command for it is signed in. Null when it has not said so in time. */
export async function readAcpSignIn(cli: AcpCli, timeoutMs: number): Promise<boolean | null> {
  const { client, stop } = await launch(cli, os.homedir(), null, undefined, false, AbortSignal.timeout(timeoutMs));
  try {
    return await client.signedInNow();
  } finally {
    await stop();
  }
}

export function acpAdapter(cli: AcpCli): CodeAgentAdapter {
  /** By account. */
  const cache = new Map<string, { at: number; value: Promise<CodeAgentCapabilities> }>();
  /** The open conversations, by the agent's own session. */
  const open = new Map<string, AcpClient>();
  return {
    cli,

    capabilities(_cwd, accountFolder = null) {
      const key = accountFolder ?? "";
      const cached = cache.get(key);
      if (cached && Date.now() - cached.at <= CAPABILITIES_TTL_MS) return cached.value;
      const entry = { at: Date.now(), value: readCapabilities(cli, accountFolder) };
      cache.set(key, entry);
      // A failed read is not kept: the next call tries again.
      entry.value.catch(() => {
        if (cache.get(key) === entry) cache.delete(key);
      });
      return entry.value;
    },

    async deleteSession(nativeSessionId) {
      if (keepsCodeConversations(cli)) throw new Error(`${CODE_AGENT_CLI_LABELS[cli]} keeps its conversations`);
      const { argv: [executable] } = await programOf(cli, null);
      if (await deleteByCommand(cli, executable!, nativeSessionId)) return;
      const { client, stop } = await launch(cli, os.homedir(), null);
      try {
        await client.deleteSession(nativeSessionId);
      } finally {
        await stop();
      }
    },

    async start(options) {
      const { cwd, accountFolder = null, resumeId, forkId, instructions, filesDir, emit, ended } = options;
      const relay = options.mcp ? await openMcpRelay(options.mcp).catch(() => null) : null;
      let started = false;
      let run: Launched | null = null;
      try {
        run = await launch(cli, cwd, accountFolder, emit, options.mcpAlone);
        void run.server.exited.then(() => {
          relay?.close();
          for (const [id, client] of open) if (client === run?.client) open.delete(id);
          // A process that fails to start makes `start` throw instead.
          if (started) ended();
        });
        const main = forkId ? open.get(forkId) : undefined;
        await run.client.open({ resumeId, forkId, copy: main ? (id) => main.copy(id) : null, instructions, mcp: relay?.server ?? null, folders: filesDir ? [filesDir] : [] });
      } catch (error) {
        relay?.close();
        await run?.stop();
        throw error;
      }
      started = true;
      if (run.client.openedSession) open.set(run.client.openedSession, run.client);
      if (options.mcp && !relay) emit(mcpUnavailable(cli));
      const { client, stop } = run;
      return {
        send: (text, turn, files, messageId) => client.send(text, turn, files, messageId),
        setPermissionMode: (mode) => client.setPermissionMode(mode),
        permissionMode: () => client.permissionMode,
        interrupt: () => client.interrupt(),
        scheduled: () => client.leftRunning,
        respond: async (requestId, answer) => client.respond(requestId, answer),
        close: stop,
      };
    },
  };
}

export const acpAdapters: Record<AcpCli, CodeAgentAdapter> = {
  antigravity: acpAdapter("antigravity"),
  copilot: acpAdapter("copilot"),
  kimi: acpAdapter("kimi"),
  acp: acpAdapter("acp"),
};
