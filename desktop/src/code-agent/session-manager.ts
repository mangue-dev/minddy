import { isDeclaredCodeModel, type CodeAgentCapabilities, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import type {
  CodeAttachResult, CodeEventMessage, CodeRespondInput, CodeSendInput, CodeStartInput, CodeStartResult,
} from "@/lib/code-agent/desktop";
import type { CodeEvent } from "@/lib/code-agent/events";
import { changedSince, type GitFileStat } from "@/lib/code-agent/git-changes";
import type { CodeAdapterEvent, CodeAgentAdapter, CodeAgentRun } from "./adapter";

/**
 * The code agent sessions running in this app (MIN-1132). Each one is a CLI
 * process driven by its adapter. The manager numbers the events, sends them
 * to the main window, and keeps them in memory so a reloaded page attaches
 * again and replays what it missed before it was saved.
 *
 * It knows no Electron API: the shell hands it the window delivery, the
 * folder a session works in and the adapters.
 */

/** Events kept per session for a page that attaches again. */
const BUFFER_LIMIT = 5_000;

export interface CodeSessionManagerDeps {
  adapters: Partial<Record<CodeAgentCli, CodeAgentAdapter>>;
  /** The project's repository on this computer, or null. */
  repository(projectId: string): string | null;
  /** The folder a session works in; null when the project has no repository here. */
  workspace(projectId: string, sessionId: string): Promise<string | null>;
  /** Whether the CLI's executable is on this computer. */
  installed(cli: CodeAgentCli): Promise<boolean>;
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
  /** The branch last reported, so a turn that kept it reports nothing. */
  branch: string | null;
  /** The CLI reported a file change during the current turn. */
  reportedFiles: boolean;
  /** Uncommitted files as last read, so the fallback reports only what moved. */
  files: Map<string, string>;
}

export class CodeSessionManager {
  private readonly sessions = new Map<string, LiveSession>();
  private readonly starting = new Map<string, Promise<CodeStartResult>>();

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
    if (pending) return pending;
    const started = this.launch(input).finally(() => this.starting.delete(input.sessionId));
    this.starting.set(input.sessionId, started);
    return started;
  }

  private async launch(input: CodeStartInput): Promise<CodeStartResult> {
    const adapter = this.deps.adapters[input.cli];
    if (!adapter) return { ok: false, reason: "unsupported" };
    if (!(await this.deps.installed(input.cli))) return { ok: false, reason: "cli_missing" };
    const cwd = await this.deps.workspace(input.projectId, input.sessionId);
    if (!cwd) return { ok: false, reason: "no_repo" };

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
      branch: null, reportedFiles: false, files: new Map(),
    };
    // What the folder already holds is not this session's work.
    if (this.deps.git) {
      const [branch, files] = await Promise.all([
        this.deps.git.branch(cwd).catch(() => null),
        this.deps.git.uncommitted(cwd).catch(() => []),
      ]);
      session.branch = branch;
      session.files = changedSince(new Map(), files).snapshot;
    }
    this.sessions.set(input.sessionId, session);
    try {
      session.run = await adapter.start({
        cwd,
        model: input.model,
        effort: input.effort,
        resumeId: input.resumeId,
        emit: (event) => this.emit(input.sessionId, session, event),
        ended: () => this.ended(input.sessionId, session),
      });
    } catch (error) {
      this.sessions.delete(input.sessionId);
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    // The CLI's session may have moved on outside minddy since; it is resumed as it is.
    if (input.resumeId) this.emit(input.sessionId, session, { type: "resumed", external: false });
    return { ok: true, capabilities };
  }

  async send(input: CodeSendInput): Promise<boolean> {
    const session = this.sessions.get(input.sessionId);
    if (!session?.running || !session.run) return false;
    if (input.model && !isDeclaredCodeModel(session.capabilities, input.model, input.effort)) return false;
    this.emit(input.sessionId, session, { type: "user_message", text: input.text });
    await session.run.send(input.text, { model: input.model, effort: input.effort });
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
    if (!session) return null;
    return { running: session.running, events: session.buffer.filter((event) => event.seq > afterSeq) };
  }

  async close(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    this.sessions.delete(sessionId);
    await session.run?.close();
  }

  async closeAll(): Promise<void> {
    await Promise.all([...this.sessions.keys()].map((id) => this.close(id)));
  }

  private emit(sessionId: string, session: LiveSession, event: CodeAdapterEvent): void {
    const numbered = { ...event, at: event.at ?? (this.deps.now?.() ?? new Date()).toISOString(),
      seq: session.nextSeq++ } as CodeEvent;
    session.buffer.push(numbered);
    if (session.buffer.length > BUFFER_LIMIT) session.buffer.splice(0, session.buffer.length - BUFFER_LIMIT);
    this.deps.deliver({ sessionId, events: [numbered] });

    if (event.type === "file_changed") session.reportedFiles = true;
    if (event.type === "turn_started" && !event.parent) session.reportedFiles = false;
    if (event.type === "turn_finished" && !event.parent) void this.readGitState(sessionId, session);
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
    if (!this.sessions.has(sessionId)) return;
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
    session.running = false;
    this.deps.deliver({ sessionId, events: [], ended: true });
  }
}

function messageOf(error: unknown): string | undefined {
  return error instanceof Error ? error.message.slice(0, 2_000) : undefined;
}
