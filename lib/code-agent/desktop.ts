/**
 * What the page and the desktop shell exchange about the code agent
 * (MIN-1132): the shapes of the `minddy:code:*` channels and their parsers.
 *
 * The preload bundles this module through the IPC contract, and the shell's
 * bundle has a size ceiling: no zod here, and only type imports from the
 * event format. Every value from the page is bounded; none names a path.
 */

import { CODE_AGENT_CLIS, type CodeAgentCapabilities, type CodeAgentCli } from "./capabilities";
import type { CodeEvent } from "./events";

export type { CodeAgentCapabilities, CodeAgentCli };

/** What the shell found of one CLI on this computer. */
export interface CodeCliStatus {
  cli: CodeAgentCli;
  installed: boolean;
  version: string | null;
  /** `null` when the CLI's own check could not say. */
  signedIn: boolean | null;
}

/** The repository folder linked to a project on this computer: its name only, never its path. */
export interface CodeRepoState {
  folderName: string;
}

export type CodeRepoChoice =
  | { status: "chosen"; folderName: string }
  | { status: "cancelled" }
  /** The folder is not inside a git repository. */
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
 * The worktree a session asks for. An issue's conversations, and those of
 * the pull requests linked to it, share the issue's worktree; a pull request
 * without an issue gets its head branch's; a free conversation its own.
 * `branch` is the one to create or check out the first time; the shell
 * remembers each session's worktree and reopens it after that.
 */
export interface CodeWorkspaceRequest {
  kind: CodeWorkspaceKind;
  issueId: string | null;
  branch: string | null;
  /** `branch` is a pull request's head: it already exists, and is never made from the default branch. */
  pullRequestHead?: boolean;
  /** The pull request's head lives in a fork: the repository's remote does not have it. */
  fromFork?: boolean;
}

export interface CodeStartInput {
  sessionId: string;
  projectId: string;
  cli: CodeAgentCli;
  model: string | null;
  effort: string | null;
  /** The CLI's own session to continue, from the saved conversation. */
  resumeId: string | null;
  /** The `seq` the next event takes: one past the last persisted event. */
  nextSeq: number;
  workspace: CodeWorkspaceRequest | null;
}

export type CodeStartFailure =
  | "no_repo" | "cli_missing" | "unsupported" | "invalid_model" | "failed"
  /** git could not prepare the worktree; `message` holds its own words. */
  | "worktree_failed"
  /** A pull request from a fork: its branch is not on the repository's remote. */
  | "fork";

export type CodeStartResult =
  | { ok: true; capabilities: CodeAgentCapabilities }
  | { ok: false; reason: CodeStartFailure; message?: string };

export interface CodeSendInput {
  sessionId: string;
  text: string;
  model: string | null;
  effort: string | null;
}

export type CodeAnswer =
  | { kind: "question"; answers: Array<{ question: string; answer: string }> }
  | { kind: "approval"; decision: "allow" | "deny" };

export interface CodeRespondInput {
  sessionId: string;
  requestId: string;
  answer: CodeAnswer;
}

export interface CodeAttachResult {
  /** The CLI still runs for this session in this app. */
  running: boolean;
  /** Events this app holds after the requested `seq`. */
  events: CodeEvent[];
}

/** The worktree a session works in on this computer: its folder's name, never its path. */
export interface CodeWorktreeState {
  folderName: string;
  /** The branch checked out now, which the CLI may have changed. */
  branch: string | null;
  /** False for the repository's own folder, which a session may reuse but minddy never removes. */
  removable: boolean;
}

export type CodeWorktreeRemoval =
  | { status: "removed" }
  /** Not removed: it holds uncommitted changes. Removing it anyway takes `force`. */
  | { status: "dirty"; changes: number }
  /** Not removed: a conversation is working in it. */
  | { status: "busy" }
  | { status: "missing" }
  | { status: "failed"; message?: string };

/** One message of the `minddy:code:event` channel. */
export interface CodeEventMessage {
  sessionId: string;
  events: CodeEvent[];
  /** The CLI's process ended, for whatever reason. */
  ended?: boolean;
}

/** Characters of a message the page may send to a CLI. */
export const CODE_MESSAGE_MAX_CHARS = 200_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function record(value: unknown): Record<string, unknown> | null {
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
    ...(input.pullRequestHead === true ? { pullRequestHead: true } : {}),
    ...(input.fromFork === true ? { fromFork: true } : {}),
  };
}

export function parseCodeStartInput(value: unknown): CodeStartInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const projectId = parseCodeUuid(input.projectId);
  const cli = parseCodeCli(input.cli);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const resumeId = label(input.resumeId, 200);
  const nextSeq = input.nextSeq;
  const workspace = parseWorkspace(input.workspace);
  if (!sessionId || !projectId || !cli || model === undefined || effort === undefined ||
    resumeId === undefined || workspace === undefined ||
    typeof nextSeq !== "number" || !Number.isSafeInteger(nextSeq) || nextSeq < 0) {
    return null;
  }
  return { sessionId, projectId, cli, model, effort, resumeId, nextSeq, workspace };
}

export function parseCodeSendInput(value: unknown): CodeSendInput | null {
  const input = record(value);
  if (!input) return null;
  const sessionId = parseCodeUuid(input.sessionId);
  const model = label(input.model, 200);
  const effort = label(input.effort, 50);
  const text = input.text;
  if (!sessionId || model === undefined || effort === undefined || typeof text !== "string" ||
    !text.trim() || text.length > CODE_MESSAGE_MAX_CHARS) {
    return null;
  }
  return { sessionId, text, model, effort };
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

export function parseCodeAttachInput(value: unknown): { sessionId: string; afterSeq: number } | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  const afterSeq = input?.afterSeq;
  return sessionId && typeof afterSeq === "number" && Number.isSafeInteger(afterSeq) && afterSeq >= -1
    ? { sessionId, afterSeq }
    : null;
}

export function parseCodeWorktreeRemoval(value: unknown): { sessionId: string; force: boolean } | null {
  const input = record(value);
  const sessionId = parseCodeUuid(input?.sessionId);
  return sessionId ? { sessionId, force: input?.force === true } : null;
}

export function isCodeEventMessage(value: unknown): value is CodeEventMessage {
  const message = record(value);
  return !!message && typeof message.sessionId === "string" && Array.isArray(message.events);
}
