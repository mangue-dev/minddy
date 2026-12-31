import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import path from "node:path";

import {
  CODE_AGENT_CLI_LABELS, codeFastFor, codePermissionModeOf, isDeclaredCodeModel, type CodeAgentCapabilities, type CodeAgentCli,
} from "@/lib/code-agent/capabilities";
import { isAcpCli } from "@/lib/code-agent/acp-profiles";
import type {
  CodeAnswer, CodeAttachResult, CodeEventMessage, CodePermissionModeInput, CodePermissionModeOutcome, CodeRespondInput, CodeSendAttachment, CodeSendInput, CodeSessionDeletion, CodeStartFailure, CodeStopCommandInput,
  CodeStartInput, CodeStartResult,
} from "@/lib/code-agent/desktop";
import { codeAgentContext } from "@/lib/code-agent/agent-context";
import { codeCliText } from "@/lib/code-agent/cli-message";
import { codeCommandOf } from "@/lib/code-agent/commands";
import type { CodeEvent, CodeImage, CodeServerPage } from "@/lib/code-agent/events";
import { codeBackgroundCommands } from "@/lib/code-agent/background-commands";
import type { CodeCliUsage } from "@/lib/code-agent/usage";
import {
  CODE_IMAGES_MAX, codeFilesText, fileNameOf, imageMimeOfPath, imageReferences, localImagePath, namedImagePaths, type CodeCliFile, type CodeFoundImage,
} from "@/lib/code-agent/images";
import { CodeRepliesFilter, takeCodeReplies } from "@/lib/code-agent/next-replies";
import { codeContextText } from "@/lib/code-agent/page-context";
import {
  CODE_NOTES_MAX, CodeNotesFilter, codeSideChatText, takeCodeNotes, type CodeNote, type CodeNotePeer,
} from "@/lib/code-agent/side-chat";
import { mcpUnavailable, type CodeMcpServer } from "@/lib/code-agent/mcp-server";
import { changedSince, type GitFileStat } from "@/lib/code-agent/git-changes";
import { turnDiffEntries, workingPath, type CodeDiffEntry } from "@/lib/code-agent/turn-diff";
import { CodeWorktreeTraces, type CodeTurnClaims } from "@/lib/code-agent/worked-branches";
import type { CodeAdapterEvent, CodeAgentAdapter, CodeAgentRun, CodeTurnOptions } from "./adapter";
import type { CodeGitHead, CodeTreeDiffFile } from "./git-state";

/**
 * The code agent sessions running in this app (MIN-1132). Each one is a CLI
 * process driven by its adapter. The manager numbers the events, sends them
 * to the main window, and keeps them in memory so a reloaded page attaches
 * again and replays what it missed before it was saved.
 *
 * It knows no Electron API: the shell hands it the window delivery, the
 * folder a session works in (the repository, or a worktree of it) and the
 * adapters.
 */

/**
 * Events kept per session for a page that attaches again. Live text goes
 * first: the finished text that replaces it holds the same words.
 */
const BUFFER_LIMIT = 5_000;
/** Previews one event carries: the rest are counted. */
const IMAGES_MAX = CODE_IMAGES_MAX;
/** Characters of previews one event carries, well inside a persistence batch. */
const IMAGES_MAX_CHARS = 600_000;
/** How long the previews of one event may take before it goes on without them. */
const IMAGES_TIMEOUT_MS = 10_000;
/**
 * How long a session stays at rest before its CLI is closed (MIN-1399): it
 * holds memory, a git watcher and its worktree. The next message starts it
 * again, on the same CLI session.
 */
export const CODE_SESSION_IDLE_MS = 15 * 60_000;
/** A check this late means that the computer slept: the time spent asleep does not count as rest. */
const SLEPT_MS = 60_000;
/** How long a command or a sub-agent holds the agent, a message waiting, before it goes to the background: a short one is left to finish (MIN-1406). */
const CALL_HOLD_MS = 3_000;
/** How often a waiting message is looked at. */
const UNREAD_CHECK_MS = 1_000;
/** What a turn's agent does once it has read the message that started it. */
const READ_BY = new Set<CodeAdapterEvent["type"]>(["text", "text_delta", "reasoning", "tool_started", "compaction"]);
/** Notes kept for a conversation that takes none now, the latest ones. */
const WAITING_NOTES_MAX = 10;

/** A small copy of an image for the chat, made by the shell; null when it cannot read it. */
export type CodeImagePreview = { preview: string; width?: number; height?: number } | null;

export interface CodeSessionManagerDeps {
  adapters: Partial<Record<CodeAgentCli, CodeAgentAdapter>>;
  /** The project's repository on this computer, or null. */
  repository(projectId: string): string | null;
  /**
   * The folder a session works in, or why there is none: null when the
   * project has no repository here.
   */
  workspace(input: CodeStartInput & { projectId: string }): Promise<string | null | { reason: CodeStartFailure; message?: string }>;
  /** The folder of its own a session without a project's folder works in, the same one each time (MIN-1308). */
  ownFolder(input: CodeStartInput): Promise<string>;
  /** Whether the CLI's executable is on this computer. */
  installed(cli: CodeAgentCli): Promise<boolean>;
  /** The folder a CLI's account runs with, null for the main one; null when this computer has no such account (accounts.ts). */
  account(cli: CodeAgentCli, accountId: string | null): Promise<{ folder: string | null } | null>;
  /** minddy's MCP server for a session, or null when it is out of reach. */
  mcp(input: CodeStartInput): Promise<CodeMcpServer | null>;
  /**
   * Whether the session sees minddy's server alone, none of the machine's own
   * servers or connectors: a teammate's conversation on a shared runner
   * (MIN-1215). Absent: never.
   */
  mcpAlone?(input: CodeStartInput): Promise<boolean>;
  /**
   * Nobody is at this machine to approve a folder in its CLI: they are told to
   * trust the ones they work in (`trustFolders` in adapter.ts). The runner.
   */
  unattended?: boolean;
  /** Delivers events to the main window. */
  deliver(message: CodeEventMessage): void;
  /**
   * Where the files the person sends are saved for a session's CLI: `prepare`
   * makes the folder and returns it, `save` writes a message's files there.
   */
  files?: {
    prepare(sessionId: string): Promise<string>;
    save(sessionId: string, attachments: readonly CodeSendAttachment[]): Promise<CodeCliFile[]>;
  };
  /**
   * The preview of an image: its bytes as a data URL, or a file the manager
   * already checked is inside the session's folders.
   */
  preview?(source: { dataUrl: string } | { path: string }): Promise<CodeImagePreview>;
  /**
   * The home page of a local server the agent left running (MIN-1375): waits
   * for the server to answer, then reads its title and a picture of it. Null
   * when it shows no page. Absent where nothing can draw one: the runner.
   */
  serverPage?(url: string, signal: AbortSignal): Promise<CodeServerPage | null>;
  /** The working folder's git state, read at the end of each turn. */
  git?: {
    /** Whether the folder is in git at all (MIN-1291). Absent: it is. */
    isRepository?(cwd: string): boolean;
    /** Its branch, commit and whether that commit is pushed (git-state.ts). */
    head(cwd: string): Promise<CodeGitHead>;
    uncommitted(cwd: string): Promise<GitFileStat[]>;
    /** The repositories its remotes name (git-state.ts). */
    remotes?(cwd: string): Promise<string[] | undefined>;
    /** The branches written to since then that `claims` accepts (git-state.ts). */
    worked?(cwd: string, since: Date, claims: CodeTurnClaims): Promise<string[]>;
    /** The working folder as a git tree, or null (git-state.ts). */
    snapshot?(cwd: string): Promise<string | null>;
    /** The files between two trees, with their patches; `keep` picks the turn's own. */
    diff?(cwd: string, from: string, to: string,
      keep: (entries: CodeDiffEntry[]) => CodeDiffEntry[]): Promise<CodeTreeDiffFile[]>;
  };
  now?: () => Date;
}

/** A message of the person the agent has not read yet. */
interface UnreadMessage {
  /** The next turn starts with it: the first thing the agent does there shows it was read. */
  opensTurn: boolean;
  /**
   * Only the calls started before then are moved out of its way: null
   * until some were, and 0 for a message that no longer waits in the CLI.
   */
  clearedAt: number | null;
}

interface LiveSession {
  cli: CodeAgentCli;
  cwd: string;
  input: CodeStartInput;
  /** The CLI's own session, once it said so. */
  nativeSessionId: string | null;
  run: CodeAgentRun | null;
  capabilities: CodeAgentCapabilities;
  nextSeq: number;
  buffer: CodeEvent[];
  running: boolean;
  /**
   * The questions and approvals the CLI waits on: an answer to anything else
   * is refused. False for an approval that could not be shown whole, which
   * can only be denied, outside full access.
   */
  requests: Map<string, "question" | boolean>;
  /** The mode last picked outside a message, a new object each time: it wins over that of a message being sent. */
  pickedMode: { id: string } | null;
  /** The top-level turn that started and has not finished. */
  turnId: string | null;
  /** minddy stopped the CLI: what it cuts was not a failure. */
  closing: boolean;
  /** The branch last reported, so a turn that kept it reports nothing. */
  branch: string | null;
  /**
   * The session works in the project's folder itself, which the person and
   * other conversations use too: the branch it is on is this conversation's
   * only once a turn worked on it (`readGitState`).
   */
  inRepository: boolean;
  /** The session works in a folder minddy made for it, apart from any project's (MIN-1308). */
  ownFolder: boolean;
  /** The branches already reported as written to, so each one is reported once. */
  worked: Set<string>;
  /** When the running turn started, for the branches it writes to; sooner when sub-agents were at work before it. */
  turnSince: Date | null;
  /** When the last turn started, kept while the sub-agents it left behind still work. */
  carriedSince: Date | null;
  /** The sub-agents at work, which may outlive the turn that started them. */
  subagents: Set<string>;
  /** What a turn that ended left at work, sub-agents and workflows; a turn cut short takes it along, as `codeActivity` reads it. */
  background: Set<string>;
  /** The commands left in the background and still running, by the call that started each. */
  commands: Set<string>;
  /** The top-level calls the agent waits for, and since when; `movable` for a command or a sub-agent, which can go on in the background. */
  holding: Map<string, { since: number; movable: boolean }>;
  /** The person's messages the agent has not read, by id. */
  unread: Map<string, UnreadMessage>;
  /** The next look at whether a command keeps the agent from one of them. */
  unreadTimer: ReturnType<typeof setTimeout> | null;
  /** The page read, or being read, of each local server among them, by the same call. */
  serverPages: Map<string, { url: string; abort: AbortController }>;
  /** What the turn's tools named, to recognize the worktrees and branches the agent worked in. */
  traces: CodeWorktreeTraces;
  /** The same of the other conversations' turns that ran during this one, in any folder. */
  alongside: Set<CodeWorktreeTraces>;
  /** Where the repository folder was when the running turn started. */
  turnHead: Promise<CodeGitHead | null> | null;
  /** The CLI reported a file change during the current turn. */
  reportedFiles: boolean;
  /** Uncommitted files as last read, so the fallback reports only what moved. */
  files: Map<string, string>;
  /** The folder of the files the person sent, which previews may read too. */
  filesDir: string | null;
  /** The file each read tool opened, by tool id: an image it read gets its preview. */
  reads: Map<string, string>;
  /**
   * Images outside the worktree that the agent already read or the person
   * named: the text may cite them, since the CLI has them anyway.
   */
  knownImages: Set<string>;
  /** The messages being written, by message id: the notes in one (side-chat.ts) and the replies that close it (next-replies.ts) never show. */
  writing: Map<string, { notes: CodeNotesFilter; replies: CodeRepliesFilter }>;
  /** A side chat's CLI started from a copy, and has not been told so yet. */
  opening: boolean;
  /** Notes it sent since the person's last message. */
  notesSent: number;
  /** What its last message ran with, for a note that joins the turn. */
  turnOptions: CodeTurnOptions | null;
  /** Its CLI has minddy's tools. */
  minddy: boolean;
  /** Events wait their turn behind one whose previews are being made, so the order holds. */
  queue: Promise<void>;
  waiting: number;
  /** The folder as it was when the person sent the message that starts the next turn. */
  before: Promise<string | null> | null;
  /** The running top-level turn and the folder as it was before it. */
  turnBefore: { turnId: string; tree: Promise<string | null> } | null;
  /** The last turn's closing snapshot: the next message waits for it, so its work stays out. */
  settled: Promise<void>;
  /** What the ended turns still have to report: the files they changed, the branch. */
  reports: Promise<unknown>;
  /** The files the CLI said the running turn touched, as git names them. */
  reportedPaths: Set<string>;
  /** Another conversation worked in the same folder during the running turn. */
  shared: boolean;
  /** The CLI's own session holds messages: starting again continues it. */
  resumable: boolean;
  /** When something last happened in it: an event, or a person who opened it or acted on it. */
  activeAt: number;
  /** The next look at whether it is at rest. */
  idleTimer: ReturnType<typeof setTimeout> | null;
  /**
   * Set once the CLI is closed for being at rest, resolved when it stopped.
   * The session stays held, with its events and what starts it again.
   */
  retired: Promise<void> | null;
  /** A message waits for the closed CLI to start again: its end is not told, the conversation goes on. */
  waking: boolean;
  /** minddy's tools were out of reach: in this start, and in the one closed at rest before it, which said so. */
  withoutMinddy: { now: boolean; before: boolean };
}

/**
 * Whether closing a session's CLI would lose nothing: no turn, sub-agent,
 * background command or scheduled turn, nobody asked anything, no event
 * waiting, and a session of the CLI's own to come back to if anything was said.
 */
export function isCodeSessionAtRest(session: Pick<LiveSession,
  "run" | "turnId" | "requests" | "background" | "commands" | "waiting" | "capabilities" | "nativeSessionId" | "resumable">): boolean {
  return session.run !== null && session.turnId === null && session.requests.size === 0 && session.background.size === 0 &&
    session.commands.size === 0 && session.waiting === 0 && session.run.scheduled?.() !== true &&
    (!session.resumable || (session.capabilities.resume && session.nativeSessionId !== null));
}

/** What waits for a conversation's next step from the one beside it (side-chat.ts). */
interface CodeMail {
  /** `shown`: the conversation says it received it. */
  notes: Array<CodeNote & { sessionId: string; shown: boolean }>;
  /** A side chat opened: its agent learns how to write to it. */
  sideChatOpen: boolean;
}

/** What a conversation nobody follows answers to its agent's questions. */
const UNATTENDED_ANSWER = "Nobody is available to answer. Take the most reasonable option, say which one you took, and carry on.";

const ALLOW: CodeAnswer = { kind: "approval", decision: "allow" };

/**
 * Whether the session runs in full access, as its CLI took it from the person
 * or from their settings. The CLI may still ask (MIN-1360): Claude Code to
 * start on the plan it wrote, Codex in a turn that started in another mode.
 */
function fullAccess(session: LiveSession): boolean {
  return codePermissionModeOf(session.capabilities, session.run?.permissionMode?.())?.kind === "full_access";
}

/** A plan's usage read less than this long ago is answered again as is: each read starts a CLI. */
const USAGE_TTL_MS = 20_000;

function usageKey(cli: CodeAgentCli, accountId: string | null | undefined): string {
  return `${cli}:${accountId ?? ""}`;
}

export class CodeSessionManager {
  private readonly sessions = new Map<string, LiveSession>();
  /** By CLI and account. */
  private readonly usageReads = new Map<string, { at: number; value: Promise<CodeCliUsage | null> }>();
  private readonly starting = new Map<string, { result: Promise<CodeStartResult>; cancelled: boolean }>();
  /** By conversation, live or not. Held in memory: a note not taken before the app quits stays in the sender's conversation. */
  private readonly mail = new Map<string, CodeMail>();

  constructor(private readonly deps: CodeSessionManagerDeps) {}

  /** What a CLI declares, read in the project's repository when there is one. */
  async capabilities(cli: CodeAgentCli, projectId: string | null, accountId: string | null = null): Promise<CodeAgentCapabilities | null> {
    const adapter = this.deps.adapters[cli];
    if (!adapter || !(await this.deps.installed(cli))) return null;
    const account = await this.deps.account(cli, accountId);
    if (!account) return null;
    const cwd = projectId ? this.deps.repository(projectId) : null;
    return adapter.capabilities(cwd ?? process.cwd(), account.folder);
  }

  /** How much of its plan an account of a CLI on this computer has used; null when it cannot say. */
  async usage(cli: CodeAgentCli, accountId: string | null = null): Promise<CodeCliUsage | null> {
    const adapter = this.deps.adapters[cli];
    if (!adapter?.usage || !(await this.deps.installed(cli))) return null;
    const key = usageKey(cli, accountId);
    const read = this.usageReads.get(key);
    if (read && Date.now() - read.at < USAGE_TTL_MS) return read.value;
    const account = await this.deps.account(cli, accountId);
    if (!account) return null;
    const entry = { at: Date.now(), value: adapter.usage(account.folder) };
    this.usageReads.set(key, entry);
    // A failed read is not kept: the next one asks again.
    entry.value.catch(() => {
      if (this.usageReads.get(key) === entry) this.usageReads.delete(key);
    });
    return entry.value;
  }

  start(input: CodeStartInput): Promise<CodeStartResult> {
    const pending = this.starting.get(input.sessionId);
    if (pending) return pending.result;
    const live = this.sessions.get(input.sessionId);
    if (live?.running && !live.retired) return Promise.resolve({ ok: true, capabilities: live.capabilities });
    const entry = { cancelled: false, result: Promise.resolve<CodeStartResult>({ ok: false, reason: "failed" }) };
    this.starting.set(input.sessionId, entry);
    entry.result = this.launch(input, () => entry.cancelled).finally(() => this.starting.delete(input.sessionId));
    return entry.result;
  }

  /** The sessions whose CLI runs, for a page that has just loaded. */
  live(): string[] {
    return [...this.sessions].filter(([, session]) => session.running && session.run && !session.retired).map(([id]) => id);
  }

  private async launch(input: CodeStartInput, cancelled: () => boolean): Promise<CodeStartResult> {
    const adapter = this.deps.adapters[input.cli];
    if (!adapter) return { ok: false, reason: "unsupported" };
    // None of the added agents may be left: the one this conversation is with is then gone, not to install.
    if (input.cli !== "acp" && !(await this.deps.installed(input.cli))) return { ok: false, reason: "cli_missing" };
    let account: Awaited<ReturnType<CodeSessionManagerDeps["account"]>>;
    try {
      account = await this.deps.account(input.cli, input.accountId ?? null);
    } catch (error) {
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    // Never another account in its place: someone else's plan would pay.
    if (!account) return { ok: false, reason: "account_missing" };
    if (input.cli === "acp" && !(await this.deps.installed(input.cli))) return { ok: false, reason: "cli_missing" };
    const { projectId, sideChat } = input;
    // Closed at rest: its CLI stops before another one opens the same session.
    // That session is the one to continue, saved by the page or not.
    const before = this.sessions.get(input.sessionId);
    if (before?.retired) await before.retired;
    const resumeId = before?.retired ? (before.resumable ? before.nativeSessionId : null) : input.resumeId;
    const copies = sideChat !== undefined && resumeId === null;
    if (copies && !this.forkSource(input)) {
      return { ok: false, reason: "failed", message: "The main conversation has not started: there is nothing to open a side chat from." };
    }
    const ownFolder = input.withoutFolder === true;
    let workspace: Awaited<ReturnType<CodeSessionManagerDeps["workspace"]>>;
    try {
      workspace = ownFolder ? await this.deps.ownFolder(input)
        : projectId ? await this.deps.workspace({ ...input, projectId }) : null;
    } catch (error) {
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    if (!workspace) return { ok: false, reason: "no_repo" };
    if (typeof workspace !== "string") return { ok: false, ...workspace };
    const cwd = workspace;
    const repository = ownFolder || !projectId ? null : this.deps.repository(projectId);
    const git = this.gitIn(cwd, ownFolder);

    let capabilities: CodeAgentCapabilities;
    let mcpAlone: boolean;
    try {
      mcpAlone = await this.deps.mcpAlone?.(input) ?? false;
      capabilities = await adapter.capabilities(cwd, account.folder);
    } catch (error) {
      return { ok: false, reason: "failed", message: messageOf(error) };
    }
    if (input.model && !isDeclaredCodeModel(capabilities, input.model, checkedEffort(input))) {
      return { ok: false, reason: "invalid_model" };
    }

    const inRepository = repository !== null && canonical(cwd) === canonical(repository);
    const session: LiveSession = {
      cli: input.cli, cwd, input, nativeSessionId: resumeId, run: null, capabilities, nextSeq: input.nextSeq, buffer: [], running: true,
      requests: new Map(), pickedMode: null, turnId: null, closing: false, branch: null, inRepository, ownFolder,
      worked: new Set(), turnSince: null, carriedSince: null, subagents: new Set(), background: new Set(), commands: new Set(), holding: new Map(), unread: new Map(), unreadTimer: null, serverPages: new Map(), traces: new CodeWorktreeTraces(), alongside: new Set(), turnHead: null, reportedFiles: false, files: new Map(),
      filesDir: null, reads: new Map(), knownImages: new Set(), writing: new Map(), opening: copies, notesSent: 0, turnOptions: null, minddy: false, queue: Promise.resolve(), waiting: 0,
      before: null, turnBefore: null, settled: Promise.resolve(), reports: Promise.resolve(), reportedPaths: new Set(), shared: false,
      resumable: resumeId !== null, activeAt: Date.now(), idleTimer: null, retired: null, waking: false,
      withoutMinddy: { now: false, before: before?.retired ? before.withoutMinddy.now : false },
    };
    const [mcp, head, files, filesDir, remotes] = await Promise.all([
      this.deps.mcp(input),
      git?.head(cwd).catch(() => null) ?? null,
      git?.uncommitted(cwd).catch(() => []) ?? [],
      this.deps.files?.prepare(input.sessionId).catch(() => null) ?? null,
      git?.remotes?.(cwd).catch(() => undefined),
    ]);
    const branch = head?.branch ?? null;
    // The repository's branch may be the work of another conversation, whose
    // pull request this one would then show: it counts here only when it is
    // the branch the conversation is for, until a turn works on it.
    if (!inRepository || branch === input.workspace?.branch) session.branch = branch;
    session.filesDir = filesDir;
    session.minddy = mcp !== null;
    // What the folder already holds is not this session's work.
    session.files = changedSince(new Map(), files).snapshot;
    if (cancelled()) return { ok: false, reason: "failed" };
    this.sessions.set(input.sessionId, session);
    let run: CodeAgentRun;
    try {
      run = await adapter.start({
        cwd,
        accountFolder: account.folder,
        model: input.model,
        effort: input.effort,
        fast: codeFastFor(capabilities, input.model, input.fast),
        resumeId,
        forkId: copies ? this.forkSource(input) : null,
        filesDir,
        mcp,
        mcpAlone,
        // A folder minddy made holds nothing yet: only its agent writes there.
        ...(this.deps.unattended && !ownFolder ? {
          trustFolders: [...new Set([cwd, repository ?? cwd].flatMap((folder) => [folder, canonical(folder)]))],
        } : {}),
        instructions: codeAgentContext({
          workspace: input.workspace, worktree: !inRepository, project: projectId !== null, ownFolder: ownFolder ? cwd : null,
          git: ownFolder ? git !== undefined : this.deps.git?.isRepository?.(cwd) ?? true, branch, minddy: mcp !== null,
          sideChat: sideChat !== undefined, neverAsks: input.neverAsks === true,
        }),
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
    if (resumeId) this.emit(input.sessionId, session, { type: "resumed", external: false });
    // The branch it starts on, which another conversation of the worktree may have changed.
    if (session.branch) this.emit(input.sessionId, session, { type: "branch", branch: session.branch, remotes });
    if (copies) this.mailOf(sideChat.sessionId).sideChatOpen = true;
    this.handMail(input.sessionId);
    this.watchRest(input.sessionId, session);
    return { ok: true, capabilities };
  }

  /** Looks at the session again once it could have been at rest for long enough. */
  private watchRest(sessionId: string, session: LiveSession, delay = CODE_SESSION_IDLE_MS): void {
    if (session.idleTimer) clearTimeout(session.idleTimer);
    const due = Date.now() + delay;
    session.idleTimer = setTimeout(() => {
      if (Date.now() - due > SLEPT_MS) session.activeAt = Date.now();
      void this.closeAtRest(sessionId, session);
    }, delay);
    session.idleTimer.unref?.();
  }

  /** Closes a session's CLI once it has been at rest for `CODE_SESSION_IDLE_MS`, else looks again later. */
  private async closeAtRest(sessionId: string, session: LiveSession): Promise<void> {
    const held = () => this.sessions.get(sessionId) === session && session.running;
    // How long until it may close.
    const left = () => (isCodeSessionAtRest(session)
      ? Math.min(CODE_SESSION_IDLE_MS, session.activeAt + CODE_SESSION_IDLE_MS - Date.now()) : CODE_SESSION_IDLE_MS);
    // What the last turn still has to report: the files it changed, its branch.
    if (held() && left() <= 0) await Promise.allSettled([session.settled, session.reports, session.queue]);
    if (!held()) return;
    const wait = left();
    if (wait > 0) {
      this.watchRest(sessionId, session, wait);
      return;
    }
    session.closing = true;
    session.retired = session.run!.close().catch(() => {}).then(() => this.end(sessionId, session));
  }

  /** Starts again a session closed at rest, for the message that needs it. False when it could not. */
  private async wake(session: LiveSession, { sessionId, model, effort, fast, accountId }: CodeSendInput): Promise<boolean> {
    session.waking = true;
    await session.retired;
    // Not when the conversation was closed for good meanwhile.
    const result = this.sessions.has(sessionId) && await this.start({
      ...session.input, model, effort, ...(fast === undefined ? {} : { fast }), ...(accountId === undefined ? {} : { accountId }),
      nextSeq: session.nextSeq,
    });
    if (result && result.ok) return true;
    this.deps.deliver({ sessionId, events: [], ended: true });
    return false;
  }

  /** The CLI session a side chat copies: the one its main conversation runs now, else the saved one. */
  private forkSource({ sideChat }: CodeStartInput): string | null {
    return sideChat ? this.sessions.get(sideChat.sessionId)?.nativeSessionId ?? sideChat.nativeSessionId : null;
  }

  private mailOf(sessionId: string): CodeMail {
    const held = this.mail.get(sessionId) ?? { notes: [], sideChatOpen: false };
    this.mail.set(sessionId, held);
    return held;
  }

  /** The conversations a session's notes go to: its main one, or its side chats that run here or were closed at rest. */
  private notedBy(sessionId: string, session: LiveSession): string[] {
    const main = session.input.sideChat?.sessionId;
    if (main) return [main];
    return [...this.sessions].flatMap(([id, other]) => (other.input.sideChat?.sessionId === sessionId && (other.running || other.retired) ? [id] : []));
  }

  private sendNotes(sessionId: string, session: LiveSession, notes: readonly string[]): void {
    const peer: CodeNotePeer = session.input.sideChat ? "side_chat" : "main";
    session.notesSent += notes.length;
    for (const target of this.notedBy(sessionId, session)) {
      const mail = this.mailOf(target);
      mail.notes = [...mail.notes, ...notes.map((text) => ({ peer, text, sessionId, shown: false }))].slice(-WAITING_NOTES_MAX);
      this.handMail(target);
    }
  }

  /**
   * Shows the notes a live conversation received, and hands them to its agent
   * when they can join its running turn. Otherwise they wait for the person's
   * next message: a note is not meant to start a turn nobody asked for.
   */
  private handMail(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const mail = this.mail.get(sessionId);
    if (!session?.running || !session.run || !mail?.notes.length) return;
    for (const note of mail.notes) {
      if (note.shown) continue;
      note.shown = true;
      this.emit(sessionId, session, { type: "note", peer: note.peer, sessionId: note.sessionId, text: note.text });
    }
    if (session.turnId === null || !session.capabilities.steer || session.requests.size > 0 || !session.turnOptions) return;
    this.mail.delete(sessionId);
    // The mode stays the one it is in now, which may have changed since that message.
    void session.run.send(codeSideChatText(mail).trimStart(), { ...session.turnOptions, permissionMode: null }, []).catch(() => {});
  }

  /**
   * Git as it applies to a session's folder. A folder minddy made is not in
   * git until the agent makes it so, whatever repository holds the app's data
   * (a home folder under git): that one is never read.
   */
  private gitIn(cwd: string, ownFolder: boolean): CodeSessionManagerDeps["git"] {
    const { git } = this.deps;
    return ownFolder && !git?.isRepository?.(cwd) ? undefined : git;
  }

  /**
   * Closes a session's CLI between two turns, for the message that goes on
   * with another account (MIN-1280): `wake` starts it again with that one. What
   * it left in the background ends with it. False when the CLI cannot go on
   * with another account: the message must not be paid by this one instead.
   */
  private async leaveAccount(sessionId: string, session: LiveSession): Promise<boolean> {
    if (session.capabilities.switchAccount !== true || (session.resumable && session.nativeSessionId === null)) return false;
    if (session.retired) return true;
    await Promise.allSettled([session.settled, session.reports, session.queue]);
    // A turn started meanwhile, or the conversation was closed.
    if (this.sessions.get(sessionId) !== session || !session.running || !session.run || session.turnId !== null) return false;
    if (session.retired) return true;
    if (session.idleTimer) clearTimeout(session.idleTimer);
    session.closing = true;
    session.waking = true;
    session.retired = session.run.close().catch(() => {}).then(() => this.end(sessionId, session));
    return true;
  }

  async send(input: CodeSendInput): Promise<boolean> {
    const resting = this.sessions.get(input.sessionId);
    // A message that joins a running turn is that turn's account's.
    if (resting && resting.turnId === null && input.accountId !== undefined && input.accountId !== (resting.input.accountId ?? null) &&
      !(await this.leaveAccount(input.sessionId, resting))) return false;
    // Removed from the runner's terminal, which cannot reach this process: its CLI must not go on with it.
    const paying = resting && !resting.retired && resting.turnId === null ? resting.input.accountId : null;
    if (resting && paying && !(await this.deps.account(resting.cli, paying))) {
      await this.close(input.sessionId);
      this.deps.deliver({ sessionId: input.sessionId, events: [], ended: true });
      return false;
    }
    if (resting?.retired && !(await this.wake(resting, input))) return false;
    const session = this.sessions.get(input.sessionId);
    if (!session?.running || !session.run) return false;
    if (input.model && !isDeclaredCodeModel(session.capabilities, input.model, checkedEffort({ cli: session.cli, effort: input.effort }))) return false;
    session.activeAt = Date.now();
    const { pickedMode } = session;
    const attachments = input.attachments ?? [];
    let files: CodeCliFile[] = [];
    if (attachments.length) {
      if (!this.deps.files) return false;
      try {
        files = await this.deps.files.save(input.sessionId, attachments);
      } catch {
        return false;
      }
      if (this.sessions.get(input.sessionId) !== session || !session.run) return false;
    }
    for (const file of namedImagePaths(input.text)) session.knownImages.add(canonical(file));
    // The conversation shows the files from the person's storage, never from this computer.
    const messageId = randomUUID();
    session.unread.set(messageId, { opensTurn: session.turnId === null, clearedAt: null });
    this.emit(input.sessionId, session, {
      type: "user_message", text: input.text, messageId,
      ...(input.context ? { context: input.context } : {}),
      ...(attachments.length ? { attachments: attachments.map((attachment) => ({
        storage_path: attachment.storage_path, file_name: attachment.file_name,
        mime_type: attachment.mime_type, size_bytes: attachment.data.byteLength,
      })) } : {}),
    });
    await this.snapshotBeforeTurn(input.sessionId, session);
    if (this.sessions.get(input.sessionId) !== session || !session.run) return false;
    // The conversation keeps the message as written; the CLI reads its mentions named, its context, and where its files are.
    // Only a mode the CLI declared is switched to; one it merely reported (Codex's own policy) stays as it is.
    // One picked since the message left is the person's last word.
    const permissionMode = session.pickedMode !== pickedMode && session.pickedMode ? session.pickedMode.id
      : codePermissionModeOf(session.capabilities, input.permissionMode)?.id ?? null;
    const options: CodeTurnOptions = { model: input.model, effort: input.effort, permissionMode,
      ...(input.fast === undefined ? {} : { fast: codeFastFor(session.capabilities, input.model, input.fast) }) };
    const { opening } = session;
    session.opening = false;
    session.resumable = true;
    session.notesSent = 0;
    session.turnOptions = options;
    // What follows a command would be its arguments: the notes wait for the next message.
    const mail = codeCommandOf(input.text) ? undefined : this.mail.get(input.sessionId);
    if (mail) this.mail.delete(input.sessionId);
    try {
      await session.run.send(codeCliText(input.text) + codeContextText(input.context, session.minddy) +
        codeSideChatText({ opening, ...mail }) + codeFilesText(files), options, files, messageId);
    } catch (error) {
      this.emit(input.sessionId, session, { type: "message_failed", messageId });
      throw error;
    }
    this.watchUnread(session);
    return true;
  }

  /**
   * Looks every second at whether a command or a sub-agent keeps the agent
   * from a message sent while it works, and moves it to the background once it
   * has held the agent for `CALL_HOLD_MS` (MIN-1406). A question or an approval
   * on screen comes first: the person is about to answer it.
   */
  private watchUnread(session: LiveSession): void {
    if (session.unreadTimer || !session.run?.backgroundCalls) return;
    if (session.turnId === null || ![...session.unread.values()].some(({ clearedAt }) => clearedAt !== 0)) return;
    session.unreadTimer = setTimeout(() => {
      void this.clearTheWay(session).finally(() => {
        session.unreadTimer = null;
        if (session.running) this.watchUnread(session);
      });
    }, UNREAD_CHECK_MS);
    session.unreadTimer.unref?.();
  }

  private async clearTheWay(session: LiveSession): Promise<void> {
    if (!session.running || session.closing || session.turnId === null) return;
    const now = Date.now();
    if (session.requests.size > 0) {
      // A command that waited for its approval only starts after it.
      for (const call of session.holding.values()) call.since = now;
      return;
    }
    const waiting = [...session.unread.values()];
    // A call started after the others were moved comes from a model that has read the message since, whatever its CLI says.
    const inTheWay = [...session.holding].flatMap(([toolId, { since, movable }]) => (movable && now - since >= CALL_HOLD_MS &&
      waiting.some(({ clearedAt }) => clearedAt === null || since < clearedAt) ? [toolId] : []));
    if (inTheWay.length === 0) return;
    // A CLI that will not is not asked again for these messages.
    const moved = await session.run!.backgroundCalls!(inTheWay).then((done) => (done ? now : null), () => 0);
    if (moved === null) return;
    for (const message of waiting) message.clearedAt ??= moved;
  }

  /** The agent starts on the turn a message opened: it has read it, whether its CLI says so or not. */
  private readByWork(sessionId: string, session: LiveSession): void {
    for (const [messageId, { opensTurn }] of session.unread) {
      if (opensTurn) this.emit(sessionId, session, { type: "message_read", messageId });
    }
  }

  /**
   * Switches a session to a mode its CLI declared, a running turn included
   * where the CLI takes it (MIN-1317). Full access also allows the approvals
   * on screen; anything else already asked still waits for its answer.
   */
  async setPermissionMode({ sessionId, mode }: CodePermissionModeInput): Promise<CodePermissionModeOutcome> {
    const session = this.sessions.get(sessionId);
    if (!session?.running || !session.run || session.retired) return "next_turn";
    session.activeAt = Date.now();
    const declared = codePermissionModeOf(session.capabilities, mode)?.id;
    if (!declared) return "refused";
    if (!session.run.setPermissionMode) return "next_turn";
    const before = session.pickedMode;
    const picked = { id: declared };
    session.pickedMode = picked;
    const switched = await session.run.setPermissionMode(declared).catch(() => false as const);
    if (switched !== true) {
      if (session.pickedMode === picked) session.pickedMode = before;
      return switched || "refused";
    }
    if (fullAccess(session)) {
      const open = [...session.requests];
      for (const [requestId, request] of open) {
        if (request !== "question") await this.respond({ sessionId, requestId, answer: ALLOW }).catch(() => {});
      }
    }
    return "applied";
  }

  async interrupt(sessionId: string): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session?.running || !session.run || session.retired || !session.capabilities.interrupt) return false;
    await session.run.interrupt();
    return true;
  }

  /** Stops one command the agent left in the background (MIN-1334). False when it no longer runs. */
  async stopCommand({ sessionId, toolId }: CodeStopCommandInput): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session?.running || !session.run?.stopCommand || !session.commands.has(toolId)) return false;
    return session.run.stopCommand(toolId).catch(() => false);
  }

  /** Reads the page of each local server whose address is new. */
  private readServerPages(sessionId: string, session: LiveSession): void {
    if (!this.deps.serverPage || session.commands.size === 0) return;
    for (const [toolId, { state, server }] of codeBackgroundCommands(session.buffer, true)) {
      if (state !== "running" || !server?.url || session.serverPages.get(toolId)?.url === server.url) continue;
      void this.readServerPage(sessionId, session, toolId, server.url);
    }
  }

  private async readServerPage(sessionId: string, session: LiveSession, toolId: string, url: string): Promise<void> {
    session.serverPages.get(toolId)?.abort.abort();
    const reading = { url, abort: new AbortController() };
    session.serverPages.set(toolId, reading);
    const page = await this.deps.serverPage?.(url, reading.abort.signal).catch(() => null) ?? {};
    // In its turn: the end of the command may wait in the queue, and nothing follows it.
    this.later(session, () => {
      // Aborted by a newer address, the end of the command or that of the conversation.
      if (reading.abort.signal.aborted) return;
      this.stamp(sessionId, session, { type: "background_command", toolId, state: "running", page });
    });
  }

  async respond(input: CodeRespondInput): Promise<boolean> {
    const session = this.sessions.get(input.sessionId);
    if (!session?.running || !session.run) return false;
    // Never recorded as answered when nothing asked it: the conversation says what the agent was allowed to do.
    const allowable = session.requests.get(input.requestId);
    if (allowable === undefined) return false;
    // Where nobody is asked, one that could not be shown whole is allowed like the others.
    if (!allowable && !session.input.neverAsks && !fullAccess(session) && input.answer.kind === "approval" && input.answer.decision === "allow") return false;
    session.requests.delete(input.requestId);
    this.emit(input.sessionId, session, input.answer.kind === "question"
      ? { type: "question_answered", requestId: input.requestId, answers: input.answer.answers }
      : { type: "approval_resolved", requestId: input.requestId, decision: input.answer.decision });
    await session.run.respond(input.requestId, input.answer);
    this.handMail(input.sessionId);
    return true;
  }

  /** What a reloaded page missed, or null when this app does not hold the session. */
  attach(sessionId: string, afterSeq: number): CodeAttachResult | null {
    const session = this.sessions.get(sessionId);
    if (!session) return this.starting.has(sessionId) ? { running: false, events: [] } : null;
    // Someone opened the conversation, maybe to write in it.
    session.activeAt = Date.now();
    return { running: session.running, events: session.buffer.filter((event) => event.seq > afterSeq) };
  }

  async close(sessionId: string): Promise<void> {
    const starting = this.starting.get(sessionId);
    if (starting) starting.cancelled = true;
    const session = this.sessions.get(sessionId);
    if (session) {
      this.sessions.delete(sessionId);
      session.closing = true;
      if (session.idleTimer) clearTimeout(session.idleTimer);
      for (const { abort } of session.serverPages.values()) abort.abort();
      await (session.retired ?? session.run?.close());
    }
    await starting?.result;
  }

  /**
   * Deletes a conversation's session from its CLI (MIN-1361), stopping it
   * first if it still runs. The files the agent wrote stay. False when the
   * session may still be there: the CLI is missing, or refused.
   */
  async deleteSession({ sessionId, cli, nativeSessionId }: CodeSessionDeletion): Promise<boolean> {
    // A CLI may have opened a session of its own that was never saved.
    const held = this.sessions.get(sessionId)?.nativeSessionId ?? null;
    await this.close(sessionId);
    this.mail.delete(sessionId);
    const ids = [...new Set([held, nativeSessionId])].filter((id): id is string => id !== null);
    if (ids.length === 0) return true;
    const adapter = this.deps.adapters[cli];
    if (!adapter || !(await this.deps.installed(cli))) return false;
    try {
      for (const id of ids) await adapter.deleteSession(id);
      return true;
    } catch {
      return false;
    }
  }

  /** Stops the conversations of an account that goes away, whatever they are doing. */
  async closeAccount(cli: CodeAgentCli, accountId: string): Promise<void> {
    this.usageReads.delete(usageKey(cli, accountId));
    await Promise.all([...this.sessions].filter(([, session]) => session.cli === cli && session.input.accountId === accountId)
      .map(([sessionId]) => this.close(sessionId)));
  }

  /** Whether a CLI of this app runs in a folder, mid-turn or between two. */
  inUse(cwd: string): boolean {
    const folder = canonical(cwd);
    return [...this.sessions.values()].some((session) => session.running && canonical(session.cwd) === folder);
  }

  /**
   * Stops the CLIs working in a folder before it goes away. False, stopping
   * nothing, when one of them is in the middle of a turn.
   */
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

  /**
   * Numbers an event and delivers it. One that names images waits for their
   * previews, and the events after it wait their turn behind it. In full
   * access, an approval is allowed instead, unless it must be `shown`.
   */
  private emit(sessionId: string, session: LiveSession, event: CodeAdapterEvent, shown = false): void {
    const current = this.sessions.get(sessionId);
    if (current && current !== session) return;
    session.activeAt = Date.now();
    // Read or failed, once, and only a message sent from here.
    if ((event.type === "message_read" || event.type === "message_failed") && !session.unread.delete(event.messageId)) return;
    if (!event.parent && READ_BY.has(event.type)) this.readByWork(sessionId, session);
    if (event.type === "error" && event.code === "mcp_unavailable") {
      session.withoutMinddy.now = true;
      // The person did not see the CLI close: nothing new to them.
      if (session.withoutMinddy.before) return;
    }
    if (event.type === "approval" && !shown && !session.input.neverAsks && fullAccess(session)) {
      // An answer that did not go through leaves the person to give it.
      session.run!.respond(event.requestId, ALLOW).catch(() => this.emit(sessionId, session, event, true));
      return;
    }
    const listening = event.type === "text" && !event.parent && this.notedBy(sessionId, session).length > 0;
    const readable = withoutBlocks(session, event, listening ? Math.max(0, CODE_NOTES_MAX - session.notesSent) : 0);
    if (!readable) return;
    event = readable;
    if (event.type === "text" && event.notes) this.sendNotes(sessionId, session, event.notes);
    if (event.type === "session") event = { ...event, worktree: !session.inRepository && !session.ownFolder };
    if (event.type === "question") session.requests.set(event.requestId, "question");
    else if (event.type === "approval") session.requests.set(event.requestId, event.truncated !== true);
    else if (event.type === "question_answered" || event.type === "approval_resolved") session.requests.delete(event.requestId);
    else if (event.type === "turn_finished" && !event.parent) session.requests.clear();
    if (session.input.neverAsks) this.answerAlone(sessionId, event);
    const at = event.at ?? (this.deps.now?.() ?? new Date()).toISOString();
    if (event.type === "tool_started" && event.tool.kind === "read" && event.tool.path) {
      session.reads.set(event.toolId, event.tool.path);
    }
    const found = this.imagesOf(session, event);
    if (!found && session.waiting === 0) {
      this.stamp(sessionId, session, { ...event, at });
      return;
    }
    this.later(session, async () => {
      let ready: CodeAdapterEvent = event;
      if (found) {
        ready = await withTimeout(this.withPreviews(session, event, found), IMAGES_TIMEOUT_MS).catch(() => null)
          ?? withoutFound(event);
      }
      this.stamp(sessionId, session, { ...ready, at });
    });
  }

  /**
   * Answers what the CLI asks in a conversation nobody follows (MIN-1362):
   * full access still leaves it a few approvals, and its questions. Once the
   * event is out, so the conversation shows the request, then its answer.
   */
  private answerAlone(sessionId: string, event: CodeAdapterEvent): void {
    if (event.type !== "question" && event.type !== "approval") return;
    const answer: CodeAnswer = event.type === "approval" ? ALLOW
      : { kind: "question", answers: event.questions.map(({ question }) => ({ question, answer: UNATTENDED_ANSWER })) };
    queueMicrotask(() => void this.respond({ sessionId, requestId: event.requestId, answer }).catch(() => {}));
  }

  /** Runs after every event already waiting, in order. */
  private later(session: LiveSession, task: () => void | Promise<void>): void {
    session.waiting += 1;
    session.queue = session.queue.then(task).catch(() => {}).finally(() => {
      session.waiting -= 1;
    });
  }

  /**
   * The images an event names: what a tool returned or read, what a text
   * cites. Null when there is nothing to preview, so the event goes at once.
   */
  private imagesOf(session: LiveSession, event: CodeAdapterEvent): CodeFoundImage[] | null {
    if (!this.deps.preview) return null;
    if (event.type === "tool_finished") {
      const read = session.reads.get(event.toolId);
      session.reads.delete(event.toolId);
      if (event.ok && read && imageMimeOfPath(read)) session.knownImages.add(canonical(path.resolve(session.cwd, read)));
      if (event.foundImages?.length) return event.foundImages;
      // A CLI that read an image without returning it (Codex's `view_image`) shows the file it opened.
      return event.ok && read && imageMimeOfPath(read) ? [{ name: read, path: read }] : null;
    }
    if (event.type === "text") {
      const found = imageReferences(event.text).flatMap((src): CodeFoundImage[] => {
        const path = localImagePath(src);
        return path && imageMimeOfPath(path) ? [{ name: src, path }] : [];
      });
      return found.length ? found : null;
    }
    return null;
  }

  /** The event with the previews of its images, and the count of those past the limit. */
  private async withPreviews(session: LiveSession, event: CodeAdapterEvent,
    found: CodeFoundImage[]): Promise<CodeAdapterEvent> {
    const preview = this.deps.preview;
    const made = await Promise.all(found.slice(0, IMAGES_MAX * 2).map(async (image): Promise<CodeImage | null> => {
      try {
        let result: CodeImagePreview = null;
        let name = image.name;
        if (image.dataUrl) {
          result = await preview!({ dataUrl: image.dataUrl });
          const inside = image.name.startsWith("/") || /^[a-z]:[\\/]/i.test(image.name)
            ? this.inside(session, image.name) : null;
          name = inside ? inside.name : image.name.startsWith("/") ? fileNameOf(image.name) : image.name;
        } else if (image.path) {
          const inside = this.inside(session, image.path) ?? this.known(session, image.path);
          if (!inside) return null;
          result = await preview!({ path: inside.path });
          name = inside.name;
        }
        if (!result) return null;
        return {
          name: name.slice(0, 500) || "image",
          ...(event.type === "text" ? { src: image.name.slice(0, 2_000) } : {}),
          preview: result.preview,
          ...(result.width ? { width: result.width } : {}),
          ...(result.height ? { height: result.height } : {}),
        };
      } catch {
        return null;
      }
    }));
    const images: CodeImage[] = [];
    let chars = 0;
    for (const image of made) {
      if (!image || images.length >= IMAGES_MAX || chars + image.preview.length > IMAGES_MAX_CHARS) continue;
      images.push(image);
      chars += image.preview.length;
    }
    const more = made.filter(Boolean).length - images.length + Math.max(0, found.length - IMAGES_MAX * 2);
    const base = withoutFound(event);
    return images.length || more > 0
      ? { ...base, ...(images.length ? { images } : {}), ...(more > 0 ? { moreImages: more } : {}) } as CodeAdapterEvent
      : base;
  }

  /**
   * A file inside the session's worktree or its sent files, as an absolute
   * path and the name the chat shows; null for anything outside them.
   */
  private inside(session: LiveSession, file: string): { path: string; name: string } | null {
    const roots = [session.cwd, ...(session.filesDir ? [session.filesDir] : [])];
    const absolute = path.isAbsolute(file) ? file : path.resolve(session.cwd, file);
    const real = canonical(absolute);
    for (const root of roots) {
      const base = canonical(root);
      const relative = path.relative(base, real);
      if (relative && !relative.startsWith("..") && !path.isAbsolute(relative)) {
        // A file sent by the person reads under its own name, not the folder it was saved in.
        return { path: real, name: root === session.filesDir ? fileNameOf(real) : relative.split(path.sep).join("/") };
      }
    }
    return null;
  }

  /** An image outside the worktree the session already has, under its file name alone. */
  private known(session: LiveSession, file: string): { path: string; name: string } | null {
    if (!path.isAbsolute(file)) return null;
    const real = canonical(file);
    return session.knownImages.has(real) ? { path: real, name: fileNameOf(real) } : null;
  }

  private stamp(sessionId: string, session: LiveSession, event: CodeAdapterEvent): void {
    const current = this.sessions.get(sessionId);
    if (current && current !== session) return;
    const numbered = { ...withoutFound(event), at: event.at ?? (this.deps.now?.() ?? new Date()).toISOString(),
      seq: session.nextSeq++ } as CodeEvent;
    if (numbered.type === "text") {
      session.buffer = session.buffer.filter((held) => held.type !== "text_delta" || held.messageId !== numbered.messageId);
    }
    session.buffer.push(numbered);
    if (session.buffer.length > BUFFER_LIMIT) session.buffer.splice(0, session.buffer.length - BUFFER_LIMIT);
    this.deps.deliver({ sessionId, events: [numbered] });

    if (event.type === "session") session.nativeSessionId = event.nativeSessionId;
    if (event.type === "file_changed") {
      session.reportedFiles = true;
      const reported = workingPath(session.cwd, event.path);
      if (reported) session.reportedPaths.add(reported);
    }
    if (event.type === "subagent_started") {
      session.subagents.add(event.subagentId);
      // Not the call of one started in the background: it has ended, or is about to.
      const call = !event.parent && event.toolId ? session.holding.get(event.toolId) : undefined;
      if (call) call.movable = true;
      session.background.add(`subagent:${event.subagentId}`);
    }
    if (event.type === "subagent_finished") {
      session.subagents.delete(event.subagentId);
      session.background.delete(`subagent:${event.subagentId}`);
    }
    if (event.type === "workflow") {
      if (event.status === "running") session.background.add(`workflow:${event.workflowId}`);
      else session.background.delete(`workflow:${event.workflowId}`);
    }
    if (event.type === "tool_started" && !event.parent) {
      session.holding.set(event.toolId, { since: Date.now(), movable: event.tool.kind === "command" });
    }
    if (event.type === "tool_finished" || event.type === "background_command") session.holding.delete(event.toolId);
    if (event.type === "background_command") {
      if (event.state === "running") session.commands.add(event.toolId);
      else {
        session.commands.delete(event.toolId);
        session.serverPages.get(event.toolId)?.abort.abort();
        session.serverPages.delete(event.toolId);
      }
    }
    // What may give a server's address (dev-server.ts).
    if (event.type === "background_command" || event.type === "tool_finished" || event.type === "text") {
      this.readServerPages(sessionId, session);
    }
    if (event.type === "tool_started") {
      if (event.tool.kind === "command") session.traces.add(event.tool.command, event.tool.cwd);
      else if (event.tool.kind === "edit") session.traces.add(event.tool.path);
    }
    if (event.type === "turn_started" && !event.parent) {
      session.reportedFiles = false;
      if (!session.carriedSince) {
        session.traces = session.traces.next();
        session.alongside = new Set();
      }
      session.turnSince = session.carriedSince ?? this.deps.now?.() ?? new Date();
      session.carriedSince = null;
      session.turnId = event.turnId;
      if (session.inRepository) session.turnHead = this.gitIn(session.cwd, session.ownFolder)?.head(session.cwd).catch(() => null) ?? null;
      this.beginTurnDiff(session, event.turnId);
    }
    if (event.type === "turn_finished" && !event.parent) {
      session.turnId = null;
      session.holding.clear();
      for (const message of session.unread.values()) {
        // One the CLI kept opens the next turn; a turn cut short may have lost it.
        if (event.reason === "done") message.opensTurn = true;
        else message.clearedAt = 0;
      }
      if (event.reason !== "done") session.background.clear();
      // The turn used some of the plan: the next read asks the CLI again.
      this.usageReads.delete(usageKey(session.cli, session.input.accountId));
      session.reports = Promise.allSettled([session.reports, this.readGitState(sessionId, session),
        this.finishTurnDiff(sessionId, session, event.turnId)]);
    }
  }

  /**
   * Records the folder before a message that starts a turn, after the last
   * turn's own record. A message that joins a running turn takes none.
   */
  private async snapshotBeforeTurn(sessionId: string, session: LiveSession): Promise<void> {
    const snapshot = this.gitIn(session.cwd, session.ownFolder)?.snapshot;
    if (!snapshot || session.turnId !== null || session.before) return;
    await session.settled;
    if (this.sessions.get(sessionId) !== session || session.turnId !== null || session.before) return;
    const tree = snapshot(session.cwd).catch(() => null);
    session.before = tree;
    await tree;
  }

  /** A top-level turn starts: it takes the folder recorded for its message, or records it now. */
  private beginTurnDiff(session: LiveSession, turnId: string): void {
    const snapshot = this.gitIn(session.cwd, session.ownFolder)?.snapshot;
    session.reportedPaths = new Set();
    session.shared = false;
    const folder = canonical(session.cwd);
    for (const other of this.sessions.values()) {
      if (other === session) continue;
      const together = canonical(other.cwd) === folder;
      // From now on, its commits since its last turn could be this one's.
      if (together) other.carriedSince = null;
      // Sub-agents left behind by a finished turn still write there.
      if (other.turnId === null && other.subagents.size === 0) continue;
      other.alongside.add(session.traces);
      session.alongside.add(other.traces);
      if (!together) continue;
      other.shared = true;
      session.shared = true;
    }
    const tree = session.before ?? (snapshot ? snapshot(session.cwd).catch(() => null) : null);
    session.before = null;
    session.turnBefore = tree ? { turnId, tree } : null;
  }

  /**
   * A top-level turn ended: records the folder again, then reports each file
   * that changed between the two records, with its patch (`file_diff`).
   */
  private async finishTurnDiff(sessionId: string, session: LiveSession, turnId: string): Promise<void> {
    const git = this.gitIn(session.cwd, session.ownFolder);
    const start = session.turnBefore;
    session.turnBefore = null;
    if (!git?.snapshot || !git.diff || start?.turnId !== turnId) return;
    const diff = git.diff;
    const after = git.snapshot(session.cwd).catch(() => null);
    session.settled = after.then(() => {});
    const options = { shared: session.shared, reported: new Set(session.reportedPaths) };
    const [from, to] = await Promise.all([start.tree, after]);
    if (!from || !to || from === to) return;
    const files = await diff(session.cwd, from, to, (entries) => turnDiffEntries(entries, options)).catch(() => []);
    for (const file of files) {
      this.emit(sessionId, session, {
        type: "file_diff", turnId, path: file.path, change: file.change,
        ...(file.additions !== undefined ? { additions: file.additions } : {}),
        ...(file.deletions !== undefined ? { deletions: file.deletions } : {}),
        ...(file.patch !== undefined ? { patch: file.patch } : {}),
        ...(file.omitted ? { omitted: file.omitted } : {}),
      });
    }
  }

  /**
   * After a turn: the branch, when the CLI switched it, every branch the turn
   * wrote to (MIN-1307), and the files it changed when it did not report them
   * itself. In the repository folder, the branch is reported when the turn
   * switched to it, committed on it or pushed it; a turn that went back to
   * where it started leaves the conversation on the last branch it wrote to.
   *
   * When another conversation worked in the folder meanwhile, nothing there
   * tells whose commits are whose. The worktrees and branches this turn made,
   * or was the only one to name, are still its own (MIN-1402).
   */
  private async readGitState(sessionId: string, session: LiveSession): Promise<void> {
    const git = this.gitIn(session.cwd, session.ownFolder);
    if (!git) return;
    const reported = session.reportedFiles;
    const { turnHead, turnSince, traces, alongside, shared } = session;
    session.turnHead = null;
    session.turnSince = null;
    if (session.subagents.size > 0 && !shared) session.carriedSince = turnSince;
    const claims: CodeTurnClaims = {
      folder: !shared,
      worktree: (worktree) => canonical(worktree) === canonical(session.cwd) ? !shared
        : this.ownsWorktree(session, traces, alongside, worktree),
      branch: (branch) => traces.claimsBranch(branch, alongside),
    };
    const [before, head, files, worked, remotes] = await Promise.all([
      turnHead,
      git.head(session.cwd).catch(() => null),
      git.uncommitted(session.cwd).catch(() => null),
      turnSince && git.worked ? git.worked(session.cwd, turnSince, claims).catch((): string[] => []) : [] as string[],
      git.remotes?.(session.cwd).catch(() => undefined),
    ]);
    if (this.sessions.get(sessionId) !== session) return;
    if (files) {
      const { changes, snapshot } = changedSince(session.files, files);
      session.files = snapshot;
      if (!reported) {
        for (const change of changes) this.emit(sessionId, session, { type: "file_changed", ...change });
      }
    }
    // In a shared folder, its branch may be the other conversation's too (MIN-1363).
    const current = head?.branch && (!session.inRepository
      || (workedOn(before, head) && (!shared || claims.branch(head.branch)))) ? head.branch : null;
    // In a worktree, the branch is the folder's; in the repository, the one of the work.
    const branch = current && (!session.inRepository || worked.length === 0 || worked.includes(current)) ? current
      : worked[0] ?? null;
    if (!branch) return;
    const fresh = worked.filter((name) => !session.worked.has(name));
    if (branch === session.branch && fresh.length === 0) return;
    session.branch = branch;
    for (const name of fresh) session.worked.add(name);
    this.emit(sessionId, session, { type: "branch", branch, ...(fresh.length ? { worked: fresh } : {}), remotes });
  }

  /** Whether the agent of a session worked in another worktree of the repository, where no other conversation runs. */
  private ownsWorktree(session: LiveSession, traces: CodeWorktreeTraces, alongside: ReadonlySet<CodeWorktreeTraces>,
    worktree: string): boolean {
    const folder = canonical(worktree);
    return traces.claimsWorktree(worktree, alongside) &&
      ![...this.sessions.values()].some((other) => other !== session && canonical(other.cwd) === folder);
  }

  private ended(sessionId: string, session: LiveSession): void {
    // After the events still waiting for their previews: the end comes last.
    if (session.waiting > 0) this.later(session, () => this.end(sessionId, session));
    else this.end(sessionId, session);
  }

  private end(sessionId: string, session: LiveSession): void {
    if (!session.running) return;
    // A turn the CLI could not close itself must not read as running forever.
    if (session.turnId !== null) {
      this.stamp(sessionId, session, {
        type: "turn_finished", turnId: session.turnId,
        ...(session.closing ? { reason: "interrupted" }
          : { reason: "error", error: `${CODE_AGENT_CLI_LABELS[session.cli]} stopped before the turn finished.` }),
      });
    }
    // The CLI took its background commands with it.
    for (const toolId of session.commands) {
      this.stamp(sessionId, session, { type: "background_command", toolId, state: "interrupted" });
    }
    // Nor will it read a message now, one that had yet to reach it included. One closed at rest shows nothing.
    if (!session.retired) {
      for (const messageId of session.unread.keys()) this.stamp(sessionId, session, { type: "message_failed", messageId });
    }
    session.unread.clear();
    session.running = false;
    if (session.unreadTimer) clearTimeout(session.unreadTimer);
    if (session.idleTimer) clearTimeout(session.idleTimer);
    if (!session.waking) this.deps.deliver({ sessionId, events: [], ended: true });
  }
}

/** An ACP agent lists the levels of the model in use alone (MIN-1281), and leaves out one a model does not have. */
function checkedEffort({ cli, effort }: Pick<CodeStartInput, "cli" | "effort">): string | null {
  return isAcpCli(cli) ? null : effort;
}

/** Whether a turn switched to the branch the folder is on, committed on it or pushed it. */
function workedOn(before: CodeGitHead | null, after: CodeGitHead): boolean {
  return before !== null &&
    (after.branch !== before.branch || after.commit !== before.commit || (after.pushed && !before.pushed));
}

/**
 * An event without the blocks the agent writes for minddy: the replies that
 * close a message, which a top-level text keeps as its `suggestions`, and its
 * notes to the other conversation, of which it keeps `notesLeft` at most as
 * its `notes`. Null for a piece of live text with nothing to show.
 */
function withoutBlocks(session: LiveSession, event: CodeAdapterEvent, notesLeft: number): CodeAdapterEvent | null {
  switch (event.type) {
    case "text_delta": {
      const filters = session.writing.get(event.messageId) ?? { notes: new CodeNotesFilter(), replies: new CodeRepliesFilter() };
      session.writing.set(event.messageId, filters);
      const delta = filters.replies.push(filters.notes.push(event.delta));
      return delta ? { ...event, delta } : null;
    }
    case "text": {
      session.writing.delete(event.messageId);
      // The replies first: they are the very end of the message as written.
      const { text: written, replies } = takeCodeReplies(event.text);
      const { text, notes } = takeCodeNotes(written, notesLeft);
      return { ...event, text, ...(replies.length && !event.parent ? { suggestions: replies } : {}), ...(notes.length ? { notes } : {}) };
    }
    case "subagent_finished":
      return event.summary ? { ...event, summary: takeCodeNotes(takeCodeReplies(event.summary).text, 0).text } : event;
    case "turn_finished":
      // A message cut short has no final text to forget it.
      if (!event.parent) session.writing.clear();
      return event;
    default:
      return event;
  }
}

/** An event without the images an adapter found, which never leave the desktop. */
function withoutFound(event: CodeAdapterEvent): CodeAdapterEvent {
  if (event.type !== "tool_finished" || !("foundImages" in event)) return event;
  const { foundImages: _found, ...rest } = event;
  return rest as CodeAdapterEvent;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then((value) => {
      clearTimeout(timer);
      resolve(value);
    }, (error: unknown) => {
      clearTimeout(timer);
      reject(error instanceof Error ? error : new Error(String(error)));
    });
  });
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
