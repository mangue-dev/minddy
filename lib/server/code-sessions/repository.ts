import "server-only";

import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { isShortCode, isUuid, shortCodeRange } from "@/lib/app-urls";
import { hasCodeAccounts } from "@/lib/code-agent/accounts";
import { isCodeAgentCli } from "@/lib/code-agent/capabilities";
import { codeEventSchema, type CodeEvent, type CodeEventType } from "@/lib/code-agent/events";
import {
  CODE_AGENT_FRESH_MS, shownCodeStatus, type CodeWorkingStatus, type RunningCodeAgent,
} from "@/lib/code-agent/running-agents";
import {
  CODE_AUTO_FIX_MAX_ATTEMPTS, CODE_EVENT_READ_LIMIT,
  type CodeAutoFix, type CodeSession, type CodeSessionActivity, type CodeSessionOrigin, type CodeSessionStatus, type CodeTurnKind, type CodeSideChatOf, type CreateCodeSessionInput,
  type CodeSessionIssueInput, type CodeSessionPullRequest, type ListCodeSessionsQuery, type UpdateCodeSessionInput,
} from "@/lib/code-agent/sessions";
import { namesPullRequest, openedPullRequests } from "@/lib/code-agent/opened-pull-request";
import { CODE_WORKED_BRANCHES_MAX } from "@/lib/code-agent/worked-branches";
import type { CodeWorktreeWork, CodeWorktreeWorkQuery } from "@/lib/code-agent/worktree-cleanup";
import { displayName } from "@/lib/display-name";
import { isClosedStatus, issueIdentifier, type IssueStatus } from "@/lib/issue-constants";
import {
  findPullRequestByHeadBranch, findPullRequestsWithProjects, isLivePullRequest, livePullRequestIds, projectsForRepo,
  pullRequestHeadsSince, readPullRequestReferences, type PullRequestHead, type RepoRef,
} from "@/lib/server/agent/pull-requests";
import { parseRepositoryReference } from "@/lib/repository-reference";
import { afterOrNow } from "@/lib/server/after-safe";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { getProjectLinks } from "@/lib/server/git/repo-links";
import { issueStore } from "@/lib/server/issue-store";
import { accessibleProjectIds, getProjectAccess } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";
import { withoutSecretDetails } from "./secret-redaction";
import { codeMachineOwnerFor, mayGuestRunAgent } from "./sharing";
import {
  codeGitWork, codeSessionRemotes, codeSessionScope, codeWorkedBranches, decodeCodeEventPayload, decodeCodeSessionRow, encodeCodeEventPayload, encodeCodeSessionFields,
  shouldSealCodeSessionContent,
} from "./code-session-content";

/**
 * Storage of code agent sessions (MIN-1132), on the service client: the
 * checks live here and in the routes. A session on an issue is
 * read by every member of its project, any other by its owner alone
 * (`ownOrSharedCodeSessions`); only its owner, still able to write in the
 * project, changes it. One without a project (MIN-1308) is its owner's alone.
 */

const SESSION_COLUMNS =
  "id, user_id, project_id, issue_id, pull_request_id, origin, cli, cli_version, native_session_id, " +
  "device_id, device_user_id, title, branch, model, effort, fast_mode, permission_mode, cli_account_id, turn_kind, status, heartbeat_at, created_at, " +
  "updated_at, archived_at, pinned_at, unread_since, without_folder, side_chat_of, routine_id, unlinked_issue_ids";

/** Sessions one list returns at most, newest first. The caller's own list is whole (`ownCodeSessionRows`). */
export const CODE_SESSION_LIST_LIMIT = 100;

export interface CodeSessionRow {
  id: string;
  user_id: string;
  /** Null for a conversation without a project (MIN-1308): personal, on a machine of its owner's. */
  project_id: string | null;
  issue_id: string | null;
  pull_request_id: string | null;
  origin: CodeSessionOrigin;
  cli: string;
  cli_version: string | null;
  native_session_id: string | null;
  device_id: string;
  /** The machine's owner (MIN-1215); the session's own owner unless a runner was shared with its project. */
  device_user_id: string;
  title: string | null;
  branch: string | null;
  model: string | null;
  effort: string | null;
  fast_mode: boolean;
  permission_mode: string | null;
  /** The account of its CLI it runs with, on its owner's machine (MIN-1280); null: the CLI's own. */
  cli_account_id: string | null;
  turn_kind: CodeTurnKind | null;
  status: CodeSessionStatus;
  heartbeat_at: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  /** When its owner pinned it; theirs alone, no other member is told. */
  pinned_at: string | null;
  /** When its agent last handed it back and its owner has not opened it since; theirs alone too. */
  unread_since: string | null;
  /** It works in a folder of its own on the machine rather than in its project's (MIN-1308). */
  without_folder: boolean;
  /** The main conversation of a side chat (MIN-1279). */
  side_chat_of: string | null;
  /** The routine whose run it is (MIN-1362): its owner's alone, and in that routine's history only. */
  routine_id: string | null;
  /** The issues its owner took it off (MIN-1355): its pull request no longer brings it to them. */
  unlinked_issue_ids: string[];
}

export type CodeSessionAccess =
  | { ok: true; row: CodeSessionRow }
  | { ok: false; status: 404 | 403 };

function service(): SupabaseClient {
  return getServiceClient();
}

const WORKING_STATUSES: readonly CodeWorkingStatus[] = ["running", "waiting_input"];

async function ownersOf(rows: readonly Pick<CodeSessionRow, "user_id">[]) {
  const ids = [...new Set(rows.map((row) => row.user_id))];
  const client = service();
  const [users, avatars] = await Promise.all([fetchAuthUsersById(client, ids), fetchAvatarSeeds(client, ids)]);
  return new Map(ids.map((id) => [id, {
    id,
    name: displayName(toNamed(users.get(id)), "User"),
    avatarSeed: avatars.get(id) ?? null,
  }]));
}

/** Issues by id as the app names them, `MIN-42`. Only clear columns are read. */
async function readIssueReferences(ids: readonly string[], actorId: string): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const client = service();
  const { data, error } = await issueStore(client, actorId).select("id, project_id, number").in("id", unique);
  if (error) throw new Error("Unable to read issue references");
  const issues = (data ?? []) as Array<{ id: string; project_id: string; number: number }>;
  if (issues.length === 0) return new Map();
  const { data: projects, error: projectError } = await client.from("projects").select("id, key")
    .in("id", [...new Set(issues.map((issue) => issue.project_id))]);
  if (projectError) throw new Error("Unable to read issue references");
  const keys = new Map((projects ?? []).map((project) => [project.id as string, project.key as string]));
  return new Map(issues.flatMap((issue) => {
    const key = keys.get(issue.project_id);
    return key ? [[issue.id, issueIdentifier(key, issue.number)] as const] : [];
  }));
}

interface PullRequestLink {
  session_id: string;
  pull_request_id: string;
  auto_fix: boolean;
  auto_fix_attempts: number;
}

/**
 * The pull requests found from each session's branches (MIN-1307), latest
 * first, with their auto-fix; `pull_request_id` may not be among them.
 */
async function pullRequestLinks(sessionIds: readonly string[]): Promise<Map<string, PullRequestLink[]>> {
  const linked = new Map<string, PullRequestLink[]>();
  if (sessionIds.length === 0) return linked;
  const { data, error } = await service().from("code_session_pull_requests")
    .select("session_id, pull_request_id, auto_fix, auto_fix_attempts").in("session_id", [...new Set(sessionIds)])
    .order("created_at", { ascending: false });
  if (error) throw new Error("Unable to read the sessions' pull requests");
  for (const link of (data ?? []) as PullRequestLink[]) {
    const held = linked.get(link.session_id);
    if (held) held.push(link);
    else linked.set(link.session_id, [link]);
  }
  return linked;
}

/** The same, their ids alone. */
async function linkedPullRequestIds(sessionIds: readonly string[]): Promise<Map<string, string[]>> {
  return new Map([...await pullRequestLinks(sessionIds)]
    .map(([sessionId, links]) => [sessionId, links.map((link) => link.pull_request_id)]));
}

function autoFixOf(link: PullRequestLink | undefined): CodeAutoFix {
  if (!link?.auto_fix) return "off";
  return link.auto_fix_attempts > CODE_AUTO_FIX_MAX_ATTEMPTS ? "stopped" : "on";
}

/** A session's pull requests as its header shows them: the one it leads with, the live ones, then the others. */
function pullRequestsOf(row: CodeSessionRow, links: readonly PullRequestLink[],
  references: Awaited<ReturnType<typeof readPullRequestReferences>>): CodeSessionPullRequest[] {
  const ids = new Set([...(row.pull_request_id ? [row.pull_request_id] : []), ...links.map((link) => link.pull_request_id)]);
  const all = [...ids].flatMap((id) => {
    const found = references.get(id);
    const autoFix = autoFixOf(links.find((link) => link.pull_request_id === id));
    return found ? [{ id, ref: found.reference, state: found.state, branch: found.branch, autoFix }] : [];
  });
  const rank = (item: CodeSessionPullRequest) => (item.id === row.pull_request_id ? 0 : isLivePullRequest(item) ? 1 : 2);
  return all.sort((a, b) => rank(a) - rank(b));
}

type MainConversationRow = Pick<CodeSessionRow, "id" | "project_id" | "user_id" | "native_session_id" | "archived_at">;

/** The main conversations of these side chats, by id, archived ones included. */
async function mainConversationsOf(rows: readonly CodeSessionRow[]): Promise<Map<string, MainConversationRow>> {
  const ids = [...new Set(rows.flatMap((row) => row.side_chat_of ?? []))];
  if (ids.length === 0) return new Map();
  const { data, error } = await service().from("code_sessions")
    .select("id, project_id, user_id, native_session_id, archived_at").in("id", ids);
  if (error) throw new Error("Unable to read the main conversations");
  return new Map(((data ?? []) as unknown as MainConversationRow[]).map((row) => [row.id, row]));
}

/** What a side chat says of its main conversation. */
async function sideChatOfView(row: CodeSessionRow, mains: ReadonlyMap<string, MainConversationRow>, actorId: string,
  resumes: boolean): Promise<CodeSideChatOf | null> {
  if (!row.side_chat_of) return null;
  const stored = mains.get(row.side_chat_of);
  if (!stored || stored.user_id !== row.user_id || stored.project_id !== row.project_id) {
    return { sessionId: row.side_chat_of, nativeSessionId: null, deleted: true };
  }
  const main = await decodeCodeSessionRow(stored, actorId);
  return {
    sessionId: main.id,
    nativeSessionId: resumes && !row.native_session_id ? main.native_session_id : null,
    deleted: main.archived_at !== null,
  };
}

async function toViews(rows: readonly CodeSessionRow[], actorId: string): Promise<CodeSession[]> {
  const links = await pullRequestLinks(rows.map((row) => row.id));
  const [owners, pullRequests, issueRefs, mains] = await Promise.all([
    ownersOf(rows),
    readPullRequestReferences([...rows.flatMap((row) => row.pull_request_id ?? []),
      ...[...links.values()].flat().map((link) => link.pull_request_id)], service()),
    readIssueReferences(rows.flatMap((row) => row.issue_id ?? []), actorId),
    mainConversationsOf(rows),
  ]);
  // One of an agent a later release added is left out after a rollback, rather than fail the whole list.
  const known = rows.filter((row) => isCodeAgentCli(row.cli));
  return Promise.all(known.map(async (stored) => {
    const row = await decodeCodeSessionRow(stored, actorId);
    if (!isCodeAgentCli(row.cli)) throw new Error("Unknown code agent CLI");
    // Only what resumes the CLI needs its session's id and its account: its owner, and the machine that runs it.
    const resumes = row.user_id === actorId || (row.device_user_id ?? row.user_id) === actorId;
    return {
      id: row.id,
      projectId: row.project_id,
      // A row read before the column existed works in its project's folder.
      withoutFolder: row.without_folder === true,
      issueId: row.issue_id,
      issueRef: row.issue_id ? issueRefs.get(row.issue_id) ?? null : null,
      pullRequestId: row.pull_request_id,
      pullRequestRef: row.pull_request_id ? pullRequests.get(row.pull_request_id)?.reference ?? null : null,
      pullRequestState: row.pull_request_id ? pullRequests.get(row.pull_request_id)?.state ?? null : null,
      pullRequests: pullRequestsOf(row, links.get(row.id) ?? [], pullRequests),
      origin: row.origin,
      cli: row.cli,
      cliVersion: row.cli_version,
      nativeSessionId: resumes ? row.native_session_id : null,
      sideChatOf: await sideChatOfView(row, mains, actorId, resumes),
      // A row read before the column existed is no routine's.
      routineId: row.routine_id ?? null,
      deviceId: row.device_id,
      // A row read before the column existed ran on its owner's machine.
      deviceUserId: row.device_user_id ?? row.user_id,
      title: row.title,
      branch: row.branch,
      model: row.model,
      effort: row.effort,
      // A row read before the column existed has none: off.
      fastMode: row.fast_mode === true,
      permissionMode: row.permission_mode,
      // A row read before the column existed runs with the CLI's own.
      accountId: resumes ? row.cli_account_id ?? null : null,
      // A row read before the column existed has none.
      turnKind: row.turn_kind ?? null,
      status: row.status,
      heartbeatAt: row.heartbeat_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      pinnedAt: row.user_id === actorId ? row.pinned_at ?? null : null,
      unread: row.user_id === actorId && !!row.unread_since,
      owner: owners.get(row.user_id)!,
    };
  }));
}

export async function codeSessionView(row: CodeSessionRow, actorId: string): Promise<CodeSession> {
  return (await toViews([row], actorId))[0];
}

/**
 * The session a URL or route names, by id or short code, as `actorId` may use
 * it. Reading needs access to its project, and a session of their own or a
 * shared one; writing needs to be its owner and still able to write in the
 * project. `machine` is what the machine that runs
 * it needs to record it (MIN-1215): its owner's runner records a teammate's
 * session on a shared runner, while that owner can still read the project.
 * A session without a project (MIN-1308) exists for its owner alone.
 * An archived session reads as missing, and so does another member's personal one.
 */
export async function authorizeCodeSession(actorId: string, ref: string,
  need: "read" | "write" | "machine"): Promise<CodeSessionAccess> {
  let query = service().from("code_sessions").select(SESSION_COLUMNS).is("archived_at", null);
  if (isUuid(ref)) {
    query = query.eq("id", ref.toLowerCase());
  } else if (isShortCode(ref)) {
    const range = shortCodeRange(ref)!;
    query = query.gte("id", range.from).lte("id", range.to);
  } else {
    return { ok: false, status: 404 };
  }
  const { data, error } = await query.limit(2);
  if (error) throw new Error("Unable to read the code session");
  if (!data || data.length !== 1) return { ok: false, status: 404 };
  const row = data[0] as unknown as CodeSessionRow;

  // It runs on its owner's machine too, so its owner alone needs it, whatever for.
  if (!row.project_id) return row.user_id === actorId ? { ok: true, row } : { ok: false, status: 404 };
  const access = await getProjectAccess(actorId, row.project_id);
  if (!access) return { ok: false, status: 404 };
  const runsHere = need === "machine" && (row.device_user_id ?? row.user_id) === actorId;
  if (!runsHere && (await ownOrSharedCodeSessions(actorId, [row])).length === 0) return { ok: false, status: 404 };
  if (need === "write" && (row.user_id !== actorId || !access.canWrite)) return { ok: false, status: 403 };
  if (need === "machine") {
    if (!runsHere) return { ok: false, status: 403 };
    // On the caller's own machine, as before: the owner still able to write.
    if (row.user_id === actorId && !access.canWrite) return { ok: false, status: 403 };
  }
  return { ok: true, row };
}

export type CreateCodeSessionResult =
  | { ok: true; row: CodeSessionRow }
  | { ok: false; status: 403 | 404 | 409; reason: "project" | "read_only" | "issue" | "pull_request" | "main_conversation" | "account" };

/**
 * What a side chat is created with (MIN-1279): the project, the place and the
 * work of its main conversation, which the caller must be able to write in.
 * That one needs a CLI session to start from, and is not a side chat itself.
 */
async function sideChatInput(actorId: string, input: CreateCodeSessionInput, mainId: string):
  Promise<{ ok: true; input: CreateCodeSessionInput; unlinkedIssueIds: string[] } | Extract<CreateCodeSessionResult, { ok: false }>> {
  const access = await authorizeCodeSession(actorId, mainId, "write");
  if (!access.ok) return { ok: false, status: access.status, reason: "main_conversation" };
  const { row } = access;
  if (row.side_chat_of || !row.native_session_id || !isCodeAgentCli(row.cli)) {
    return { ok: false, status: 409, reason: "main_conversation" };
  }
  return { ok: true, unlinkedIssueIds: row.unlinked_issue_ids ?? [], input: {
    ...input, sideChatOf: row.id, projectId: row.project_id, withoutFolder: row.without_folder === true, issueId: row.issue_id,
    pullRequestId: row.pull_request_id, origin: row.origin, cli: row.cli, cliVersion: row.cli_version, deviceId: row.device_id,
    accountId: row.cli_account_id ?? null,
    branch: (await decodeCodeSessionRow(row, actorId)).branch,
  } };
}

/**
 * Creates a session for `actorId`, who must be able to write in the project.
 * Its issue must belong to the project, and its pull request to a repository
 * the project links. Without a project it names neither (the schema refuses
 * them), and runs on a machine of the caller's own. `routineId` makes it a run
 * of that routine: only the server says so.
 */
export async function createCodeSession(actorId: string,
  asked: CreateCodeSessionInput, routineId: string | null = null): Promise<CreateCodeSessionResult> {
  const resolved = asked.sideChatOf ? await sideChatInput(actorId, asked, asked.sideChatOf)
    : { ok: true as const, input: asked, unlinkedIssueIds: [] };
  if (!resolved.ok) return resolved;
  const { input, unlinkedIssueIds } = resolved;
  const { projectId } = input;
  if (projectId) {
    const access = await getProjectAccess(actorId, projectId);
    if (!access) return { ok: false, status: 404, reason: "project" };
    if (!access.canWrite) return { ok: false, status: 403, reason: "read_only" };
  }

  const client = service();
  const deviceUserId = projectId ? await codeMachineOwnerFor(actorId, projectId, input.deviceId) : actorId;
  if (deviceUserId !== actorId
    && !(await mayGuestRunAgent(deviceUserId, input.deviceId, { cli: input.cli, accountId: input.accountId ?? null }, actorId))) {
    return { ok: false, status: 403, reason: "account" };
  }
  if (input.issueId) {
    // Only routing columns are read: no issue content is decoded here.
    const { data: issue } = await issueStore(client, actorId).select("id, project_id")
      .eq("id", input.issueId).is("deleted_at", null).maybeSingle();
    if ((issue as { project_id?: string } | null)?.project_id !== projectId) {
      return { ok: false, status: 404, reason: "issue" };
    }
  }
  if (input.pullRequestId) {
    const [found] = await findPullRequestsWithProjects([input.pullRequestId], client);
    if (!projectId || !found?.projectIds.includes(projectId)) return { ok: false, status: 404, reason: "pull_request" };
  }

  const id = randomUUID();
  const content = await encodeCodeSessionFields(id, codeSessionScope({ project_id: projectId, user_id: actorId }), {
    title: input.title ?? null,
    branch: input.branch ?? null,
  });
  const { data, error } = await client.from("code_sessions").insert({
    id,
    user_id: actorId,
    project_id: projectId,
    without_folder: input.withoutFolder ?? false,
    side_chat_of: input.sideChatOf ?? null,
    ...(routineId ? { routine_id: routineId } : {}),
    ...(unlinkedIssueIds.length > 0 ? { unlinked_issue_ids: unlinkedIssueIds } : {}),
    issue_id: input.issueId ?? null,
    pull_request_id: input.pullRequestId ?? null,
    origin: input.origin,
    cli: input.cli,
    cli_version: input.cliVersion ?? null,
    device_id: input.deviceId,
    device_user_id: deviceUserId,
    title: content.title,
    branch: content.branch,
    model: input.model ?? null,
    effort: input.effort ?? null,
    fast_mode: input.fastMode ?? false,
    permission_mode: input.permissionMode ?? null,
    cli_account_id: input.accountId ?? null,
    turn_kind: input.turnKind ?? null,
  }).select(SESSION_COLUMNS).single();
  if (error || !data) throw new Error("Unable to create the code session");
  return { ok: true, row: data as unknown as CodeSessionRow };
}

/** The sessions of one project that count as shared with the caller, or theirs alone; only the server asks. */
export interface ProjectCodeSessionsQuery {
  projectId: string;
  /** Only the sessions the caller started. */
  mine?: boolean;
  /** Leaves out the caller's own personal sessions too. */
  sharedOnly?: boolean;
  limit: number;
}

type CodeSessionSharing = Pick<CodeSessionRow, "user_id" | "project_id" | "issue_id" | "pull_request_id">
  & Partial<Pick<CodeSessionRow, "routine_id" | "unlinked_issue_ids">>;

/**
 * Among sessions of projects `actorId` can open, keeps their own and the
 * shared ones: those an issue's Code tab lists, on the issue itself or on a
 * pull request linked to an issue of the session's own project. Several
 * projects may link one repository: an issue of another one shares nothing,
 * nor does an issue the owner took the session off (MIN-1355).
 * Any other session of another member is personal. The `code_sessions_select` policy holds the same rule.
 * With `sharedOnly`, their own personal sessions go too. A routine's run
 * (MIN-1362) is never shared, whatever its agent opens.
 */
export async function ownOrSharedCodeSessions<T extends CodeSessionSharing>(actorId: string, rows: readonly T[],
  sharedOnly = false): Promise<T[]> {
  const own = (row: T) => !sharedOnly && row.user_id === actorId;
  rows = rows.filter((row) => own(row) || !row.routine_id);
  const pullRequestIds = [...new Set(rows.flatMap((row) =>
    !own(row) && !row.issue_id && row.pull_request_id ? [row.pull_request_id] : []))];
  // By pull request, the issues that share its sessions, each with its project.
  const linked = new Map<string, Array<{ issueId: string; projectId: string }>>();
  if (pullRequestIds.length > 0) {
    const client = service();
    const { data: links, error } = await client.from("pull_request_issues")
      .select("pull_request_id, issue_id").in("pull_request_id", pullRequestIds);
    if (error) throw new Error("Unable to read the pull requests' issues");
    const issueIds = [...new Set((links ?? []).map((link) => link.issue_id as string))];
    const { data: issues, error: issueError } = issueIds.length === 0 ? { data: [], error: null }
      : await issueStore(client, actorId).select("id, project_id").in("id", issueIds).is("deleted_at", null);
    if (issueError) throw new Error("Unable to read the pull requests' issues");
    const held = (issues ?? []) as unknown as Array<{ id: string; project_id: string }>;
    const readable = await accessibleProjectIds(actorId, [...new Set(held.map((issue) => issue.project_id))]);
    const open = new Map(held.filter((issue) => readable.has(issue.project_id)).map((issue) => [issue.id, issue.project_id]));
    for (const link of links ?? []) {
      const projectId = open.get(link.issue_id as string);
      if (!projectId) continue;
      const pullRequestId = link.pull_request_id as string;
      linked.set(pullRequestId, [...linked.get(pullRequestId) ?? [], { issueId: link.issue_id as string, projectId }]);
    }
  }
  return rows.filter((row) => own(row) || row.issue_id !== null
    || (row.pull_request_id !== null && (linked.get(row.pull_request_id) ?? []).some((issue) =>
      issue.projectId === row.project_id && !row.unlinked_issue_ids?.includes(issue.issueId))));
}

/** The projects these sessions belong to; one without a project names none. */
const projectsOf = (rows: readonly Pick<CodeSessionRow, "project_id">[]) =>
  [...new Set(rows.flatMap((row) => row.project_id ?? []))];

const PROJECT_SESSION_PAGE = 100;

/** Reads page after page until `limit` sessions remain once the personal ones are left out. */
async function projectCodeSessionRows(actorId: string, scope: ProjectCodeSessionsQuery): Promise<CodeSessionRow[]> {
  const kept = new Map<string, CodeSessionRow>();
  for (let from = 0; ; from += PROJECT_SESSION_PAGE) {
    const query = service().from("code_sessions").select(SESSION_COLUMNS).is("archived_at", null)
      .is("side_chat_of", null).is("routine_id", null).eq("project_id", scope.projectId);
    const { data, error } = await (scope.mine ? query.eq("user_id", actorId)
      : query.or(`user_id.eq.${actorId},issue_id.not.is.null,pull_request_id.not.is.null`))
      .order("updated_at", { ascending: false }).order("id", { ascending: true })
      .range(from, from + PROJECT_SESSION_PAGE - 1);
    if (error) throw new Error("Unable to list code sessions");
    const page = (data ?? []) as unknown as CodeSessionRow[];
    for (const row of await ownOrSharedCodeSessions(actorId, page, scope.sharedOnly)) kept.set(row.id, row);
    if (kept.size >= scope.limit || page.length < PROJECT_SESSION_PAGE) return [...kept.values()].slice(0, scope.limit);
  }
}

/** Under the rows one PostgREST read returns at most (1000): a full page says there may be more. */
const OWN_SESSION_PAGE = 500;
/** Sessions whose links are looked up at once: their ids travel in the request's URL. */
const VIEW_BATCH = 100;

/**
 * Every conversation of the caller's, except side chats and routine runs
 * (MIN-1403): the page counts, filters and groups them itself, since their
 * titles are sealed. Read by id, an order that a conversation active meanwhile
 * keeps, so none is missed between two pages.
 */
async function ownCodeSessionRows(actorId: string): Promise<CodeSessionRow[]> {
  const rows: CodeSessionRow[] = [];
  for (;;) {
    let query = service().from("code_sessions").select(SESSION_COLUMNS).is("archived_at", null)
      .is("side_chat_of", null).is("routine_id", null).eq("user_id", actorId);
    const last = rows.at(-1);
    if (last) query = query.gt("id", last.id);
    const { data, error } = await query.order("id", { ascending: true }).limit(OWN_SESSION_PAGE);
    if (error) throw new Error("Unable to list code sessions");
    const page = (data ?? []) as unknown as CodeSessionRow[];
    rows.push(...page);
    if (page.length < OWN_SESSION_PAGE) return rows;
  }
}

const latestFirst = (rows: CodeSessionRow[]) =>
  rows.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));

/**
 * Sessions of an issue, with those of the pull requests linked to it, except
 * the ones their owner took off it (MIN-1355); those that hold a pull
 * request, whether or not they lead with it (MIN-1318); all
 * the caller's own sessions across projects (the assistant's history); their
 * side chats of one conversation, which the others leave out; or the sessions
 * stored as working on one of the caller's computers, teammates'
 * ones on a shared runner included (MIN-1215). Only sessions whose project
 * the caller can still read are returned, and their own without a project.
 */
export async function listCodeSessions(actorId: string,
  scope: ListCodeSessionsQuery | ProjectCodeSessionsQuery): Promise<CodeSession[]> {
  if ("projectId" in scope) {
    if (!(await accessibleProjectIds(actorId, [scope.projectId])).has(scope.projectId)) return [];
    return toViews(await projectCodeSessionRows(actorId, scope), actorId);
  }
  if ("mine" in scope) {
    const own = latestFirst(await ownCodeSessionRows(actorId));
    const readable = await accessibleProjectIds(actorId, projectsOf(own));
    const shown = own.filter((row) => !row.project_id || readable.has(row.project_id));
    const batches = Array.from({ length: Math.ceil(shown.length / VIEW_BATCH) },
      (_, index) => shown.slice(index * VIEW_BATCH, (index + 1) * VIEW_BATCH));
    return (await Promise.all(batches.map((batch) => toViews(batch, actorId)))).flat();
  }
  const client = service();
  let query = client.from("code_sessions").select(SESSION_COLUMNS).is("archived_at", null);
  // A side chat shows in the panel of its main conversation alone (MIN-1279), a routine's run in its history (MIN-1362).
  if ("issueId" in scope || "pullRequestId" in scope) query = query.is("side_chat_of", null).is("routine_id", null);
  if ("issueId" in scope) {
    const { data: links, error: linkError } = await client.from("pull_request_issues")
      .select("pull_request_id").eq("issue_id", scope.issueId);
    if (linkError) throw new Error("Unable to read the issue's pull requests");
    const pullRequestIds = (links ?? []).map((link) => link.pull_request_id as string);
    query = pullRequestIds.length
      ? query.or(`issue_id.eq.${scope.issueId},pull_request_id.in.(${pullRequestIds.join(",")})`)
      : query.eq("issue_id", scope.issueId);
    query = query.not("unlinked_issue_ids", "cs", `{${scope.issueId}}`);
  } else if ("pullRequestId" in scope) {
    const { data: links, error: linkError } = await client.from("code_session_pull_requests")
      .select("session_id").eq("pull_request_id", scope.pullRequestId)
      .order("created_at", { ascending: false }).limit(CODE_SESSION_LIST_LIMIT);
    if (linkError) throw new Error("Unable to read the pull request's sessions");
    const sessionIds = (links ?? []).map((link) => link.session_id as string);
    query = sessionIds.length
      ? query.or(`pull_request_id.eq.${scope.pullRequestId},id.in.(${sessionIds.join(",")})`)
      : query.eq("pull_request_id", scope.pullRequestId);
  } else if ("workingOn" in scope) {
    query = query.eq("device_user_id", actorId).eq("device_id", scope.workingOn).in("status", WORKING_STATUSES);
  } else {
    query = query.eq("user_id", actorId).eq("side_chat_of", scope.sideChatsOf);
  }
  const { data, error } = await query.order("updated_at", { ascending: false })
    .limit(CODE_SESSION_LIST_LIMIT);
  if (error) throw new Error("Unable to list code sessions");
  const rows = latestFirst((data ?? []) as unknown as CodeSessionRow[]);
  const readable = await accessibleProjectIds(actorId, projectsOf(rows));
  const shown = rows.filter((row) => row.project_id ? readable.has(row.project_id) : row.user_id === actorId);
  return toViews("issueId" in scope || "pullRequestId" in scope ? await ownOrSharedCodeSessions(actorId, shown) : shown, actorId);
}

/**
 * The agents at work in these projects, each with the issues it works on: its
 * own, or those of the caller's projects its pull request is linked to. A
 * session its computer stopped reporting is left out, and so is another
 * member's personal one, a routine's run, or a side chat: a question beside the
 * work is not the issue's work. Nothing sealed is read.
 */
export async function listRunningCodeAgents(actorId: string,
  projectIds: readonly string[]): Promise<RunningCodeAgent[]> {
  const readable = [...await accessibleProjectIds(actorId, [...new Set(projectIds)])];
  if (readable.length === 0) return [];
  const client = service();
  const { data, error } = await client.from("code_sessions")
    .select("id, user_id, project_id, issue_id, pull_request_id, unlinked_issue_ids, cli, device_id, model, effort, turn_kind, status")
    .is("archived_at", null).is("side_chat_of", null).is("routine_id", null).in("project_id", readable).in("status", WORKING_STATUSES)
    .gte("heartbeat_at", new Date(Date.now() - CODE_AGENT_FRESH_MS).toISOString())
    .order("created_at", { ascending: true }).limit(CODE_SESSION_LIST_LIMIT);
  if (error) throw new Error("Unable to list running code agents");
  const rows = await ownOrSharedCodeSessions(actorId, (data ?? []) as unknown as Array<Pick<CodeSessionRow,
    "id" | "user_id" | "project_id" | "issue_id" | "pull_request_id" | "unlinked_issue_ids" | "cli" | "device_id" | "model" | "effort" | "turn_kind" | "status">>);
  if (rows.length === 0) return [];

  const linked = new Map<string, string[]>();
  const pullRequestIds = [...new Set(rows.flatMap((row) => (row.pull_request_id ? [row.pull_request_id] : [])))];
  if (pullRequestIds.length > 0) {
    const { data: links, error: linkError } = await client.from("pull_request_issues")
      .select("pull_request_id, issue_id").in("pull_request_id", pullRequestIds);
    if (linkError) throw new Error("Unable to read the pull requests' issues");
    const issueIds = [...new Set((links ?? []).map((link) => link.issue_id as string))];
    const { data: issues, error: issueError } = issueIds.length === 0 ? { data: [], error: null }
      : await issueStore(client, actorId).select("id, project_id").in("id", issueIds);
    if (issueError) throw new Error("Unable to read the pull requests' issues");
    const issueProjects = new Map(((issues ?? []) as Array<{ id: string; project_id: string }>)
      .map((issue) => [issue.id, issue.project_id]));
    const open = await accessibleProjectIds(actorId, [...new Set(issueProjects.values())]);
    for (const link of links ?? []) {
      if (!open.has(issueProjects.get(link.issue_id as string) ?? "")) continue;
      const held = linked.get(link.pull_request_id as string);
      if (held) held.push(link.issue_id as string);
      else linked.set(link.pull_request_id as string, [link.issue_id as string]);
    }
  }

  const owners = await ownersOf(rows);
  return rows.flatMap((row): RunningCodeAgent[] => {
    const issueIds = [...new Set([
      ...(row.issue_id ? [row.issue_id] : []),
      ...(row.pull_request_id ? linked.get(row.pull_request_id) ?? [] : []).filter((id) => !row.unlinked_issue_ids?.includes(id)),
    ])];
    if (issueIds.length === 0 || !isCodeAgentCli(row.cli)) return [];
    return [{
      sessionId: row.id, issueIds, status: row.status as CodeWorkingStatus, cli: row.cli,
      deviceId: row.device_id, model: row.model, effort: row.effort, turnKind: row.turn_kind ?? null, owner: owners.get(row.user_id)!,
    }];
  });
}

/**
 * The caller's own conversations that work, wait for an answer or ended
 * without them seeing it (MIN-1300), the longest unread first: what the rail,
 * the tabs and Numo's launcher signal on every page. A session its computer
 * stopped reporting no longer works. A routine's run signals nothing: its
 * routine tells its owner when one fails. Nothing sealed is read.
 */
export async function listCodeActivity(actorId: string): Promise<CodeSessionActivity[]> {
  const client = service();
  const own = () => client.from("code_sessions")
    .select("id, project_id, status, heartbeat_at, updated_at, unread_since, side_chat_of")
    .is("archived_at", null).is("routine_id", null).eq("user_id", actorId);
  // Read apart, so a pile of unread conversations never hides one at work.
  const [unreadRead, workingRead] = await Promise.all([
    own().not("unread_since", "is", null).order("unread_since", { ascending: true }).limit(CODE_SESSION_LIST_LIMIT),
    own().is("unread_since", null).in("status", WORKING_STATUSES)
      .order("updated_at", { ascending: false }).limit(CODE_SESSION_LIST_LIMIT),
  ]);
  if (unreadRead.error || workingRead.error) throw new Error("Unable to list the code activity");
  const rows = [...(unreadRead.data ?? []), ...(workingRead.data ?? [])] as unknown as Array<Pick<CodeSessionRow,
    "id" | "project_id" | "status" | "heartbeat_at" | "updated_at" | "unread_since" | "side_chat_of">>;
  const readable = await accessibleProjectIds(actorId, projectsOf(rows));
  // A conversation of a project in the trash does not open, so nothing could clear its signal.
  const { data: trashed, error: trashError } = readable.size === 0 ? { data: [], error: null }
    : await client.from("projects").select("id").in("id", [...readable]).not("deleted_at", "is", null);
  if (trashError) throw new Error("Unable to list the code activity");
  for (const project of trashed ?? []) readable.delete(project.id as string);
  const now = Date.now();
  // The rows are the caller's own: one without a project always opens.
  return rows.filter((row) => !row.project_id || readable.has(row.project_id)).flatMap((row) => {
    const status = shownCodeStatus({ status: row.status, heartbeatAt: row.heartbeat_at, updatedAt: row.updated_at }, now);
    const unread = !!row.unread_since;
    return unread || status === "running" || status === "waiting_input" ? [{ id: row.id, status, unread, unreadSince: row.unread_since, sideChatOf: row.side_chat_of ?? null }] : [];
  });
}

/**
 * Where the work of each worktree of the caller's computer stands, from the
 * sessions that started in it on that computer (a teammate's on a shared
 * runner included, MIN-1215) and the issue it was made for: its
 * pull requests (all those of the sessions, and those linked to its issues) and its
 * issues. An issue or session of a project the caller cannot read counts for
 * nothing. Nothing sealed is read.
 */
export async function codeWorktreeWork(actorId: string,
  worktrees: readonly CodeWorktreeWorkQuery[]): Promise<Record<string, CodeWorktreeWork>> {
  const readable = await accessibleProjectIds(actorId, [...new Set(worktrees.map((worktree) => worktree.projectId))]);
  const asked = worktrees.filter((worktree) => readable.has(worktree.projectId));
  const result: Record<string, CodeWorktreeWork> = {};
  for (const worktree of worktrees) result[worktree.id] = { verdict: "unknown", endedAt: null };
  if (asked.length === 0) return result;
  const client = service();

  const sessionIds = [...new Set(asked.flatMap((worktree) => worktree.sessionIds))];
  const sessions = new Map<string, Pick<CodeSessionRow, "id" | "project_id" | "issue_id" | "pull_request_id">>();
  if (sessionIds.length > 0) {
    const { data, error } = await client.from("code_sessions")
      .select("id, project_id, issue_id, pull_request_id").in("id", sessionIds).eq("device_user_id", actorId);
    if (error) throw new Error("Unable to read the worktrees' sessions");
    for (const row of (data ?? []) as Array<Pick<CodeSessionRow, "id" | "project_id" | "issue_id" | "pull_request_id">>) {
      sessions.set(row.id, row);
    }
  }
  const sessionPullRequests = await linkedPullRequestIds([...sessions.keys()]);
  const ownSessions = (worktree: CodeWorktreeWorkQuery) => worktree.sessionIds
    .flatMap((id) => sessions.get(id) ?? []).filter((row) => row.project_id === worktree.projectId);
  const issuesOf = (worktree: CodeWorktreeWorkQuery) => [...new Set([
    ...(worktree.issueId ? [worktree.issueId] : []),
    ...ownSessions(worktree).flatMap((row) => row.issue_id ?? []),
  ])];

  const issueIds = [...new Set(asked.flatMap(issuesOf))];
  const issues = new Map<string, { projectId: string; closed: boolean; updatedAt: string }>();
  const issuePullRequests = new Map<string, string[]>();
  if (issueIds.length > 0) {
    const { data, error } = await issueStore(client, actorId).select("id, project_id, status, updated_at")
      .in("id", issueIds);
    if (error) throw new Error("Unable to read the worktrees' issues");
    for (const row of (data ?? []) as Array<{ id: string; project_id: string; status: IssueStatus; updated_at: string }>) {
      issues.set(row.id, { projectId: row.project_id, closed: isClosedStatus(row.status), updatedAt: row.updated_at });
    }
    const { data: links, error: linkError } = await client.from("pull_request_issues")
      .select("pull_request_id, issue_id").in("issue_id", issueIds);
    if (linkError) throw new Error("Unable to read the worktrees' pull requests");
    for (const link of links ?? []) {
      const held = issuePullRequests.get(link.issue_id as string);
      if (held) held.push(link.pull_request_id as string);
      else issuePullRequests.set(link.issue_id as string, [link.pull_request_id as string]);
    }
  }
  const projectIssues = (worktree: CodeWorktreeWorkQuery) =>
    issuesOf(worktree).filter((id) => issues.get(id)?.projectId === worktree.projectId);
  const pullRequestsOf = (worktree: CodeWorktreeWorkQuery) => [...new Set([
    ...ownSessions(worktree).flatMap((row) => [...(row.pull_request_id ? [row.pull_request_id] : []), ...(sessionPullRequests.get(row.id) ?? [])]),
    ...projectIssues(worktree).flatMap((id) => issuePullRequests.get(id) ?? []),
  ])];

  const pullRequestIds = [...new Set(asked.flatMap(pullRequestsOf))];
  const pullRequests = new Map<string, { live: boolean; endedAt: string }>();
  if (pullRequestIds.length > 0) {
    const { data, error } = await client.from("pull_requests")
      .select("id, state, merged_at, updated_at").in("id", pullRequestIds);
    if (error) throw new Error("Unable to read the worktrees' pull requests");
    for (const row of (data ?? []) as Array<{ id: string; state: PullRequestHead["state"]; merged_at: string | null; updated_at: string }>) {
      pullRequests.set(row.id, { live: isLivePullRequest(row), endedAt: row.merged_at ?? row.updated_at });
    }
  }

  for (const worktree of asked) {
    const pulls = pullRequestsOf(worktree).flatMap((id) => pullRequests.get(id) ?? []);
    const ownIssues = projectIssues(worktree).map((id) => issues.get(id)!);
    const ended = [
      ...pulls.filter((pull) => !pull.live).map((pull) => pull.endedAt),
      ...ownIssues.filter((issue) => issue.closed).map((issue) => issue.updatedAt),
    ].sort();
    const endedAt = ended.at(-1) ?? null;
    if (pulls.some((pull) => pull.live)) result[worktree.id] = { verdict: "active", endedAt };
    else if (pulls.length > 0) result[worktree.id] = { verdict: "finished", endedAt };
    else if (ownIssues.some((issue) => !issue.closed)) result[worktree.id] = { verdict: "active", endedAt };
    else if (ownIssues.length > 0) result[worktree.id] = { verdict: "finished", endedAt };
  }
  return result;
}

/**
 * Stored bytes one read returns at most. A long command output repeated over
 * a whole page would exceed what a serverless response may hold (4.5 MB).
 */
const CODE_EVENT_READ_MAX_BYTES = 3_000_000;

/**
 * One page of persisted events after `afterSeq`, in order, and where the next
 * one starts. Anyone but the session's owner reads it without what it says of
 * a secret (secret-redaction.ts). A payload that no longer validates is skipped, so a page may
 * hold fewer events than it read and still not be the last.
 */
export async function readCodeEvents(row: Pick<CodeSessionRow, "id" | "project_id" | "user_id">, actorId: string,
  afterSeq = -1): Promise<{ events: CodeEvent[]; nextAfterSeq: number | null }> {
  const { data, error } = await service().from("code_session_events")
    .select("id, seq, kind, payload")
    .eq("session_id", row.id).gt("seq", afterSeq)
    .order("seq", { ascending: true }).limit(CODE_EVENT_READ_LIMIT);
  if (error) throw new Error("Unable to read code session events");
  const stored = data ?? [];
  const events: CodeEvent[] = [];
  let size = 0;
  for (const [index, item] of stored.entries()) {
    size += Buffer.byteLength(item.payload as string);
    if (index > 0 && size > CODE_EVENT_READ_MAX_BYTES) {
      return { events, nextAfterSeq: stored[index - 1].seq as number };
    }
    const payload = await decodeCodeEventPayload(item.id as string, codeSessionScope(row),
      item.payload as string, actorId);
    const parsed = codeEventSchema.safeParse({ ...(payload as object), seq: item.seq, type: item.kind });
    if (parsed.success) events.push(actorId === row.user_id ? parsed.data : withoutSecretDetails(parsed.data));
  }
  const last = stored.length === CODE_EVENT_READ_LIMIT ? stored[stored.length - 1] : null;
  return { events, nextAfterSeq: last ? (last.seq as number) : null };
}

/** Rows one step of a backward read asks for. */
const CODE_EVENT_BACKWARD_BATCH = 100;
/** Rows one backward read goes through at most, whatever it yields. */
const CODE_EVENT_BACKWARD_MAX_ROWS = 1_000;

/**
 * The persisted events of these kinds before `beforeSeq` (from the end when it
 * is null), newest first, for a reader that wants the last ones and stops when
 * it has enough. `take` answers false to leave an event for the next read.
 * Returns the `beforeSeq` that continues the read, null at the start of the
 * session. Bounded in rows and bytes like `readCodeEvents`, so a read may end
 * with more to come although `take` accepted everything.
 */
export async function readCodeEventsBackward(row: Pick<CodeSessionRow, "id" | "project_id" | "user_id">, actorId: string,
  options: { beforeSeq: number | null; kinds: readonly CodeEventType[]; take: (event: CodeEvent) => boolean },
): Promise<number | null> {
  let before = options.beforeSeq;
  let size = 0;
  for (let read = 0; read < CODE_EVENT_BACKWARD_MAX_ROWS; read += CODE_EVENT_BACKWARD_BATCH) {
    let query = service().from("code_session_events").select("id, seq, kind, payload")
      .eq("session_id", row.id).in("kind", [...options.kinds]);
    if (before !== null) query = query.lt("seq", before);
    const { data, error } = await query.order("seq", { ascending: false }).limit(CODE_EVENT_BACKWARD_BATCH);
    if (error) throw new Error("Unable to read code session events");
    const stored = data ?? [];
    for (const item of stored) {
      size += Buffer.byteLength(item.payload as string);
      const payload = await decodeCodeEventPayload(item.id as string, codeSessionScope(row),
        item.payload as string, actorId);
      const parsed = codeEventSchema.safeParse({ ...(payload as object), seq: item.seq, type: item.kind });
      if (parsed.success && !options.take(actorId === row.user_id ? parsed.data : withoutSecretDetails(parsed.data))) {
        return before;
      }
      before = item.seq as number;
      if (size > CODE_EVENT_READ_MAX_BYTES) return before > 0 ? before : null;
    }
    if (stored.length < CODE_EVENT_BACKWARD_BATCH) return null;
  }
  return before;
}

/**
 * Appends a batch of events. An event whose `seq` is already stored is left
 * as it is, so a batch sent twice after a lost response changes nothing.
 * The branches a turn wrote to are kept with the session (MIN-1307), and the
 * pull requests its commands opened are its own (MIN-1363).
 * Returns how many events were new.
 */
export async function appendCodeEvents(row: Pick<CodeSessionRow, "id" | "project_id" | "user_id" | "without_folder">,
  events: readonly CodeEvent[]): Promise<number> {
  if (events.length === 0) return 0;
  const sealed = shouldSealCodeSessionContent();
  const rows = await Promise.all(events.map(async ({ seq, type, ...payload }) => {
    const id = randomUUID();
    return {
      id,
      session_id: row.id,
      seq,
      kind: type,
      payload: await encodeCodeEventPayload(id, codeSessionScope(row), payload, sealed),
    };
  }));
  const client = service();
  const { data, error } = await client.from("code_session_events")
    .upsert(rows, { onConflict: "session_id,seq", ignoreDuplicates: true })
    .select("id");
  if (error) throw new Error("Unable to store code session events");
  const added = data?.length ?? 0;
  if (added > 0) {
    // Members following the session refetch on this broadcast.
    const { error: touchError } = await client.from("code_sessions")
      .update({ updated_at: new Date().toISOString() }).eq("id", row.id);
    if (touchError) throw new Error("Unable to update the code session");
  }
  // For a batch sent again too: the first one may have stopped before this.
  const work = events.filter((event) => event.type === "branch");
  await recordGitWork(row, work.flatMap((event) => event.worked ?? []), work.findLast((event) => event.remotes)?.remotes ?? []);
  recordOpenedPullRequests(row, events);
  return added;
}

/**
 * Links a session to the pull requests its agent's commands opened, before
 * the end of the turn tells its branches: another conversation may be known
 * on that branch already. The command and its result may come in two batches.
 * One that works without the project's folder has none (`recordGitWork`).
 * Best effort, off the response path.
 */
function recordOpenedPullRequests(row: Pick<CodeSessionRow, "id" | "project_id" | "user_id" | "without_folder">,
  events: readonly CodeEvent[]): void {
  const { project_id: projectId } = row;
  if (!projectId || row.without_folder) return;
  const printed = events.flatMap((event) =>
    (event.type === "tool_finished" || event.type === "background_command") && event.output && namesPullRequest(event.output)
      ? [{ seq: event.seq, toolId: event.toolId, output: event.output, truncated: event.truncated }] : []);
  if (printed.length === 0) return;
  afterOrNow(async () => {
    try {
      // Imported lazily: the forge clients are only needed here.
      const { findOpenedPullRequest } = await import("./opened-pull-requests");
      for (const { seq, toolId, output, truncated } of printed) {
        let started: CodeEvent | undefined = events.findLast((event) =>
          event.type === "tool_started" && event.toolId === toolId && event.seq < seq);
        if (!started) {
          await readCodeEventsBackward(row, row.user_id, { beforeSeq: seq, kinds: ["tool_started"], take: (event) => {
            if (event.type !== "tool_started" || event.toolId !== toolId) return true;
            started = event;
            return false;
          } });
        }
        if (started?.type !== "tool_started" || started.tool.kind !== "command") continue;
        for (const opened of openedPullRequests(started.tool.command, output, truncated)) {
          const pullRequest = await findOpenedPullRequest(projectId, opened, started.at);
          if (pullRequest) await claimOpenedPullRequest(row.id, pullRequest.id);
        }
      }
    } catch {
      console.error("[code-sessions] opened_pull_request_failed");
    }
  });
}

/** Marks a session as the one that opened a pull request, once and unless another one is. */
async function claimOpenedPullRequest(sessionId: string, pullRequestId: string): Promise<void> {
  const links = () => service().from("code_session_pull_requests");
  const [session, opener] = await Promise.all([
    service().from("code_sessions").select("id, user_id, pull_request_id").eq("id", sessionId).is("archived_at", null).maybeSingle(),
    links().select("session_id").eq("pull_request_id", pullRequestId).eq("opened", true).maybeSingle(),
  ]);
  if (session.error || opener.error) throw new Error("Unable to read who opened the pull request");
  if (!session.data || opener.data) return;
  const row = session.data as Pick<CodeSessionRow, "id" | "user_id" | "pull_request_id">;
  const linked = (await linkedPullRequestIds([sessionId])).get(sessionId) ?? [];
  // The unique index refuses the second of two claims made at once.
  const { error } = await links().upsert([{ session_id: sessionId, pull_request_id: pullRequestId, opened: true }],
    { onConflict: "session_id,pull_request_id" });
  if (error) throw new Error("Unable to record who opened the pull request");
  const { notifyPullRequestOpenedByAgent } = await import("@/lib/server/agent/pr-notify");
  await notifyPullRequestOpenedByAgent(pullRequestId, row.user_id);
  await attachPullRequests(row, [pullRequestId], linked,
    await livePullRequestIds([pullRequestId, ...(row.pull_request_id ? [row.pull_request_id] : []), ...linked]));
  const { applyPullRequestDefaults } = await import("./pull-request-defaults");
  await applyPullRequestDefaults(sessionId, [pullRequestId]);
}

/**
 * The branch by which a pull request belongs to a conversation that worked on
 * it: null for one that ended before the conversation, and for one that names
 * no branch of its own (a fork's `main` on `main`).
 */
function headWorkedSince(pullRequest: PullRequestHead, since: string): string | null {
  if (pullRequest.head_branch === pullRequest.base_branch) return null;
  const during = (at: string | null) => at !== null && Date.parse(at) >= Date.parse(since);
  return isLivePullRequest(pullRequest) || during(pullRequest.opened_at) || during(pullRequest.merged_at)
    ? pullRequest.head_branch : null;
}

async function linkPullRequests(sessionId: string, pullRequestIds: readonly string[]): Promise<void> {
  if (pullRequestIds.length === 0) return;
  const { data, error } = await service().from("code_session_pull_requests")
    .upsert([...new Set(pullRequestIds)].map((id) => ({ session_id: sessionId, pull_request_id: id })),
      { onConflict: "session_id,pull_request_id", ignoreDuplicates: true })
    .select("pull_request_id");
  if (error) throw new Error("Unable to attach the pull requests");
  const added = ((data ?? []) as Array<{ pull_request_id: string }>).map((link) => link.pull_request_id);
  if (added.length === 0) return;
  // Imported lazily: that module reads this one.
  afterOrNow(async () => {
    const { applyPullRequestDefaults } = await import("./pull-request-defaults");
    await applyPullRequestDefaults(sessionId, added);
  });
}

/**
 * Adds to a session the pull requests found for it, latest first. The one it
 * leads with stays until it is merged or closed; a live one then takes its
 * place, found now or before (`linked`). `live`: those of all these that are.
 */
async function attachPullRequests(row: Pick<CodeSessionRow, "id" | "pull_request_id">, found: readonly string[],
  linked: readonly string[], live: ReadonlySet<string>): Promise<void> {
  const held = row.pull_request_id;
  const lead = held && live.has(held) ? held : [...found, ...linked].find((id) => live.has(id)) ?? held ?? found[0] ?? null;
  const added = found.some((id) => id !== held && !linked.includes(id));
  if (lead === null || (!added && lead === held)) return;
  await linkPullRequests(row.id, [...(held ? [held] : []), ...found]);
  // Written even when it stays the same: the open pages hear of the others by it.
  const update = service().from("code_sessions").update({ pull_request_id: lead }).eq("id", row.id).is("archived_at", null);
  const { error } = await (held ? update.eq("pull_request_id", held) : update.is("pull_request_id", null));
  if (error) throw new Error("Unable to attach the pull requests");
}

/** A repository a project links, under every name it had: a remote keeps the one from before a rename. */
type NamedRepository = RepoRef & { names: ReadonlySet<string> };

async function namedRepositories(projectId: string): Promise<NamedRepository[]> {
  return (await getProjectLinks(projectId)).flatMap(({ provider, repo_full_name: repoFullName, repo_previous_names: previous }) =>
    repoFullName ? [{ provider, repoFullName,
      names: new Set([repoFullName, ...(previous ?? [])].map((name) => name.toLowerCase())) }] : []);
}

/**
 * Those of a project's repositories a session's folder can be of. A branch
 * name alone tells when the project links one. With several (MIN-1337), a
 * branch of the same name is often in two of them, the front end's and the
 * back end's: only the folder's git remotes then say which, and none is
 * guessed for a computer whose version does not report them yet.
 */
function repositoriesOfFolder(repos: readonly NamedRepository[], remotes: readonly string[]): readonly NamedRepository[] {
  if (repos.length < 2) return repos;
  const named = remotes.map((remote) => {
    const known = parseRepositoryReference(remote);
    // Behind a host that is neither forge's, such as an SSH alias of one, the name alone counts.
    return known?.provider ? known : { provider: null, fullName: remote.slice(remote.indexOf("/") + 1) };
  });
  return repos.filter((repo) => named.some(({ provider, fullName }) =>
    (provider === null || provider === repo.provider) && repo.names.has(fullName.toLowerCase())));
}

/** A session as the search for its pull requests reads it, its content in clear. */
async function readGitWork(sessionId: string) {
  const { data, error } = await service().from("code_sessions")
    .select("id, user_id, project_id, pull_request_id, branch, created_at, worked_branches").eq("id", sessionId).single();
  if (error || !data) throw new Error("Unable to read the session's branches");
  return decodeCodeSessionRow(data as unknown as Pick<CodeSessionRow,
    "id" | "user_id" | "project_id" | "pull_request_id" | "branch" | "created_at"> & { worked_branches: string | null }, null);
}

/**
 * Keeps the branches a session's agent wrote to and the repositories its
 * folder's remotes name, and attaches the pull requests those branches
 * already have; one opened later is found by `followPullRequests`. The branch
 * the folder is on may be saved before its remotes are known: its pull
 * request is looked for again then. A session that works without the
 * project's folder (MIN-1308) keeps none: a repository its agent made or
 * cloned there may be any other, and a branch of the same name would share a
 * personal conversation with the project. The search is best effort: the
 * branches are saved either way.
 */
async function recordGitWork(row: Pick<CodeSessionRow, "id" | "project_id" | "without_folder">,
  branches: readonly string[], remotes: readonly string[]): Promise<void> {
  const { project_id: projectId } = row;
  if ((branches.length === 0 && remotes.length === 0) || !projectId || row.without_folder) return;
  const stored = await readGitWork(row.id);
  const known = codeWorkedBranches(stored);
  const knownRemotes = codeSessionRemotes(stored);
  const added = [...new Set(branches)].filter((branch) => !known.includes(branch));
  const moved = remotes.length > 0 && remotes.join("\n") !== knownRemotes.join("\n");
  const current = moved ? remotes : knownRemotes;
  if (added.length > 0 || moved) {
    const sealed = await encodeCodeSessionFields(row.id, codeSessionScope(stored), {
      worked_branches: codeGitWork([...known, ...added.toReversed()].slice(-CODE_WORKED_BRANCHES_MAX), current),
    });
    const { error } = await service().from("code_sessions").update(sealed).eq("id", row.id);
    if (error) throw new Error("Unable to save the session's branches");
  }
  if (branches.length === 0 && !moved) return;
  try {
    const repos = repositoriesOfFolder(await namedRepositories(projectId), current);
    if (repos.length === 0) return;
    // Every branch known, once the remotes tell where they are.
    const worked = new Set(moved ? [...known, ...branches] : branches);
    const heads = worked.size === 0 ? []
      : (await Promise.all(repos.map((repo) => pullRequestHeadsSince(repo, stored.created_at)))).flat();
    const found = heads.filter((head) => worked.has(headWorkedSince(head, stored.created_at) ?? "")).map((head) => head.id);
    const linked = (await linkedPullRequestIds([row.id])).get(row.id) ?? [];
    const held = stored.pull_request_id;
    const live = await livePullRequestIds([...(held ? [held] : []), ...found, ...linked]);
    if (moved && stored.branch && !(held && live.has(held))) {
      const onBranch = await pullRequestOfBranch(repos, stored.branch);
      if (onBranch && !found.includes(onBranch)) {
        found.unshift(onBranch);
        live.add(onBranch);
      }
    }
    if (found.length > 0) await attachPullRequests(stored, found, linked, live);
  } catch {
    console.error("[code-sessions] pull_request_lookup_failed");
  }
}

/** The open pull request of a branch, in the first of these repositories that has one. */
async function pullRequestOfBranch(repos: readonly RepoRef[], branch: string): Promise<string | null> {
  for (const repo of repos) {
    const found = await findPullRequestByHeadBranch(repo, branch);
    if (found) return found;
  }
  return null;
}

/**
 * The pull request a session moves to when its worktree is on `branch`,
 * whether or not its agent wrote there: a session keeps leading with one that
 * is still open, the one it started on or the one its agent opened first. One
 * without the project's folder finds none (`recordGitWork`). Best
 * effort: the branch is saved either way.
 */
async function pullRequestOnBranch(row: Pick<CodeSessionRow, "id" | "project_id" | "pull_request_id" | "without_folder">,
  branch: string): Promise<string | null> {
  try {
    if (!row.project_id || row.without_folder) return null;
    const held = row.pull_request_id;
    if (held && (await livePullRequestIds([held])).has(held)) return null;
    const repos = await namedRepositories(row.project_id);
    const remotes = repos.length > 1 ? codeSessionRemotes(await readGitWork(row.id)) : [];
    const found = await pullRequestOfBranch(repositoriesOfFolder(repos, remotes), branch);
    if (found) await linkPullRequests(row.id, [...(held ? [held] : []), found]);
    return found;
  } catch {
    console.error("[code-sessions] pull_request_lookup_failed");
    return null;
  }
}

/**
 * Pull requests of a repository just written, newest first: each one goes to
 * the sessions whose agent wrote to its head branch (MIN-1307), and to those
 * whose folder is on it under the same rule as `pullRequestOnBranch`. An
 * agent's pull request reaches minddy after or before the branches it wrote to
 * are saved, so both sides look. One that ended gives its place to another of
 * the session's that is still open. Best effort.
 */
export async function followPullRequests(repo: RepoRef, pullRequests: readonly PullRequestHead[]): Promise<void> {
  if (pullRequests.length === 0) return;
  try {
    const projectIds = (await projectsForRepo(repo.provider, repo.repoFullName)).map((project) => project.id);
    if (projectIds.length === 0) return;
    const { data, error } = await service().from("code_sessions")
      .select("id, user_id, project_id, pull_request_id, branch, worked_branches, created_at")
      .is("archived_at", null).in("project_id", projectIds).eq("without_folder", false)
      .or("branch.not.is.null,worked_branches.not.is.null")
      .order("updated_at", { ascending: false }).limit(CODE_SESSION_LIST_LIMIT);
    if (error) throw new Error("Unable to read the repository's code sessions");
    const rows = (data ?? []) as unknown as Array<Pick<CodeSessionRow,
      "id" | "user_id" | "project_id" | "pull_request_id" | "branch" | "created_at"> & { worked_branches: string | null }>;
    const linked = await linkedPullRequestIds(rows.map((row) => row.id));
    const repositories = new Map(await Promise.all([...new Set(rows.flatMap((row) => row.project_id ?? []))]
      .map(async (id) => [id, await namedRepositories(id)] as const)));
    const live = await livePullRequestIds([
      ...pullRequests.map((pullRequest) => pullRequest.id),
      ...rows.flatMap((row) => row.pull_request_id ?? []), ...[...linked.values()].flat(),
    ]);
    for (const row of rows) {
      const { branch, ...decoded } = await decodeCodeSessionRow(row, null);
      const repos = repositoriesOfFolder((row.project_id && repositories.get(row.project_id)) || [], codeSessionRemotes(decoded));
      if (!repos.some(({ provider, repoFullName }) => provider === repo.provider
        && repoFullName.toLowerCase() === repo.repoFullName.toLowerCase())) continue;
      const worked = new Set(codeWorkedBranches(decoded));
      const held = row.pull_request_id;
      const onBranch = held && live.has(held) ? undefined : pullRequests.find((pullRequest) =>
        isLivePullRequest(pullRequest) && pullRequest.head_branch !== pullRequest.base_branch && pullRequest.head_branch === branch);
      const found = pullRequests.filter((pullRequest) => pullRequest === onBranch
        || worked.has(headWorkedSince(pullRequest, row.created_at) ?? "")).map((pullRequest) => pullRequest.id);
      await attachPullRequests(row, found, linked.get(row.id) ?? [], live);
    }
  } catch {
    console.error("[code-sessions] pull_request_follow_failed");
  }
}

/**
 * Whether `actorId` may run the session with this account from now on: its
 * owner, on a machine of their own. Once started, Codex keeps the account it
 * has: what it saved of the conversation opens with that one alone.
 */
export function mayChangeCodeAccount(row: Pick<CodeSessionRow, "user_id" | "device_user_id" | "cli" | "native_session_id" | "cli_account_id">,
  actorId: string, accountId: string | null): boolean {
  if (row.user_id !== actorId || (row.device_user_id ?? row.user_id) !== actorId) return false;
  if (accountId === (row.cli_account_id ?? null)) return true;
  return isCodeAgentCli(row.cli) && hasCodeAccounts(row.cli) && (row.cli === "claude" || row.native_session_id === null);
}

/**
 * Applies an owner's update. A heartbeat alone does not move `updated_at`,
 * so it is not broadcast, except the first one after a silence (a computer
 * that slept mid-turn): boards had stopped showing the agent. A branch that
 * has a pull request brings it along. A pin alone does not move it either: it
 * is no activity, and concerns the owner only.
 */
export async function updateCodeSession(
  row: Pick<CodeSessionRow, "id" | "user_id" | "project_id" | "heartbeat_at" | "pull_request_id" | "without_folder">,
  patch: UpdateCodeSessionInput): Promise<CodeSessionRow> {
  const now = new Date().toISOString();
  const silent = !row.heartbeat_at || Date.parse(now) - Date.parse(row.heartbeat_at) >= CODE_AGENT_FRESH_MS;
  const changes: Record<string, unknown> = {};
  if (patch.status !== undefined) changes.status = patch.status;
  if (patch.cliVersion !== undefined) changes.cli_version = patch.cliVersion;
  if (patch.model !== undefined) changes.model = patch.model;
  if (patch.effort !== undefined) changes.effort = patch.effort;
  if (patch.fastMode !== undefined) changes.fast_mode = patch.fastMode;
  if (patch.permissionMode !== undefined) changes.permission_mode = patch.permissionMode;
  if (patch.accountId !== undefined) changes.cli_account_id = patch.accountId;
  if (patch.turnKind !== undefined) changes.turn_kind = patch.turnKind;
  const content: Record<string, string | null> = {};
  if (patch.title !== undefined) content.title = patch.title;
  if (patch.branch !== undefined) content.branch = patch.branch;
  if (patch.nativeSessionId !== undefined) content.native_session_id = patch.nativeSessionId;
  Object.assign(changes, await encodeCodeSessionFields(row.id, codeSessionScope(row), content));
  const pullRequestId = patch.branch ? await pullRequestOnBranch(row, patch.branch) : null;
  if (pullRequestId) changes.pull_request_id = pullRequestId;
  if (Object.keys(changes).length > 0 || (patch.heartbeat && silent)) changes.updated_at = now;
  if (patch.heartbeat) changes.heartbeat_at = now;
  if (patch.pinned !== undefined) changes.pinned_at = patch.pinned ? now : null;

  const { data, error } = await service().from("code_sessions").update(changes)
    .eq("id", row.id).select(SESSION_COLUMNS).single();
  if (error || !data) throw new Error("Unable to update the code session");
  return data as unknown as CodeSessionRow;
}

export type SetCodeSessionIssueResult =
  | { ok: true; row: CodeSessionRow }
  | { ok: false; status: 404 | 409; reason: "issue" | "already_linked" | "not_linkable" };

/**
 * Puts a session on an issue of its project, or takes it off one (MIN-1355).
 * It is on one issue at most: `already_linked` when that is another one. A
 * routine's run, a side chat and a session without a project are on none by
 * themselves. Taken off an issue, it stays off when its pull request is
 * linked to it, now or later, until it is put back. Its side chats follow, so
 * they are never shared when it is not. It is no activity: `updated_at` stays.
 */
export async function setCodeSessionIssue(row: CodeSessionRow, actorId: string,
  { issueId, linked }: CodeSessionIssueInput): Promise<SetCodeSessionIssueResult> {
  if (!row.project_id || row.side_chat_of || row.routine_id) return { ok: false, status: 409, reason: "not_linkable" };
  const client = service();
  const others = (row.unlinked_issue_ids ?? []).filter((id) => id !== issueId);
  let changes: Pick<CodeSessionRow, "issue_id" | "unlinked_issue_ids">;
  if (linked) {
    if (row.issue_id && row.issue_id !== issueId) return { ok: false, status: 409, reason: "already_linked" };
    const { data: issue, error } = await issueStore(client, actorId).select("id, project_id")
      .eq("id", issueId).is("deleted_at", null).maybeSingle();
    if (error) throw new Error("Unable to read the issue");
    if ((issue as { project_id?: string } | null)?.project_id !== row.project_id) return { ok: false, status: 404, reason: "issue" };
    changes = { issue_id: issueId, unlinked_issue_ids: others };
  } else {
    if (row.issue_id !== issueId) {
      // Only its pull request can have brought it there.
      if (!row.pull_request_id) return { ok: true, row };
      const { data: link, error } = await client.from("pull_request_issues").select("issue_id")
        .eq("pull_request_id", row.pull_request_id).eq("issue_id", issueId).maybeSingle();
      if (error) throw new Error("Unable to read the pull request's issues");
      if (!link) return { ok: true, row };
    }
    changes = { issue_id: row.issue_id === issueId ? null : row.issue_id, unlinked_issue_ids: [...others, issueId] };
  }
  const { data, error } = await client.from("code_sessions").update(changes)
    .or(`id.eq.${row.id},side_chat_of.eq.${row.id}`).select(SESSION_COLUMNS);
  const saved = ((data ?? []) as unknown as CodeSessionRow[]).find((session) => session.id === row.id);
  if (error || !saved) throw new Error("Unable to update the code session's issue");
  return { ok: true, row: saved };
}

/** Its owner opened the conversation: its last ending is seen, which is no activity. */
export async function markCodeSessionRead(row: Pick<CodeSessionRow, "id">): Promise<void> {
  const { error } = await service().from("code_sessions").update({ unread_since: null })
    .eq("id", row.id).not("unread_since", "is", null);
  if (error) throw new Error("Unable to mark the code session as read");
}

/**
 * Every session the account owns, deleted ones still in their trash period
 * included, with their events in clear: the account export's section.
 */
export async function exportOwnCodeSessions(userId: string): Promise<Record<string, unknown>[]> {
  const { data, error } = await service().from("code_sessions").select(SESSION_COLUMNS)
    .eq("user_id", userId).order("created_at");
  if (error) throw new Error(`code_sessions: ${error.message}`);
  const rows = (data ?? []) as unknown as CodeSessionRow[];
  const linked = await linkedPullRequestIds(rows.map((row) => row.id));
  return Promise.all(rows.map(async (stored) => {
    const { user_id: _owner, device_id: _device, device_user_id: _machineOwner, ...row } = await decodeCodeSessionRow(stored, userId);
    const events: CodeEvent[] = [];
    // Paged by seq: a long conversation holds more events than one read returns.
    for (let after: number | null = -1; after !== null;) {
      const page: Awaited<ReturnType<typeof readCodeEvents>> = await readCodeEvents(stored, userId, after);
      events.push(...page.events);
      after = page.nextAfterSeq;
    }
    return { ...row, pull_request_ids: linked.get(stored.id) ?? [], events };
  }));
}

/**
 * Removes a session from every list, with its side chats, which show nowhere
 * else (MIN-1279). The rows stay for the trash period
 * (`lib/server/retention.ts`) before they are purged with their events. Their
 * computer deletes their CLI sessions meanwhile (`cli-deletions.ts`).
 */
export async function archiveCodeSession(row: Pick<CodeSessionRow, "id">): Promise<void> {
  const now = new Date().toISOString();
  const archived = { archived_at: now, status: "idle", updated_at: now, cli_delete_after: now };
  const { error } = await service().from("code_sessions").update(archived).eq("id", row.id);
  if (error) throw new Error("Unable to delete the code session");
  const { data: sideChats, error: sideChatError } = await service().from("code_sessions")
    .update(archived).eq("side_chat_of", row.id).is("archived_at", null).select("id");
  if (sideChatError) throw new Error("Unable to delete the side chats");
  const { error: autoFixError } = await service().from("code_session_pull_requests").update({ auto_fix: false })
    .in("session_id", [row.id, ...(sideChats ?? []).map((sideChat) => sideChat.id as string)]).eq("auto_fix", true);
  if (autoFixError) throw new Error("Unable to end the session's auto-fix");
}
