import { z } from "zod";

import { CODE_ACCOUNT_ID, hasCodeAccounts } from "./accounts";
import { CODE_AGENT_CLIS, type CodeAgentCli } from "./capabilities";
import type { CodeEvent } from "./events";
import { isTerminalPrState, type PullRequestState } from "../pull-request-contract";

/**
 * A code agent session as the API returns it (MIN-1132), and the inputs the
 * API accepts. Client-safe: the routes validate with these schemas and the
 * client is typed by them.
 *
 * Every member of the project reads an issue's session with all its
 * parameters, any other session is its owner's alone; only its owner writes it. Device paths never appear here.
 */

/**
 * Events one read returns at most; a client pages by `seq` past it. Never
 * above the row cap of the database API (`max_rows`, supabase/config.toml).
 */
export const CODE_EVENT_READ_LIMIT = 1_000;

export const CODE_SESSION_ORIGINS = ["issue", "pull_request", "free"] as const;
export type CodeSessionOrigin = (typeof CODE_SESSION_ORIGINS)[number];

export const CODE_SESSION_STATUSES = ["idle", "running", "waiting_input", "error"] as const;
export type CodeSessionStatus = (typeof CODE_SESSION_STATUSES)[number];

/**
 * What the current turn was asked to do (MIN-1216), as a board card says it:
 * plan the issue, review a plan or an implementation, or work (implement,
 * fix, or a prompt of the person's own). A session that never said reads as
 * work.
 */
export const CODE_TURN_KINDS = ["plan", "review", "work"] as const;
export type CodeTurnKind = (typeof CODE_TURN_KINDS)[number];

/**
 * Whether the agent fixes its pull request's CI by itself (MIN-1252).
 * `stopped`: its last fixes in a row left the CI red, so it asks for no
 * other one until its owner turns it on again.
 */
export type CodeAutoFix = "off" | "on" | "stopped";

/** Fixes asked for in a row, with the CI still red, before the agent stops trying. */
export const CODE_AUTO_FIX_MAX_ATTEMPTS = 3;

export const codeAutoFixSchema = z.object({ pullRequestId: z.uuid(), enabled: z.boolean() }).strict();

/** Puts a conversation on an issue of its project, or takes it off one (MIN-1355). */
export const codeSessionIssueSchema = z.object({ issueId: z.uuid(), linked: z.boolean() }).strict();
export type CodeSessionIssueInput = z.infer<typeof codeSessionIssueSchema>;

/**
 * Whether its owner may put it on an issue: it is on none, and belongs to a
 * project. A routine's run and a side chat are never on one by themselves.
 */
export function canLinkCodeSession(session: Pick<CodeSession, "projectId" | "issueId" | "routineId" | "sideChatOf">): boolean {
  return session.projectId !== null && session.issueId === null && session.routineId === null && session.sideChatOf === null;
}

export interface CodeSessionOwner {
  id: string;
  /** Display name, never the email. */
  name: string;
  /** Render source of the owner's avatar (`UserAvatar`). */
  avatarSeed: string | null;
}

/** One of a conversation's pull requests (MIN-1307). */
export interface CodeSessionPullRequest {
  id: string;
  /** As its forge writes it, `#12` or `!12`. */
  ref: string;
  /** Where it stands, as last synced from its forge. */
  state: PullRequestState;
  /** Its head branch. */
  branch: string | null;
  /** Whether the conversation's agent fixes its CI by itself. */
  autoFix: CodeAutoFix;
}

/** Whether the conversation's agent will fix the CI of this pull request: auto-fix is on, and it is still open. */
export function watchesPullRequest(session: Pick<CodeSession, "pullRequests">, pullRequestId: string): boolean {
  const held = session.pullRequests.find(({ id }) => id === pullRequestId);
  return held?.autoFix === "on" && !isTerminalPrState(held.state);
}

/** The conversation a side chat was opened beside (MIN-1279). */
export interface CodeSideChatOf {
  sessionId: string;
  /** Its CLI session, which the side chat starts from; only while the side chat has none, for who may resume it. */
  nativeSessionId: string | null;
  /** It was deleted, or can no longer be read: there is no conversation to lead back to. */
  deleted: boolean;
}

export interface CodeSession {
  id: string;
  /** Null for a conversation without a project (MIN-1308): its owner's alone, on a machine of theirs. */
  projectId: string | null;
  /** The agent works in a folder of its own on the machine, not in the project's (MIN-1308). */
  withoutFolder: boolean;
  issueId: string | null;
  /** Its issue's identifier, `MIN-42`. */
  issueRef: string | null;
  /** The pull request it leads with: the first of those still open. */
  pullRequestId: string | null;
  /** That pull request as the forge writes it, `#12` or `!12`. */
  pullRequestRef: string | null;
  /** Where that pull request stands, as last synced from its forge. */
  pullRequestState: PullRequestState | null;
  /**
   * Every pull request of its work, that one first, then those still open,
   * then the merged and closed ones (MIN-1307).
   */
  pullRequests: CodeSessionPullRequest[];
  origin: CodeSessionOrigin;
  cli: CodeAgentCli;
  cliVersion: string | null;
  /** The CLI's own session id, to resume it on the device that runs it. */
  nativeSessionId: string | null;
  /** Its main conversation, when it is a side chat (MIN-1279). */
  sideChatOf: CodeSideChatOf | null;
  /** The routine whose run it is (MIN-1362): only that routine's history shows it, and its agent never asks anything. */
  routineId: string | null;
  /** The desktop installation the session runs on. */
  deviceId: string;
  /**
   * The owner of the machine that runs it: its own owner, or the teammate who
   * shared a runner with its project (MIN-1215).
   */
  deviceUserId: string;
  title: string | null;
  branch: string | null;
  /** The current choices; each turn records the ones it really used. */
  model: string | null;
  effort: string | null;
  /** Runs in the CLI's fast mode, where the model offers it. */
  fastMode: boolean;
  permissionMode: string | null;
  /** The account of its CLI it runs with (MIN-1280): null for the CLI's own, and for anyone but its owner. */
  accountId: string | null;
  /** What its current turn was asked to do; null when it never said. */
  turnKind: CodeTurnKind | null;
  status: CodeSessionStatus;
  heartbeatAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** When the reader pinned it; null for a conversation that is not theirs. */
  pinnedAt: string | null;
  /** Its agent handed it back and the reader, its owner, has not opened it since (MIN-1300). */
  unread: boolean;
  owner: CodeSessionOwner;
}

/** One of the caller's conversations that works, waits or is unread, as every page signals it (MIN-1300). */
export interface CodeSessionActivity {
  id: string;
  /** The status to show: a session its computer stopped reporting is idle. */
  status: CodeSessionStatus;
  unread: boolean;
  /** When its agent handed it back, which tells one ending from the next. */
  unreadSince: string | null;
  /** The main conversation of a side chat, which no list shows by itself (MIN-1279). */
  sideChatOf: string | null;
}

export interface CodeSessionDetail {
  session: CodeSession;
  /** Persisted events after the requested `seq`, in order. */
  events: CodeEvent[];
}

/** One read of a session: `nextAfterSeq` is where the next read starts, null when nothing is left. */
export interface CodeSessionPage extends CodeSessionDetail {
  nextAfterSeq: number | null;
  /** For a runner only: whether the session may start another turn on it (MIN-1275). */
  mayRun?: boolean;
}

/**
 * A CLI's own session id. It becomes an argument of the command that resumes
 * it: it never starts with a dash, and holds nothing but an id's characters.
 */
export const CODE_NATIVE_SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/;

const label = (max: number) => z.string().trim().min(1).max(max);

/** Characters of a first message the titler reads; beyond, it says nothing more about its subject. */
export const CODE_TITLE_SOURCE_MAX_CHARS = 2_000;

export const createCodeSessionSchema = z.object({
  /** Null for a conversation without a project, which has no folder either. */
  projectId: z.uuid().nullable(),
  withoutFolder: z.boolean().optional(),
  issueId: z.uuid().nullish(),
  pullRequestId: z.uuid().nullish(),
  origin: z.enum(CODE_SESSION_ORIGINS),
  cli: z.enum(CODE_AGENT_CLIS),
  cliVersion: label(100).nullish(),
  deviceId: z.uuid(),
  title: label(200).nullish(),
  /**
   * The conversation's first message, for the title the server writes from it
   * (MIN-1197). Read once, never stored: the message itself is an event.
   */
  firstMessage: z.string().trim().min(1).max(CODE_TITLE_SOURCE_MAX_CHARS).nullish(),
  branch: label(500).nullish(),
  model: label(200).nullish(),
  effort: label(50).nullish(),
  fastMode: z.boolean().optional(),
  permissionMode: label(50).nullish(),
  /** One of the accounts added to the CLI on that machine; absent: the CLI's own. */
  accountId: z.string().regex(CODE_ACCOUNT_ID).nullish(),
  turnKind: z.enum(CODE_TURN_KINDS).nullish(),
  /**
   * Opens a side chat of this conversation (MIN-1279). It takes the project,
   * the issue, the pull request, the CLI, its account, the machine and the folder of
   * that one, whatever the other fields say.
   */
  sideChatOf: z.uuid().nullish(),
}).strict().superRefine((input, ctx) => {
  if (input.origin === "issue" && !input.issueId) {
    ctx.addIssue({ code: "custom", path: ["issueId"], message: "An issue session needs its issue" });
  }
  if (input.origin === "pull_request" && !input.pullRequestId) {
    ctx.addIssue({ code: "custom", path: ["pullRequestId"], message: "A pull request session needs its pull request" });
  }
  if (input.origin === "free" && (input.issueId || input.pullRequestId)) {
    ctx.addIssue({ code: "custom", path: ["origin"], message: "A free session has no issue or pull request" });
  }
  if (input.accountId && !hasCodeAccounts(input.cli)) {
    ctx.addIssue({ code: "custom", path: ["accountId"], message: "This CLI has one account" });
  }
  if (input.projectId === null && (input.origin !== "free" || input.withoutFolder !== true)) {
    ctx.addIssue({ code: "custom", path: ["projectId"], message: "A session without a project is free and has no folder" });
  }
});
export type CreateCodeSessionInput = z.infer<typeof createCodeSessionSchema>;

export const updateCodeSessionSchema = z.object({
  status: z.enum(CODE_SESSION_STATUSES).optional(),
  nativeSessionId: z.string().regex(CODE_NATIVE_SESSION_ID).nullish(),
  cliVersion: label(100).nullish(),
  title: label(200).nullish(),
  branch: label(500).nullish(),
  model: label(200).nullish(),
  effort: label(50).nullish(),
  fastMode: z.boolean().optional(),
  permissionMode: label(50).nullish(),
  /** Set by its owner between two turns, for a CLI that continues a conversation with another account. */
  accountId: z.string().regex(CODE_ACCOUNT_ID).nullable().optional(),
  /** Set by the device that sends a message, for the turn it starts. */
  turnKind: z.enum(CODE_TURN_KINDS).optional(),
  /** Stamp `heartbeatAt` now; the device sends it while a turn runs. */
  heartbeat: z.literal(true).optional(),
  /** Keep it at the top of its owner's lists; a runner never sets it. */
  pinned: z.boolean().optional(),
}).strict().refine((patch) => Object.keys(patch).length > 0, { message: "Nothing to update" });
export type UpdateCodeSessionInput = z.infer<typeof updateCodeSessionSchema>;

/** What only the machine that runs a session records: where its CLI stands and works. */
export const CODE_RECORDED_FIELDS = ["status", "nativeSessionId", "cliVersion", "branch", "heartbeat"] as const satisfies
  readonly (keyof UpdateCodeSessionInput)[];

/**
 * Which sessions a list returns: an issue's (with its pull requests'), those
 * that worked on a pull request (MIN-1318), the caller's own outside issues,
 * or the caller's own that a computer left running or waiting; or the caller's
 * side chats of a conversation, which the first three leave out (MIN-1279).
 */
export const listCodeSessionsSchema = z.union([
  z.object({ issueId: z.uuid() }).strict(),
  z.object({ pullRequestId: z.uuid() }).strict(),
  z.object({ mine: z.literal(true) }).strict(),
  z.object({ workingOn: z.uuid() }).strict(),
  z.object({ sideChatsOf: z.uuid() }).strict(),
]);
export type ListCodeSessionsQuery = z.infer<typeof listCodeSessionsSchema>;
