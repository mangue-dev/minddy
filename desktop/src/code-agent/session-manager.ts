import { realpathSync } from "node:fs";
import path from "node:path";

import {
  CODE_AGENT_CLI_LABELS, codePermissionModeOf, isDeclaredCodeModel, type CodeAgentCapabilities, type CodeAgentCli,
} from "@/lib/code-agent/capabilities";
import type {
  CodeAttachResult, CodeEventMessage, CodeRespondInput, CodeSendInput, CodeStartFailure, CodeStartInput, CodeStartResult,
} from "@/lib/code-agent/desktop";
import { codeCliText } from "@/lib/code-agent/cli-message";
import type { CodeEvent } from "@/lib/code-agent/events";
import { mcpUnavailable, type CodeMcpServer } from "@/lib/code-agent/mcp-server";
import { changedSince, type GitFileStat } from "@/lib/code-agent/git-changes";
import type { CodeAdapterEvent, CodeAgentAdapter, CodeAgentRun } from "./adapter";

/**
 * The code agent sessions running in this app (MIN-1132). Each one is a CLI
 * process driven by its adapter. The manager numbers the events, sends them
 * to the main window, and keeps them in memory so a reloaded page attaches
 * again and replays what it missed before it was saved.
 *
 * It knows no Electron API: the shell hands it the window delivery, the
 * folder a session works in (its worktree) and the adapters.
 */

/**
 * Events kept per session for a page that attaches again. Live text goes
 * first: the finished text that replaces it holds the same words.
 */
const BUFFER_LIMIT = 5_000;

export interface CodeSessionManagerDeps {
  adapters: Partial<Record<CodeAgentCli, CodeAgentAdapter>>;
  /** The project's repository on this computer, or null. */
  repository(projectId: string): string | null;
  /**
   * The folder a session works in, or why there is none: null when the
   * project has no repository here.
   */
  workspace(input: CodeStartInput): Promise<string | null | { reason: CodeStartFailure; message?: string }>;
  /** Whether the CLI's executable is on this computer. */
  installed(cli: CodeAgentCli): Promise<boolean>;
  /** minddy's MCP server for a session, or null when it is out of reach. */
  mcp(input: CodeStartInput): Promise<CodeMcpServer | null>;
  /** Delivers events to the main window. */
  deliver(message: CodeEventMessage): void;
  /** The working folder's git state, read at the end of each turn. */
  git?: {
    branch(cwd: string): Promise<string | null>;
    uncommitted(cwd: string): Promise<GitFileStat[]>;
  };
  now?: () => Date;
}

interface LiveSession {
  cli: CodeAgentCli;
  cwd: string;
  run: CodeAgentRun | null;
  capabilities: CodeAgentCapabilities;
  nextSeq: number;
  buffer: CodeEvent[];
  running: boolean;
  /** The top-level turn that started and has not finished. */
  turnId: string | null;
  /** minddy stopped the CLI: what it cuts was not a failure. */
  closing: boolean;
  /** The branch last reported, so a turn that kept it reports nothing. */
  branch: string | null;
  /** The CLI reported a file change during the current turn. */
  reportedFiles: boolean;
  /** Uncommitted files as last read, so the fallback reports only what moved. */
  files: Map<string, string>;
}

export class CodeSessionManager {
  private readonly sessions = new Map<string, LiveSession>();
  private readonly starting = new Map<string, { result: Promise<CodeStartResult>; cancelled: boolean }>();

  constructor(private readonly deps: CodeSessionManagerDeps) {}

  /** What a CLI declares, read in the project's repository when there is one. */
  async capabilities(cli: CodeAgentCli, projectId: string | null): Promise<CodeAgentCapabilities | null> {
    const adapter = this.deps.adapters[cli];
    if (!adapter || !(await this.deps.installed(cli))) return null;
    const cwd = projectId ? this.deps.repository(projectId) : null;
    return adapter.capabilities(cwd ?? process.cwd());
  }

  start(input: CodeStartInput): Promise<CodeStartResult> {
    const live = this.sessions.get(input.sessionId);
    if (live?.running) return Promise.resolve({ ok: true, capabilities: live.capabilities });
    const pending = this.starting.get(input.sessionId);
    if (pending) return pending.result;
    const entry = { cancelled: false, result: Promise.resolve<CodeStartResult>({ ok: false, reason: "failed" }) };
    this.starting.set(input.sessionId, entry);
    entry.result = this.launch(input, () => entry.cancelled).finally(() => this.starting.delete(input.sessionId));
    return entry.result;
  }

  /** The sessions whose CLI runs, for a page that has just loaded. */
  live(): string[] {
    return [...this.sessions].filter(([, session]) => session.running && session.run).map(([id]) => id);
  }

  private async launch(input: CodeStartInput, cancelled: () => boolean): Promise<CodeStartResult> {
    const adapter = this.deps.adapters[input.cli];
    if (!adapter) return { ok: false, reason: "unsupported" };
    if (!(await this.deps.installed(input.cli))) return { ok: false, reason: "cli_missing" };
    const workspace = await this.deps.workspace(input);
    if (!workspace) return { ok: false, reason: "no_repo" };
    if (typeof workspace !== "string") return { ok: false, ...workspace };
    const cwd = workspace;

    let capabilities: CodeAgentCapabilities;
    try {
      capabilities = await adapter.capabilities(cwd);
    } catch (error) {
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    if (input.model && !isDeclaredCodeModel(capabilities, input.model, input.effort)) {
      return { ok: false, reason: "invalid_model" };
    }

    const session: LiveSession = {
      cli: input.cli, cwd, run: null, capabilities, nextSeq: input.nextSeq, buffer: [], running: true,
      turnId: null, closing: false, branch: null, reportedFiles: false, files: new Map(),
    };
    const [mcp, branch, files] = await Promise.all([
      this.deps.mcp(input),
      this.deps.git?.branch(cwd).catch(() => null) ?? null,
      this.deps.git?.uncommitted(cwd).catch(() => []) ?? [],
    ]);
    session.branch = branch;
    // What the folder already holds is not this session's work.
    session.files = changedSince(new Map(), files).snapshot;
    if (cancelled()) return { ok: false, reason: "failed" };
    this.sessions.set(input.sessionId, session);
    let run: CodeAgentRun;
    try {
      run = await adapter.start({
        cwd,
        model: input.model,
        effort: input.effort,
        resumeId: input.resumeId,
        mcp,
        emit: (event) => this.emit(input.sessionId, session, event),
        ended: () => this.ended(input.sessionId, session),
      });
    } catch (error) {
      if (this.sessions.get(input.sessionId) === session) this.sessions.delete(input.sessionId);
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    // Closed while its CLI was starting: nothing would ever stop it after this.
    if (cancelled()) {
      await run.close();
      return { ok: false, reason: "failed" };
    }
    session.run = run;
    if (!mcp) this.emit(input.sessionId, session, mcpUnavailable(input.cli));
    // The CLI's session may have moved on outside minddy since; it is resumed as it is.
    if (input.resumeId) this.emit(input.sessionId, session, { type: "resumed", external: false });
    // The branch it starts on, which another conversation of the worktree may have changed.
    if (session.branch) this.emit(input.sessionId, session, { type: "branch", branch: session.branch });
    return { ok: true, capabilities };
  }

  async send(input: CodeSendInput): Promise<boolean> {
    const session = this.sessions.get(input.sessionId);
    if (!session?.running || !session.run) return false;
    if (input.model && !isDeclaredCodeModel(session.capabilities, input.model, input.effort)) return false;
    this.emit(input.sessionId, session, { type: "user_message", text: input.text });
    // The conversation keeps the message as written; the CLI reads its mentions named.
    // Only a mode the CLI declared is switched to; one it merely reported (Codex's own policy) stays as it is.
    const permissionMode = codePermissionModeOf(session.capabilities, input.permissionMode)?.id ?? null;
    await session.run.send(codeCliText(input.text), { model: input.model, effort: input.effort, permissionMode });
    return true;
  }

  async interrupt(sessionId: string): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session?.running || !session.run || !session.capabilities.interrupt) return false;
    await session.run.interrupt();
    return true;
  }

  async respond(input: CodeRespondInput): Promise<boolean> {
    const session = this.sessions.get(input.sessionId);
    if (!session?.running || !session.run) return false;
    this.emit(input.sessionId, session, input.answer.kind === "question"
      ? { type: "question_answered", requestId: input.requestId, answers: input.answer.answers }
      : { type: "approval_resolved", requestId: input.requestId, decision: input.answer.decision });
    await session.run.respond(input.requestId, input.answer);
    return true;
  }

  /** What a reloaded page missed, or null when this app does not hold the session. */
  attach(sessionId: string, afterSeq: number): CodeAttachResult | null {
    const session = this.sessions.get(sessionId);
    if (!session) return this.starting.has(sessionId) ? { running: false, events: [] } : null;
    return { running: session.running, events: session.buffer.filter((event) => event.seq > afterSeq) };
  }

  async close(sessionId: string): Promise<void> {
    const starting = this.starting.get(sessionId);
    if (starting) starting.cancelled = true;
    const session = this.sessions.get(sessionId);
    if (session) {
      this.sessions.delete(sessionId);
      session.closing = true;
      await session.run?.close();
    }
    await starting?.result;
  }

  /**
   * Stops the CLIs working in a folder before it goes away. False, stopping
   * nothing, when one of them is in the middle of a turn.
   */
  /** Whether a CLI of this app runs in a folder, mid-turn or between two. */
  inUse(cwd: string): boolean {
    const folder = canonical(cwd);
    return [...this.sessions.values()].some((session) => canonical(session.cwd) === folder);
  }

  async release(cwd: string): Promise<boolean> {
    const folder = canonical(cwd);
    const inside = [...this.sessions.entries()].filter(([, session]) => canonical(session.cwd) === folder);
    if (inside.some(([, session]) => session.running && session.turnId !== null)) return false;
    await Promise.all(inside.map(([sessionId]) => this.close(sessionId)));
    return true;
  }

  async closeAll(): Promise<void> {
    await Promise.all([...new Set([...this.sessions.keys(), ...this.starting.keys()])].map((id) => this.close(id)));
  }

  private emit(sessionId: string, session: LiveSession, event: CodeAdapterEvent): void {
    // The last words of a CLI that another one already replaced would take its numbers.
    const current = this.sessions.get(sessionId);
    if (current && current !== session) return;
    const numbered = { ...event, at: event.at ?? (this.deps.now?.() ?? new Date()).toISOString(),
      seq: session.nextSeq++ } as CodeEvent;
    if (numbered.type === "text") {
      session.buffer = session.buffer.filter((held) => held.type !== "text_delta" || held.messageId !== numbered.messageId);
    }
    session.buffer.push(numbered);
    if (session.buffer.length > BUFFER_LIMIT) session.buffer.splice(0, session.buffer.length - BUFFER_LIMIT);
    this.deps.deliver({ sessionId, events: [numbered] });

    if (event.type === "file_changed") session.reportedFiles = true;
    if (event.type === "turn_started" && !event.parent) {
      session.reportedFiles = false;
      session.turnId = event.turnId;
    }
    if (event.type === "turn_finished" && !event.parent) {
      session.turnId = null;
      void this.readGitState(sessionId, session);
    }
  }

  /**
   * After a turn: the branch, when the CLI switched it, and the files it
   * changed when it did not report them itself.
   */
  private async readGitState(sessionId: string, session: LiveSession): Promise<void> {
    const git = this.deps.git;
    if (!git) return;
    const reported = session.reportedFiles;
    const [branch, files] = await Promise.all([
      git.branch(session.cwd).catch(() => null),
      git.uncommitted(session.cwd).catch(() => null),
    ]);
    if (this.sessions.get(sessionId) !== session) return;
    if (files) {
      const { changes, snapshot } = changedSince(session.files, files);
      session.files = snapshot;
      if (!reported) {
        for (const change of changes) this.emit(sessionId, session, { type: "file_changed", ...change });
      }
    }
    if (branch && branch !== session.branch) {
      session.branch = branch;
      this.emit(sessionId, session, { type: "branch", branch });
    }
  }

  private ended(sessionId: string, session: LiveSession): void {
    if (!session.running) return;
    // A turn the CLI could not close itself must not read as running forever.
    if (session.turnId !== null) {
      this.emit(sessionId, session, {
        type: "turn_finished", turnId: session.turnId,
        ...(session.closing ? { reason: "interrupted" }
          : { reason: "error", error: `${CODE_AGENT_CLI_LABELS[session.cli]} stopped before the turn finished.` }),
      });
    }
    session.running = false;
    this.deps.deliver({ sessionId, events: [], ended: true });
  }
}

function messageOf(error: unknown): string | undefined {
  return error instanceof Error ? error.message.slice(0, 2_000) : undefined;
}

/** A folder as the file system resolves it, so two spellings of one folder compare equal. */
function canonical(folder: string): string {
  try {
    return realpathSync(folder);
  } catch {
    return path.resolve(folder);
  }
}
