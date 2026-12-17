import "server-only";

import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { isShortCode, isUuid, shortCodeRange } from "@/lib/app-urls";
import { isCodeAgentCli } from "@/lib/code-agent/capabilities";
import { codeEventSchema, type CodeEvent } from "@/lib/code-agent/events";
import { CODE_AGENT_FRESH_MS, type CodeWorkingStatus, type RunningCodeAgent } from "@/lib/code-agent/running-agents";
import {
  CODE_EVENT_READ_LIMIT,
  type CodeSession, type CodeSessionOrigin, type CodeSessionStatus, type CreateCodeSessionInput,
  type ListCodeSessionsQuery, type UpdateCodeSessionInput,
} from "@/lib/code-agent/sessions";
import { displayName } from "@/lib/display-name";
import { findPullRequestsWithProjects, readPullRequestReferences } from "@/lib/server/agent/pull-requests";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { issueStore } from "@/lib/server/issue-store";
import { accessibleProjectIds, getProjectAccess } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";
import {
  decodeCodeEventPayload, decodeCodeSessionRow, encodeCodeEventPayload, encodeCodeSessionFields,
  shouldSealCodeSessionContent,
} from "./code-session-content";

/**
 * Storage of code agent sessions (MIN-1132), on the service client: the
 * checks live here and in the routes. Every member of a session's project
 * reads it; only its owner, still able to write in the project, changes it.
 */

const SESSION_COLUMNS =
  "id, user_id, project_id, issue_id, pull_request_id, origin, cli, cli_version, native_session_id, " +
  "device_id, title, branch, model, effort, permission_mode, status, heartbeat_at, created_at, updated_at, archived_at";

/** Sessions one list returns at most, newest first. */
export const CODE_SESSION_LIST_LIMIT = 100;

export interface CodeSessionRow {
  id: string;
  user_id: string;
  project_id: string;
  issue_id: string | null;
  pull_request_id: string | null;
  origin: CodeSessionOrigin;
  cli: string;
  cli_version: string | null;
  native_session_id: string | null;
  device_id: string;
  title: string | null;
  branch: string | null;
  model: string | null;
  effort: string | null;
  permission_mode: string | null;
  status: CodeSessionStatus;
  heartbeat_at: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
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

async function toViews(rows: readonly CodeSessionRow[], actorId: string): Promise<CodeSession[]> {
  const [owners, pullRequestRefs] = await Promise.all([
    ownersOf(rows),
    readPullRequestReferences(rows.flatMap((row) => row.pull_request_id ?? []), service()),
  ]);
  return Promise.all(rows.map(async (stored) => {
    const row = await decodeCodeSessionRow(stored, actorId);
    if (!isCodeAgentCli(row.cli)) throw new Error("Unknown code agent CLI");
    return {
      id: row.id,
      projectId: row.project_id,
      issueId: row.issue_id,
      pullRequestId: row.pull_request_id,
      pullRequestRef: row.pull_request_id ? pullRequestRefs.get(row.pull_request_id) ?? null : null,
      origin: row.origin,
      cli: row.cli,
      cliVersion: row.cli_version,
      nativeSessionId: row.native_session_id,
      deviceId: row.device_id,
      title: row.title,
      branch: row.branch,
      model: row.model,
      effort: row.effort,
      permissionMode: row.permission_mode,
      status: row.status,
      heartbeatAt: row.heartbeat_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      owner: owners.get(row.user_id)!,
    };
  }));
}

export async function codeSessionView(row: CodeSessionRow, actorId: string): Promise<CodeSession> {
  return (await toViews([row], actorId))[0];
}

/**
 * The session a URL or route names, by id or short code, as `actorId` may use
 * it. Reading needs access to its project; writing needs to be its owner and
 * still able to write in the project. An archived session reads as missing.
 */
export async function authorizeCodeSession(actorId: string, ref: string,
  need: "read" | "write"): Promise<CodeSessionAccess> {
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

  const access = await getProjectAccess(actorId, row.project_id);
  if (!access) return { ok: false, status: 404 };
  if (need === "write" && (row.user_id !== actorId || !access.canWrite)) return { ok: false, status: 403 };
  return { ok: true, row };
}

export type CreateCodeSessionResult =
  | { ok: true; row: CodeSessionRow }
  | { ok: false; status: 403 | 404; reason: "project" | "read_only" | "issue" | "pull_request" };

/**
 * Creates a session for `actorId`, who must be able to write in the project.
 * Its issue must belong to the project, and its pull request to a repository
 * the project links.
 */
export async function createCodeSession(actorId: string,
  input: CreateCodeSessionInput): Promise<CreateCodeSessionResult> {
  const access = await getProjectAccess(actorId, input.projectId);
  if (!access) return { ok: false, status: 404, reason: "project" };
  if (!access.canWrite) return { ok: false, status: 403, reason: "read_only" };

  const client = service();
  if (input.issueId) {
    // Only routing columns are read: no issue content is decoded here.
    const { data: issue } = await issueStore(client, actorId).select("id, project_id")
      .eq("id", input.issueId).is("deleted_at", null).maybeSingle();
    if ((issue as { project_id?: string } | null)?.project_id !== input.projectId) {
      return { ok: false, status: 404, reason: "issue" };
    }
  }
  if (input.pullRequestId) {
    const [found] = await findPullRequestsWithProjects([input.pullRequestId], client);
    if (!found?.projectIds.includes(input.projectId)) return { ok: false, status: 404, reason: "pull_request" };
  }

  const id = randomUUID();
  const content = await encodeCodeSessionFields(id, input.projectId, {
    title: input.title ?? null,
    branch: input.branch ?? null,
  });
  const { data, error } = await client.from("code_sessions").insert({
    id,
    user_id: actorId,
    project_id: input.projectId,
    issue_id: input.issueId ?? null,
    pull_request_id: input.pullRequestId ?? null,
    origin: input.origin,
    cli: input.cli,
    cli_version: input.cliVersion ?? null,
    device_id: input.deviceId,
    title: content.title,
    branch: content.branch,
    model: input.model ?? null,
    effort: input.effort ?? null,
    permission_mode: input.permissionMode ?? null,
  }).select(SESSION_COLUMNS).single();
  if (error || !data) throw new Error("Unable to create the code session");
  return { ok: true, row: data as unknown as CodeSessionRow };
}

/**
 * Sessions of an issue, with those of the pull requests linked to it; the
 * caller's own pull request and free sessions across projects; or the
 * caller's own sessions stored as working on one computer. Only sessions
 * whose project the caller can still read are returned.
 */
export async function listCodeSessions(actorId: string,
  scope: ListCodeSessionsQuery): Promise<CodeSession[]> {
  const client = service();
  let query = client.from("code_sessions").select(SESSION_COLUMNS).is("archived_at", null);
  if ("issueId" in scope) {
    const { data: links, error: linkError } = await client.from("pull_request_issues")
      .select("pull_request_id").eq("issue_id", scope.issueId);
    if (linkError) throw new Error("Unable to read the issue's pull requests");
    const pullRequestIds = (links ?? []).map((link) => link.pull_request_id as string);
    query = pullRequestIds.length
      ? query.or(`issue_id.eq.${scope.issueId},pull_request_id.in.(${pullRequestIds.join(",")})`)
      : query.eq("issue_id", scope.issueId);
  } else if ("workingOn" in scope) {
    query = query.eq("user_id", actorId).eq("device_id", scope.workingOn).in("status", WORKING_STATUSES);
  } else {
    query = query.eq("user_id", actorId).in("origin", ["pull_request", "free"]);
  }
  const { data, error } = await query.order("updated_at", { ascending: false }).limit(CODE_SESSION_LIST_LIMIT);
  if (error) throw new Error("Unable to list code sessions");
  const rows = (data ?? []) as unknown as CodeSessionRow[];
  const readable = await accessibleProjectIds(actorId, [...new Set(rows.map((row) => row.project_id))]);
  return toViews(rows.filter((row) => readable.has(row.project_id)), actorId);
}

/**
 * The agents at work in these projects, each with the issues it works on: its
 * own, or those its pull request is linked to. A session its computer stopped
 * reporting is left out. Nothing sealed is read.
 */
export async function listRunningCodeAgents(actorId: string,
  projectIds: readonly string[]): Promise<RunningCodeAgent[]> {
  const readable = [...await accessibleProjectIds(actorId, [...new Set(projectIds)])];
  if (readable.length === 0) return [];
  const client = service();
  const { data, error } = await client.from("code_sessions")
    .select("id, user_id, issue_id, pull_request_id, cli, model, effort, status")
    .is("archived_at", null).in("project_id", readable).in("status", WORKING_STATUSES)
    .gte("heartbeat_at", new Date(Date.now() - CODE_AGENT_FRESH_MS).toISOString())
    .order("created_at", { ascending: true }).limit(CODE_SESSION_LIST_LIMIT);
  if (error) throw new Error("Unable to list running code agents");
  const rows = (data ?? []) as unknown as Array<Pick<CodeSessionRow,
    "id" | "user_id" | "issue_id" | "pull_request_id" | "cli" | "model" | "effort" | "status">>;
  if (rows.length === 0) return [];

  const linked = new Map<string, string[]>();
  const pullRequestIds = [...new Set(rows.flatMap((row) => (row.pull_request_id ? [row.pull_request_id] : [])))];
  if (pullRequestIds.length > 0) {
    const { data: links, error: linkError } = await client.from("pull_request_issues")
      .select("pull_request_id, issue_id").in("pull_request_id", pullRequestIds);
    if (linkError) throw new Error("Unable to read the pull requests' issues");
    for (const link of links ?? []) {
      const held = linked.get(link.pull_request_id as string);
      if (held) held.push(link.issue_id as string);
      else linked.set(link.pull_request_id as string, [link.issue_id as string]);
    }
  }

  const owners = await ownersOf(rows);
  return rows.flatMap((row): RunningCodeAgent[] => {
    const issueIds = [...new Set([
      ...(row.issue_id ? [row.issue_id] : []),
      ...(row.pull_request_id ? linked.get(row.pull_request_id) ?? [] : []),
    ])];
    if (issueIds.length === 0 || !isCodeAgentCli(row.cli)) return [];
    return [{
      sessionId: row.id, issueIds, status: row.status as CodeWorkingStatus, cli: row.cli,
      model: row.model, effort: row.effort, owner: owners.get(row.user_id)!,
    }];
  });
}

/**
 * Stored bytes one read returns at most. A long command output repeated over
 * a whole page would exceed what a serverless response may hold (4.5 MB).
 */
const CODE_EVENT_READ_MAX_BYTES = 3_000_000;

/**
 * One page of persisted events after `afterSeq`, in order, and where the next
 * one starts. A payload that no longer validates is skipped, so a page may
 * hold fewer events than it read and still not be the last.
 */
export async function readCodeEvents(row: Pick<CodeSessionRow, "id" | "project_id">, actorId: string,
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
    const payload = await decodeCodeEventPayload(item.id as string, row.project_id,
      item.payload as string, actorId);
    const parsed = codeEventSchema.safeParse({ ...(payload as object), seq: item.seq, type: item.kind });
    if (parsed.success) events.push(parsed.data);
  }
  const last = stored.length === CODE_EVENT_READ_LIMIT ? stored[stored.length - 1] : null;
  return { events, nextAfterSeq: last ? (last.seq as number) : null };
}

/**
 * Appends a batch of events. An event whose `seq` is already stored is left
 * as it is, so a batch sent twice after a lost response changes nothing.
 * Returns how many events were new.
 */
export async function appendCodeEvents(row: Pick<CodeSessionRow, "id" | "project_id">,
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
      payload: await encodeCodeEventPayload(id, row.project_id, payload, sealed),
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
  return added;
}

/**
 * Applies an owner's update. A heartbeat alone does not move `updated_at`,
 * so it is not broadcast, except the first one after a silence (a computer
 * that slept mid-turn): boards had stopped showing the agent.
 */
export async function updateCodeSession(row: Pick<CodeSessionRow, "id" | "project_id" | "heartbeat_at">,
  patch: UpdateCodeSessionInput): Promise<CodeSessionRow> {
  const now = new Date().toISOString();
  const silent = !row.heartbeat_at || Date.parse(now) - Date.parse(row.heartbeat_at) >= CODE_AGENT_FRESH_MS;
  const changes: Record<string, unknown> = {};
  if (patch.status !== undefined) changes.status = patch.status;
  if (patch.cliVersion !== undefined) changes.cli_version = patch.cliVersion;
  if (patch.model !== undefined) changes.model = patch.model;
  if (patch.effort !== undefined) changes.effort = patch.effort;
  if (patch.permissionMode !== undefined) changes.permission_mode = patch.permissionMode;
  const content: Record<string, string | null> = {};
  if (patch.title !== undefined) content.title = patch.title;
  if (patch.branch !== undefined) content.branch = patch.branch;
  if (patch.nativeSessionId !== undefined) content.native_session_id = patch.nativeSessionId;
  Object.assign(changes, await encodeCodeSessionFields(row.id, row.project_id, content));
  if (Object.keys(changes).length > 0 || (patch.heartbeat && silent)) changes.updated_at = now;
  if (patch.heartbeat) changes.heartbeat_at = now;

  const { data, error } = await service().from("code_sessions").update(changes)
    .eq("id", row.id).select(SESSION_COLUMNS).single();
  if (error || !data) throw new Error("Unable to update the code session");
  return data as unknown as CodeSessionRow;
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
  return Promise.all(rows.map(async (stored) => {
    const { user_id: _owner, device_id: _device, ...row } = await decodeCodeSessionRow(stored, userId);
    const events: CodeEvent[] = [];
    // Paged by seq: a long conversation holds more events than one read returns.
    for (let after: number | null = -1; after !== null;) {
      const page: Awaited<ReturnType<typeof readCodeEvents>> = await readCodeEvents(stored, userId, after);
      events.push(...page.events);
      after = page.nextAfterSeq;
    }
    return { ...row, events };
  }));
}

/**
 * Removes a session from every list. The rows stay for the trash period
 * (`lib/server/retention.ts`) before they are purged with their events.
 */
export async function archiveCodeSession(row: Pick<CodeSessionRow, "id">): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await service().from("code_sessions")
    .update({ archived_at: now, status: "idle", updated_at: now }).eq("id", row.id);
  if (error) throw new Error("Unable to delete the code session");
}
