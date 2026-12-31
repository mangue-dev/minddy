/**
 * What the page and the desktop shell exchange about the code agent
 * (MIN-1132): the shapes of the `minddy:code:*` channels and their parsers.
 *
 * The preload bundles this module through the IPC contract, and the shell's
 * bundle has a size ceiling: no zod here, and only type imports from the
 * event format. Every value from the page is bounded; none names a path.
 */

import type { AssistantPageContext } from "@/lib/assistant-types";
import { parseCodeAccountId, parseCodeAccountName } from "./accounts";
import { CODE_AGENT_CLIS, type CodeAgentCapabilities, type CodeAgentCli } from "./capabilities";
import { parseCustomAgentCommand, type CustomAgentCommand } from "./custom-agents";
import type { CodeEvent } from "./events";
import { CODE_ATTACHMENTS_MAX } from "./images";
import { parseCodePageContext } from "./page-context";
import type { CodeFolderListing } from "./remote";

export type { CodeAgentCapabilities, CodeAgentCli };

/** What the shell found of one CLI on this computer. */
export interface CodeCliStatus {
  cli: CodeAgentCli;
  installed: boolean;
  version: string | null;
  /** `null` when the CLI's own check could not say. */
  signedIn: boolean | null;
  /** The address it is signed in with, where the CLI says it (Claude Code). It stays on this computer. */
  email?: string;
  /** Its owner lets the members this machine is shared with run it (`isSharedOnRequest`). */
  shared?: boolean;
  /** The accounts added to it (MIN-1280), beside the one above; absent when there are none. */
  accounts?: CodeCliAccount[];
}

/** An account added to a CLI on this computer (accounts.ts). */
export interface CodeCliAccount {
  id: string;
  name: string;
  signedIn: boolean | null;
  email?: string;
  /** What starts it, on one line, for an agent the person added (custom-agents.ts); its `signedIn` is false when that program is not found. It stays on this computer. */
  command?: string;
  /** Such an agent runs for the members its machine is shared with. */
  shared?: boolean;
}

/** An agent a person adds to this computer (MIN-1281): its name, and the command that starts it. */
export interface CodeAgentAddition {
  name: string;
  agent: CustomAgentCommand;
}

/** `cancelled`: the person declined in the app's own dialog, which shows them the command. */
export type CodeAgentAdded =
  | { status: "added"; id: string }
  | { status: "cancelled" }
  | { status: "failed"; reason: "not_found" | "failed" };

/** Names an account added to a CLI, to rename it with `name` or to remove it. */
export interface CodeAccountRef {
  cli: CodeAgentCli;
  accountId: string;
}

/** The folder linked to a project on this computer: a git repository, or any other folder (MIN-1291). */
export interface CodeRepoState {
  folderName: string;
  /** Where it is; absent from a shell that predates MIN-1234. */
  path?: string;
  /** Whether it is a git repository; absent from a shell that predates MIN-1291, which takes nothing else. */
  git?: boolean;
}

/**
 * A folder of this computer, listed for the folder browser (MIN-1212): its
 * subfolders' names, never its files.
 */
export type CodeFolderAnswer =
  | { status: "done"; listing: CodeFolderListing }
  | { status: "failed"; reason: "not_found" | "failed" };

/** The longest folder path the browser sends. */
export const CODE_FOLDER_PATH_MAX = 4_000;

/** A folder path typed or opened in the folder browser; null for the home folder. */
export function parseCodeFolderPath(value: unknown): string | null | undefined {
  if (value === null || value === undefined) return null;
  return typeof value === "string" && value.length > 0 && value.length <= CODE_FOLDER_PATH_MAX && !value.includes("\0")
    ? value
    : undefined;
}

export type CodeRepoChoice =
  | ({ status: "chosen" } & CodeRepoState)
  /** Nothing was picked, or the folder is gone. */
  | { status: "cancelled" }
  /** The folder is not inside a git repository, for a shell that predates MIN-1291 and takes nothing else. */
  | { status: "not_git" };

export interface CodeLoginResult {
  /** A terminal window opened on the CLI's sign-in. */
  opened: boolean;
  /** The command to run by hand when no terminal could be opened. */
  command: string;
}

export const CODE_WORKSPACE_KINDS = ["issue", "pull_request", "free"] as const;
export type CodeWorkspaceKind = (typeof CODE_WORKSPACE_KINDS)[number];

/**
 * What a session works on, and where: the project's folder itself,
 * or with `worktree` a git worktree of it (MIN-1233). An issue's
 * conversations, and those of the pull requests linked to it, share the
 * issue's worktree; a pull request without an issue gets its head branch's; a
 * free conversation its own. `branch` is the one to create or check out in a
 * worktree the first time; the shell remembers each session's worktree and
 * reopens it after that, whatever the request says.
 */
export interface CodeWorkspaceRequest {
  kind: CodeWorkspaceKind;
  issueId: string | null;
  branch: string | null;
  /** The person asked for a worktree; absent, or in a folder without git, the session works in the project's folder. */
  worktree?: boolean;
  /** `branch` is a pull request's head: it already exists, and is never made from the default branch. */
  pullRequestHead?: boolean;
  /** The pull request's head lives in a fork: the repository's remote does not have it. */
  fromFork?: boolean;
  /** The person turned the issue's context pill off (MIN-1290): the agent is not told about it. */
  issueHidden?: boolean;
  /** The same for the pull request's. */
  pullRequestHidden?: boolean;
}

/**
 * A side chat works in its main conversation's folder, and starts from a copy
 * of that conversation's CLI session until it has one of its own.
 */
export interface CodeSideChatStart {
  sessionId: string;
  /** The main conversation's CLI session, as saved; the shell prefers the one it runs. */
  nativeSessionId: string | null;
}

/** The CLI session of a deleted conversation, for the computer that holds it to delete too (MIN-1361). */
export interface CodeSessionDeletion {
  /** The conversation in minddy. */
  sessionId: string;
  cli: CodeAgentCli;
  /** Its CLI session, as saved; null when none was: the shell deletes the one it runs, if any. */
  nativeSessionId: string | null;
}

export interface CodeStartInput {
  sessionId: string;
  /** Null for a conversation without a project (MIN-1308), which is also `withoutFolder`. */
  projectId: string | null;
  /** Works in a folder of its own rather than in the project's (MIN-1308), whatever `workspace` asks. */
  withoutFolder?: boolean;
  cli: CodeAgentCli;
  /** The CLI's account to run with (accounts.ts); null or absent: its main one. */
  accountId?: string | null;
  model: string | null;
  effort: string | null;
  /** Runs in the CLI's fast mode; absent from an older page, which leaves it off. */
  fast?: boolean;
  /** The CLI's own session to continue, from the saved conversation. */
  resumeId: string | null;
  /** The main conversation this one is a side chat of (MIN-1279). */
  sideChat?: CodeSideChatStart;
  /**
   * Nobody follows it: the shell answers what its CLI asks, so nothing holds
   * it up (a routine's run, MIN-1362).
   */
  neverAsks?: boolean;
  /** The `seq` the next event takes: one past the last persisted event. */
  nextSeq: number;
  workspace: CodeWorkspaceRequest | null;
}

/** The conversation whose folder a session works in: its own, or its main conversation's. */
export function codeFolderSessionId(input: Pick<CodeStartInput, "sessionId" | "sideChat">): string {
  return input.sideChat?.sessionId ?? input.sessionId;
}

export type CodeStartFailure =
  | "no_repo" | "cli_missing" | "unsupported" | "invalid_model" | "failed"
  /** The account the conversation runs with was removed from the computer. */
  | "account_missing"
  /** git could not prepare the worktree; `message` holds its own words. */
  | "worktree_failed"
  /** A worktree for a pull request from a fork: its branch is not on the repository's remote. */
  | "fork";

export type CodeStartResult =
  | { ok: true; capabilities: CodeAgentCapabilities }
  | { ok: false; reason: CodeStartFailure; message?: string };

/**
 * A file sent with a message: where the conversation shows it from (the
 * person's own `chat/{uid}` storage) and its bytes, which the shell hands to
 * the CLI. `file_name` is a name only; the shell picks where it goes.
 */
export interface CodeSendAttachment {
  storage_path: string;
  file_name: string;
  mime_type: string;
  data: Uint8Array;
}

export interface CodeSendInput {
  sessionId: string;
  text: string;
  /** Files sent with the message; absent from an older page. */
  attachments?: CodeSendAttachment[];
  /** What minddy attached to it (page-context.ts); absent from an older page and after the first message. */
  context?: AssistantPageContext;
  /** The account the turn it starts runs with; absent, the session keeps its own. */
  accountId?: string | null;
  model: string | null;
  effort: string | null;
  /** Runs in the CLI's fast mode; absent from an older page, which leaves it as it is. */
  fast?: boolean;
  /** The session's chosen permission mode; absent from an older page, which leaves it as it is. */
  permissionMode?: string | null;
}

export type CodeAnswer =
  | { kind: "question"; answers: Array<{ question: string; answer: string }> }
  | { kind: "approval"; decision: "allow" | "deny" };

export interface CodeRespondInput {
  sessionId: string;
  requestId: string;
  answer: CodeAnswer;
}

/** Stops one command the agent left in the background (MIN-1334), named by the call that started it. */
export interface CodeStopCommandInput {
  sessionId: string;
  toolId: string;
}

/** The conversation whose folder a terminal opens in (MIN-1278): the computer finds the folder itself. */
export interface CodeTerminalInput {
  sessionId: string;
  projectId: string | null;
  withoutFolder: boolean;
  /** Its main conversation, whose folder a side chat works in. */
  sideChatOf: string | null;
}

/** `no_folder`: the folder is no longer on this computer, such as a worktree that was cleaned up. */
export type CodeTerminalOutcome = "opened" | "no_folder" | "failed";

export interface CodePermissionModeInput {
  sessionId: string;
  /** A mode the CLI declared in `permissionModes`. */
  mode: string;
}

/**
 * What became of a permission mode picked in a conversation (MIN-1317):
 * `applied` to its CLI, the running turn included; `next_turn` when the CLI
 * does not run or only takes this mode with a turn; `refused` by the CLI, which
 * keeps the mode it had.
 */
export type CodePermissionModeOutcome = "applied" | "next_turn" | "refused";

export interface CodeAttachResult {
  /** The CLI still runs for this session in this app. */
  running: boolean;
  /** Events this app holds after the requested `seq`. */
  events: CodeEvent[];
}

/**
 * A worktree minddy made on this computer, under the repository's
 * `.minddy/worktrees` folder (MIN-1132). The page learns its folder's name,
 * never its path.
 */
export interface CodeWorktreeSummary {
  /** `<projectId>/<folder name>`: what removing it names. */
  id: string;
  projectId: string;
  /** The issue whose conversations share it, when it is an issue's. */
  issueId: string | null;
  /** The conversations of this computer that started in it. */
  sessionIds: string[];
  folderName: string;
  /** The branch checked out now; null when HEAD is detached. */
  branch: string | null;
  /** Its files on disk, when asked for; the repository's shared history is not counted. */
  sizeBytes: number | null;
  /** Files changed and not committed, new files included. */
  changes: number;
  /** A CLI of this app runs in it now. */
  inUse: boolean;
  /** When a conversation last started in it, else when its folder last changed. */
  usedAt: string | null;
}

export type CodeWorktreeRemovalStatus =
  | "removed"
  /** Not removed: it holds uncommitted changes. Removing it anyway takes `force`. */
  | "dirty"
  /** Not removed: a conversation is working in it. */
  | "busy"
  | "missing"
  | "failed";

export interface CodeWorktreeRemoval {
  id: string;
  status: CodeWorktreeRemovalStatus;
  /** For `dirty`: how many files would be lost. */
  changes?: number;
  /** For `failed`: git's own words. */
  message?: string;
}

export interface CodeWorktreeRemoveInput {
  ids: string[];
  /** Removes one with uncommitted changes too. */
  force: boolean;
  /** Leaves one where a CLI runs, even between two turns: the automatic cleanup's rule. */
  unusedOnly: boolean;
}

/** One message of the `minddy:code:event` channel. */
export interface CodeEventMessage {
  sessionId: string;
  events: CodeEvent[];
  /** The CLI's process ended, for whatever reason. */
  ended?: boolean;
}

/** Characters of a message the page may send to a CLI. */
export const CODE_MESSAGE_MAX_CHARS = 200_000;
/** Bytes of one file sent to a CLI: the largest file the chat uploads (`MAX_ATTACHMENT_UPLOAD_BYTES`). */
export const CODE_SEND_ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;

/** An object of a person's own chat storage: `chat/<user id>/…`, nothing that climbs out of it. */
// oxlint-disable-next-line no-control-regex -- a storage path never holds control characters, which this refuses
const CHAT_STORAGE_PATH = /^chat\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[^\\\u0000-\u001f]{1,900}$/i;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCodeUuid(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null;
}

export function parseCodeCli(value: unknown): CodeAgentCli | null {
  return typeof value === "string" && (CODE_AGENT_CLIS as readonly string[]).includes(value)
    ? (value as CodeAgentCli)
    : null;
}

function label(value: unknown, max: number): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length <= max ? trimmed : undefined;
}

export function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * A branch name a page may ask for: what `git check-ref-format --branch`
 * accepts, narrowed to the characters branch names use in practice, such as
 * `dependabot/npm_and_yarn/@types/node-24`. The shell checks it with git
 * again before using it, and never runs it through a command interpreter.
 */
export function isCodeBranchName(value: unknown): value is string {
  return typeof value === "string" && value.length <= 200 && /^[\p{L}\p{N}_][\p{L}\p{N}._/@+#=,-]*$/u.test(value) &&
    !/\.\.|\/\/|\/\.|@\{|\.lock(\/|$)|[./]$/.test(value);
}

function parseWorkspace(value: unknown): CodeWorkspaceRequest | null | undefined {
  if (value === null || value === undefined) return null;
  const input = record(value);
  if (!input || !(CODE_WORKSPACE_KINDS as readonly unknown[]).includes(input.kind)) return undefined;
  const issueId = input.issueId === null || input.issueId === undefined ? null : parseCodeUuid(input.issueId);
  const branch = input.branch === null || input.branch === undefined ? null : input.branch;
  if ((input.issueId != null && !issueId) || (branch !== null && !isCodeBranchName(branch))) return undefined;
  const kind = input.kind as CodeWorkspaceKind;
  if (kind === "issue" && !issueId) return undefined;
  return {
    kind, issueId, branch,
    ...(input.worktree === true ? { worktree: true } : {}),
    ...(input.pullRequestHead === true ? { pullRequestHead: true } : {}),
    ...(input.fromFork === true ? { fromFork: true } : {}),
    ...(input.issueHidden === true ? { issueHidden: true } : {}),
    ...(input.pullRequestHidden === true ? { pullRequestHidden: true } : {}),
  };
}

/** Letters, digits, dashes and underscores, never a dash first: it becomes an argument of the CLI. */
const NATIVE_SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/;

function parseSideChat(value: unknown): CodeSideChatStart | null | undefined {
  if (value === null || value === undefined) return null;
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const nativeSessionId = input?.nativeSessionId ?? null;
  if (!sessionId || (nativeSessionId !== null &&
    (typeof nativeSessionId !== "string" || !NATIVE_SESSION_ID.test(nativeSessionId)))) return undefined;
  return { sessionId, nativeSessionId };
}

/** An account named by the page: null for the main one, undefined for anything else. */
function parseAccount(value: unknown): string | null | undefined {
  return value === null || value === undefined ? null : parseCodeAccountId(value) ?? undefined;
}

/** `[cli, accountId]`, as the channels that ask something of one account take them. */
export function parseCodeCliAccount([cli, accountId]: readonly unknown[]): [CodeAgentCli, string | null] | null {
  const parsedCli = parseCodeCli(cli);
  const parsed = parseAccount(accountId);
  return parsedCli && parsed !== undefined ? [parsedCli, parsed] : null;
}

export function parseCodeAccountRef(value: unknown): CodeAccountRef | null {
  const input = record(value);
  const cli = parseCodeCli(input?.cli);
  const accountId = parseCodeAccountId(input?.accountId);
  return cli && accountId ? { cli, accountId } : null;
}

export function parseCodeAccountNaming(value: unknown): { cli: CodeAgentCli; name: string } | null {
  const input = record(value);
  const cli = parseCodeCli(input?.cli);
  const name = parseCodeAccountName(input?.name);
  return cli && name ? { cli, name } : null;
}

export function parseCodeAgentAddition(value: unknown): CodeAgentAddition | null {
  const input = record(value);
  const name = parseCodeAccountName(input?.name);
  const agent = parseCustomAgentCommand(input?.agent);
  return name && agent ? { name, agent } : null;
}

export function parseCodeAccountRenaming(value: unknown): (CodeAccountRef & { name: string }) | null {
  const ref = parseCodeAccountRef(value);
  const name = parseCodeAccountName(record(value)?.name);
  return ref && name ? { ...ref, name } : null;
}

export function parseCodeStartInput(value: unknown): CodeStartInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const withoutFolder = input.withoutFolder === true;
  const projectId = parseCodeUuid(input.projectId);
  const cli = parseCodeCli(input.cli);
  const accountId = parseAccount(input.accountId);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const resumeId = label(input.resumeId, 200);
  const nextSeq = input.nextSeq;
  const workspace = parseWorkspace(input.workspace);
  const sideChat = parseSideChat(input.sideChat);
  if (!sessionId || (!projectId && !(withoutFolder && input.projectId === null)) || !cli || accountId === undefined || model === undefined || effort === undefined ||
    resumeId === undefined || workspace === undefined || sideChat === undefined || sideChat?.sessionId === sessionId ||
    typeof nextSeq !== "number" || !Number.isSafeInteger(nextSeq) || nextSeq < 0) {
    return null;
  }
  return { sessionId, projectId, ...(withoutFolder ? { withoutFolder } : {}), cli, ...(accountId ? { accountId } : {}), model, effort, ...(input.fast === true ? { fast: true } : {}),
    resumeId, nextSeq, workspace, ...(sideChat ? { sideChat } : {}), ...(input.neverAsks === true ? { neverAsks: true } : {}) };
}

function parseSendAttachment(value: unknown): CodeSendAttachment | null {
  const input = record(value);
  const storagePath = input?.storage_path;
  const fileName = input?.file_name;
  const mimeType = input?.mime_type;
  const data = input?.data;
  if (typeof storagePath !== "string" || !CHAT_STORAGE_PATH.test(storagePath) ||
    storagePath.split("/").some((segment) => segment === "." || segment === "..")) {
    return null;
  }
  if (typeof fileName !== "string" || !fileName.trim() || fileName.length > 255 ||
    typeof mimeType !== "string" || mimeType.length > 200 ||
    !(data instanceof Uint8Array) || data.byteLength > CODE_SEND_ATTACHMENT_MAX_BYTES) {
    return null;
  }
  return { storage_path: storagePath, file_name: fileName.trim(), mime_type: mimeType.trim().toLowerCase(), data };
}

export function parseCodeSendInput(value: unknown): CodeSendInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const permissionMode = label(input.permissionMode, 50);
  const accountId = parseAccount(input.accountId);
  const text = input.text;
  const rawAttachments = input.attachments === undefined || input.attachments === null ? [] : input.attachments;
  if (!Array.isArray(rawAttachments) || rawAttachments.length > CODE_ATTACHMENTS_MAX) return null;
  const attachments = rawAttachments.map(parseSendAttachment);
  if (attachments.some((attachment) => attachment === null)) return null;
  // A message of files alone is a message: the CLI gets their list.
  if (!sessionId || model === undefined || effort === undefined || permissionMode === undefined || accountId === undefined ||
    typeof text !== "string" || (!text.trim() && attachments.length === 0) || text.length > CODE_MESSAGE_MAX_CHARS) {
    return null;
  }
  const context = parseCodePageContext(input.context);
  return {
    sessionId, text, model, effort, permissionMode,
    ...(context ? { context } : {}),
    ...(typeof input.fast === "boolean" ? { fast: input.fast } : {}),
    ...(input.accountId === undefined ? {} : { accountId }),
    ...(attachments.length ? { attachments: attachments as CodeSendAttachment[] } : {}),
  };
}

function parseAnswer(value: unknown): CodeAnswer | null {
  const answer = record(value);
  if (answer?.kind === "approval") {
    return answer.decision === "allow" || answer.decision === "deny"
      ? { kind: "approval", decision: answer.decision }
      : null;
  }
  if (answer?.kind === "question" && Array.isArray(answer.answers) && answer.answers.length <= 4) {
    const answers: Array<{ question: string; answer: string }> = [];
    for (const item of answer.answers) {
      const entry = record(item);
      if (typeof entry?.question !== "string" || typeof entry.answer !== "string" ||
        entry.question.length > 4_000 || entry.answer.length > 10_000) {
        return null;
      }
      answers.push({ question: entry.question, answer: entry.answer });
    }
    return { kind: "question", answers };
  }
  return null;
}

export function parseCodeRespondInput(value: unknown): CodeRespondInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const requestId = label(input.requestId, 200);
  const answer = parseAnswer(input.answer);
  return sessionId && requestId && answer ? { sessionId, requestId, answer } : null;
}

export function parseCodePermissionModeInput(value: unknown): CodePermissionModeInput | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const mode = label(input?.mode, 50);
  return sessionId && mode ? { sessionId, mode } : null;
}

export function parseCodeStopCommandInput(value: unknown): CodeStopCommandInput | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const toolId = label(input?.toolId, 200);
  return sessionId && toolId ? { sessionId, toolId } : null;
}

export function parseCodeTerminalInput(value: unknown): CodeTerminalInput | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const projectId = parseCodeUuid(input?.projectId);
  const sideChatOf = parseCodeUuid(input?.sideChatOf);
  const withoutFolder = input?.withoutFolder === true;
  if (!sessionId || (!projectId && !withoutFolder) || (!sideChatOf && (input?.sideChatOf ?? null) !== null)) return null;
  return { sessionId, projectId, withoutFolder, sideChatOf };
}

export function parseCodeSessionDeletion(value: unknown): CodeSessionDeletion | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const cli = parseCodeCli(input?.cli);
  const nativeSessionId = input?.nativeSessionId ?? null;
  if (!sessionId || !cli || (nativeSessionId !== null &&
    (typeof nativeSessionId !== "string" || !NATIVE_SESSION_ID.test(nativeSessionId)))) return null;
  return { sessionId, cli, nativeSessionId };
}

export function parseCodeAttachInput(value: unknown): { sessionId: string; afterSeq: number } | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const afterSeq = input?.afterSeq;
  return sessionId && typeof afterSeq === "number" && Number.isSafeInteger(afterSeq) && afterSeq >= -1
    ? { sessionId, afterSeq }
    : null;
}

const WORKTREE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-z0-9._-]{1,90}$/i;
/** How many worktrees one removal names at most. */
export const CODE_WORKTREE_REMOVE_MAX = 200;

/** A worktree id the page sent: a project id and a folder name, nothing that walks out of the folder. */
export function parseCodeWorktreeId(value: unknown): string | null {
  return typeof value === "string" && WORKTREE_ID.test(value) && !value.includes("/..") && !value.endsWith("/.")
    ? value
    : null;
}

export function parseCodeWorktreeRemoveInput(value: unknown): CodeWorktreeRemoveInput | null {
  const input = record(value);
  if (!Array.isArray(input?.ids) || input.ids.length > CODE_WORKTREE_REMOVE_MAX) return null;
  const ids = input.ids.map(parseCodeWorktreeId);
  if (ids.some((id) => id === null)) return null;
  return { ids: [...new Set(ids as string[])], force: input.force === true, unusedOnly: input.unusedOnly === true };
}

export function isCodeEventMessage(value: unknown): value is CodeEventMessage {
  const message = record(value);
  return !!message && typeof message.sessionId === "string" && Array.isArray(message.events);
}
