import { parsePlan } from "@/lib/plan";
import { objectiveStore } from "@/lib/server/objective-store";
import { searchIssuesSemantically } from "@/lib/server/issue-semantic-search";
import { orderIssuesForSearch } from "@/lib/issue-search-order";
import { commentStore } from "@/lib/server/comment-store";
import { decodeIssue } from "@/lib/server/issue-store";
import { decodeGithubIssueMetadata, legacyGithubIssueMetadataSchema } from
  "@/lib/server/git/issue-sync-content";
import { decodeGithubCommentUrl, legacyGithubCommentUrlSchema } from
  "@/lib/server/git/comment-sync-url-content";
import "server-only";
import { memberRoleFromRow, resolveProjectRole } from "@/lib/project-roles";

import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { decodeProjectName } from "@/lib/server/project-content";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { displayName } from "@/lib/display-name";
import { CLOSED_STATUSES, issueIdentifier } from "@/lib/issue-constants";
import { isStatus } from "@/lib/issue-validation";
import { resolveRelations } from "@/lib/relation-constants";
import {
  listFeedbackForIssue,
  type IssueLinkedFeedback,
} from "@/lib/server/feedback/team-queries";
import { resourceSummary } from "@/lib/server/resource-select";
import { listIssueCodeWork } from "@/lib/server/git/issue-code-work";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";
import type {
  IssueRelation,
  IssueRelationType,
} from "@/lib/types";

// ── Numo / MCP shared readings ───────────────────────────────────────
// Extracted from execute-tool.ts to be served to both consumers:
// Numo passes its RLS client (free insulation), the MCP passes it
// customer service (no cookie session). All queries are pinned
// `.eq("project_id")` AFTER a getProjectAccess caller side — they are
// therefore safe on any client.

export interface ReadContext {
  /** Read client: RLS (Numo) or service (MCP). */
  db: SupabaseClient;
  /** Customer service (name resolution via auth admin). */
  service: SupabaseClient;
  projectId: string;
  projectKey: string;
  actorId?: string;
}


/** Compact issue row sent to the model — small enough to list dozens. */
export function compactIssue(
  row: Record<string, unknown>,
  projectKey: string
): Record<string, unknown> {
  const categories = row.issue_categories as
    | Array<{ category_id: string }>
    | undefined;
  return {
    id: row.id,
    identifier: issueIdentifier(projectKey, row.number as number),
    title: row.title,
    status: row.status,
    priority: row.priority,
    effort: row.effort,
    assignee_id: row.assignee_id,
    objective_id: row.objective_id,
    due_date: row.due_date,
    // The cadence is read WITH the deadline (“every Monday”): without it in
    // the compact line, an agent cannot distinguish a recurring ticket
    // of a dated ticket, and would rely on a recurrence already in place.
    recurrence: row.recurrence,
    // Every N cadences (MIN-1088): only said when it is more than one.
    ...(row.recurrence && (row.recurrence_interval as number | undefined ?? 1) > 1
      ? { recurrence_interval: row.recurrence_interval }
      : {}),
    parent_id: row.parent_id,
    category_ids: categories?.map((c) => c.category_id) ?? [],
  };
}

/**
 * The write cores scope by issue id only (they resolve project access from the
 * issue itself) — fine for the HTTP routes, but a tool conversation is scoped
 * to ONE project, so a hallucinated/foreign issue id must not leak writes into
 * another project the user happens to access. This pins the issue to the
 * project in scope.
 */
export async function assertIssueInProject(
  db: SupabaseClient,
  issueId: string,
  projectId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!issueId) return { ok: false, error: "issue_id is required." };
  const { data } = await db
    .from("issues")
    .select("id")
    .is("deleted_at", null)
    .eq("id", issueId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (!data) return { ok: false, error: "Issue not found in this project." };
  return { ok: true };
}

/** Same project pin as assertIssueInProject, for an objective endpoint
 *  (MIN-513 — relations can now touch objectives). */
export async function assertObjectiveInProject(
  db: SupabaseClient,
  objectiveId: string,
  projectId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!objectiveId) return { ok: false, error: "objective_id is required." };
  const { data } = await objectiveStore(db)
    .select("id")
    .is("deleted_at", null)
    .eq("id", objectiveId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (!data) return { ok: false, error: "Objective not found in this project." };
  return { ok: true };
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDENTIFIER_RE = /^([A-Za-z]{2,5})-(\d+)$/;

export interface ResolvedIssueRef {
  id: string;
  number: number;
  identifier: string;
}

/** Why a reference didn't resolve — the caller maps this code to SA
 error convention (MCP stable codes, bare message for an agent tool). */
export type IssueRefErrorCode =
  | "invalid_params"
  | "issue_not_found"
  | "database_error";

/**
 * Resolves a ticket reference — UUID, identifier "MIND-42" or bare number —
 * to its id, pinned to the project. An identifier prefix that does not match
 * the project key is an explicit error (protects against copy-pasting from
 * another project).
 *
 * Shared by the MCP (`lib/server/mcp/tool-helpers.ts`, which wraps it for its
 * codes error) and the code agent's tools ticket, where the model passes
 * indifferently one of the three formats.
 */
export async function resolveIssueRef(
  db: SupabaseClient,
  scope: { projectId: string; projectKey: string },
  ref: unknown
): Promise<
  { issue: ResolvedIssueRef } | { error: string; code: IssueRefErrorCode }
> {
  const raw = typeof ref === "string" ? ref.trim() : "";
  if (!raw) {
    return {
      code: "invalid_params",
      error:
        "issue is required — pass a UUID, an identifier like 'MIND-42', or a bare issue number.",
    };
  }

  let query = db.from("issues").select("id, number").eq("project_id", scope.projectId).is("deleted_at", null);

  const identifierMatch = raw.match(IDENTIFIER_RE);
  if (UUID_RE.test(raw)) {
    query = query.eq("id", raw);
  } else if (identifierMatch) {
    if (identifierMatch[1].toUpperCase() !== scope.projectKey.toUpperCase()) {
      return {
        code: "issue_not_found",
        error: `Identifier prefix '${identifierMatch[1]}' doesn't match this project's key '${scope.projectKey}'.`,
      };
    }
    query = query.eq("number", Number(identifierMatch[2]));
  } else if (/^\d+$/.test(raw)) {
    query = query.eq("number", Number(raw));
  } else {
    return {
      code: "invalid_params",
      error: `'${raw}' is not a valid issue reference — pass a UUID, '${scope.projectKey}-<number>', or a bare number.`,
    };
  }

  const { data, error } = await query.maybeSingle();
  if (error) return { code: "database_error", error: error.message };
  if (!data) {
    return {
      code: "issue_not_found",
      error: `Issue '${raw}' not found in this project.`,
    };
  }
  return {
    issue: {
      id: data.id as string,
      number: data.number as number,
      identifier: issueIdentifier(scope.projectKey, data.number as number),
    },
  };
}

/** A project an identifier's key could name, when several share that key. */
export interface IssueProjectCandidate {
  project_id: string;
  name: string;
  key: string;
}

export type LocatedIssueProject =
  | { projectId: string }
  | {
      code: IssueRefErrorCode | "project_required" | "ambiguous_issue_ref";
      error: string;
      candidates?: IssueProjectCandidate[];
    };

/**
 * Finds the project an issue reference names, among the projects `userId`
 * can open (MIN-952), so a caller holding only "MIN-42" or an issue UUID
 * needs no project id. A UUID names its issue's project; an identifier names
 * the visible project with that key (keys are not unique, so two visible
 * projects sharing it make the reference ambiguous); a bare number names no
 * project at all. An issue or a key outside the user's projects answers like
 * a missing issue, so the lookup never reveals what the user cannot see.
 *
 * It only locates: the caller still resolves the reference in that project
 * and checks the role there, exactly as with an explicit project id. With
 * `within`, for a connection limited to one project, the others are not even
 * named as candidates (MIN-1275).
 */
export async function locateIssueProject(
  db: SupabaseClient,
  userId: string,
  ref: unknown,
  within: string | null = null,
): Promise<LocatedIssueProject> {
  const raw = typeof ref === "string" ? ref.trim() : "";
  if (!raw) {
    return {
      code: "invalid_params",
      error: "issue is required — pass a UUID, an identifier like 'MIND-42', or a bare issue number.",
    };
  }
  if (/^\d+$/.test(raw)) {
    return {
      code: "project_required",
      error: `A bare issue number ('${raw}') names no project: pass project_id, or the full identifier (KEY-${raw}).`,
    };
  }

  const identifier = raw.match(IDENTIFIER_RE);
  if (!UUID_RE.test(raw) && !identifier) {
    return {
      code: "invalid_params",
      error: `'${raw}' is not a valid issue reference — pass a UUID, an identifier like 'MIND-42', or a bare number with project_id.`,
    };
  }

  const { data: memberships, error: memberError } = await db
    .from("project_members")
    .select("project_id")
    .eq("user_id", userId);
  if (memberError) return { code: "database_error", error: memberError.message };
  const memberIds = (memberships ?? []).map((m) => m.project_id as string);
  const visibleProjects = (columns: string) => {
    const all = db.from("projects").select(columns).is("deleted_at", null);
    const query = within ? all.eq("id", within) : all;
    return memberIds.length
      ? query.or(`owner_id.eq.${userId},id.in.(${memberIds.join(",")})`)
      : query.eq("owner_id", userId);
  };
  const notFound = {
    code: "issue_not_found" as const,
    error: `Issue '${raw}' not found in any project you can access.`,
  };

  if (identifier) {
    // Keys are letters only (IDENTIFIER_RE), so ilike matches them exactly,
    // case aside, with no wildcard to escape.
    const { data, error } = await visibleProjects(
      "id, name, key, owner_id, encrypted_content, encryption_version",
    ).ilike("key", identifier[1]);
    if (error) return { code: "database_error", error: error.message };
    let projects = (data ?? []) as unknown as Array<Record<string, unknown>>;
    if (projects.length === 0) return notFound;
    if (projects.length > 1) {
      // A shared key is ambiguous only among the projects that hold the issue.
      const { data: holders, error: holderError } = await db
        .from("issues")
        .select("project_id")
        .in("project_id", projects.map((p) => p.id as string))
        .eq("number", Number(identifier[2]))
        .is("deleted_at", null);
      if (holderError) return { code: "database_error", error: holderError.message };
      const holding = new Set((holders ?? []).map((row) => row.project_id as string));
      projects = projects.filter((p) => holding.has(p.id as string));
      if (projects.length === 0) return notFound;
    }
    if (projects.length > 1) {
      const candidates = await Promise.all(projects.map(async (p) => ({
        project_id: p.id as string,
        name: await decodeProjectName(p, userId),
        key: p.key as string,
      })));
      return {
        code: "ambiguous_issue_ref",
        error: `Several of your projects use the key '${identifier[1].toUpperCase()}': pass project_id to say which one.`,
        candidates,
      };
    }
    return { projectId: projects[0].id as string };
  }

  const { data: issue, error: issueError } = await db
    .from("issues")
    .select("project_id")
    .eq("id", raw)
    .is("deleted_at", null)
    .maybeSingle();
  if (issueError) return { code: "database_error", error: issueError.message };
  if (!issue) return notFound;
  const { data: project, error: projectError } = await visibleProjects("id")
    .eq("id", issue.project_id as string)
    .maybeSingle();
  if (projectError) return { code: "database_error", error: projectError.message };
  return project ? { projectId: issue.project_id as string } : notFound;
}

export async function resolveObjectiveRef(
  db: SupabaseClient,
  scope: { projectId: string },
  ref: unknown
): Promise<
  | {
      objective: {
        id: string;
        name: string;
        status: string;
        lead_user_id: string | null;
      };
    }
  | { error: string; code: IssueRefErrorCode }
> {
  const reference = typeof ref === "string" ? ref.trim() : "";
  const byName = /^obj:/i.test(reference);
  const raw = byName ? reference.slice(4) : reference;
  if (!raw) {
    return {
      code: "invalid_params",
      error: "objective is required — pass its UUID, or 'obj:<name>'.",
    };
  }

  const query = () => objectiveStore(db)
    .select("id, name, status, lead_user_id")
    .is("deleted_at", null)
    .eq("project_id", scope.projectId);
  let row: Record<string, unknown> | null = null;
  if (!byName && UUID_RE.test(raw)) {
    const { data, error } = await query().eq("id", raw).maybeSingle();
    if (error) return { code: "database_error", error: error.message };
    row = data;
  } else {
    const matches: Array<Record<string, unknown>> = [];
    const pageSize = 200;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await query()
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) return { code: "database_error", error: error.message };
      matches.push(...(data ?? []).filter(
        (candidate) => candidate.name.toLowerCase() === raw.toLowerCase()
      ));
      if (matches.length > 1) {
        return {
          code: "invalid_params",
          error: `Several objectives are named '${raw}' — pass an objective UUID instead.`,
        };
      }
      if ((data ?? []).length < pageSize) break;
    }
    row = matches[0] ?? null;
  }
  if (!row) {
    return {
      code: "issue_not_found",
      error: `Objective '${raw}' not found in this project.`,
    };
  }
  return {
    objective: {
      id: row.id as string,
      name: row.name as string,
      status: row.status as string,
      lead_user_id: (row.lead_user_id as string | null) ?? null,
    },
  };
}

/** One relation of a ticket or an objective, resolved to that entity's
    perspective and hydrated with the other end (MIN-513). */
export interface ResolvedIssueEndRelation {
  relation: IssueRelationType;
  /** The entity the relation was resolved FROM. */
  entityId: string;
  kind: "issue";
  other: {
    id: string;
    identifier: string;
    title: string;
    status: string;
  };
}

export interface ResolvedObjectiveEndRelation {
  relation: IssueRelationType;
  entityId: string;
  kind: "objective";
  other: {
    id: string;
    name: string;
    status: string;
    lead_user_id: string | null;
  };
}

export type ResolvedEntityRelation =
  | ResolvedIssueEndRelation
  | ResolvedObjectiveEndRelation;

/**
 * Every relation touching `entityId` — an issue OR an objective (MIN-513) —
 * resolved to that entity's perspective and hydrated with the other end: an
 * issue end carries identifier/title/status, an objective end carries
 * name/status/lead. Trashed ends are dropped (they no longer constrain); the
 * other end's status tells the reader whether a blocking edge still holds.
 */
export async function resolveEntityRelations(
  db: SupabaseClient,
  scope: { projectId: string; projectKey: string },
  entityId: string
): Promise<ResolvedEntityRelation[]> {
  const { data: relationRows } = await db
    .from("issue_relations")
    .select("id, source_id, source_type, target_id, target_type, type")
    .eq("project_id", scope.projectId)
    .or(`source_id.eq.${entityId},target_id.eq.${entityId}`);
  const resolved = resolveRelations(
    entityId,
    (relationRows ?? []) as unknown as IssueRelation[]
  );

  const issueIds = resolved
    .filter((r) => r.otherType !== "objective")
    .map((r) => r.otherId);
  const objectiveIds = resolved
    .filter((r) => r.otherType === "objective")
    .map((r) => r.otherId);
  const [relatedIssues, relatedObjectives] = await Promise.all([
    issueIds.length
      ? db
          .from("issues")
          .select("*")
          .is("deleted_at", null)
          .eq("project_id", scope.projectId)
          .in("id", [...new Set(issueIds)])
      : Promise.resolve({ data: [] }),
    objectiveIds.length
      ? objectiveStore(db)
          .select("id, name, status, lead_user_id")
          .is("deleted_at", null)
          .eq("project_id", scope.projectId)
          .in("id", [...new Set(objectiveIds)])
      : Promise.resolve({ data: [] }),
  ]);
  const decodedIssues = await Promise.all(((relatedIssues.data ?? []) as Array<Record<string, unknown>>)
    .map((row) => decodeIssue(row)));
  const issueMap = new Map(
    decodedIssues.map((o) => [
      o.id as string,
      o,
    ])
  );
  const objectiveMap = new Map(
    ((relatedObjectives.data ?? []) as Array<Record<string, unknown>>).map(
      (o) => [o.id as string, o]
    )
  );

  const out: ResolvedEntityRelation[] = [];
  for (const r of resolved) {
    if (r.otherType === "objective") {
      const other = objectiveMap.get(r.otherId);
      if (!other) continue;
      out.push({
        relation: r.relation,
        entityId,
        kind: "objective",
        other: {
          id: other.id as string,
          name: other.name as string,
          status: other.status as string,
          lead_user_id: (other.lead_user_id as string | null) ?? null,
        },
      });
    } else {
      const other = issueMap.get(r.otherId);
      if (!other) continue;
      out.push({
        relation: r.relation,
        entityId,
        kind: "issue",
        other: {
          id: other.id as string,
          identifier: issueIdentifier(scope.projectKey, other.number as number),
          title: other.title as string,
          status: other.status as string,
        },
      });
    }
  }
  return out;
}

export async function listIssues(
  ctx: ReadContext,
  args: Record<string, unknown>
): Promise<
  | { issues: Array<Record<string, unknown>>; has_more: boolean }
  | { error: string }
> {
  const limit = Math.min(
    Math.max(typeof args.limit === "number" ? Math.floor(args.limit) : 50, 1),
    200
  );
  const offset =
    typeof args.offset === "number" && args.offset > 0 ? Math.floor(args.offset) : 0;
  const withDescription = args.include_description === true;

  let query = ctx.db
    .from("issues")
    .select("*, issue_categories(category_id)")
    .is("deleted_at", null)
    .eq("project_id", ctx.projectId)
    .order("updated_at", { ascending: false })
    // One more line than requested to know if there are any left (has_more).
    .range(offset, offset + limit);

  const statusFilter = Array.isArray(args.status)
    ? args.status.filter(isStatus)
    : [];
  if (statusFilter.length > 0) {
    query = query.in("status", statusFilter);
  } else if (args.include_done !== true) {
    query = query.not("status", "in", `(${CLOSED_STATUSES.join(",")})`);
  }

  if ("assignee_id" in args) {
    if (args.assignee_id === null) query = query.is("assignee_id", null);
    else if (typeof args.assignee_id === "string")
      query = query.eq("assignee_id", args.assignee_id);
  }
  if (typeof args.objective_id === "string") {
    query = query.eq("objective_id", args.objective_id);
  }
  if ("integration_id" in args) {
    // null = not created by an integration; a string = that integration.
    if (args.integration_id === null) query = query.is("integration_id", null);
    else if (typeof args.integration_id === "string")
      query = query.eq("integration_id", args.integration_id);
  }

  const { data, error } = await query;
  if (error) return { error: error.message };

  let rows = await Promise.all(((data ?? []) as Array<Record<string, unknown>>)
    .map((row) => decodeIssue(row, ctx.actorId ?? null)));
  const hasMore = rows.length > limit;
  rows = rows.slice(0, limit);
  // Category filter applies post-query (the N–N join can't be filtered inline
  // without dropping the other categories from the payload).
  if (typeof args.category_id === "string") {
    rows = rows.filter((row) =>
      (row.issue_categories as Array<{ category_id: string }> | undefined)?.some(
        (c) => c.category_id === args.category_id
      )
    );
  }

  return {
    issues: rows.map((row) => {
      const compact = compactIssue(row, ctx.projectKey);
      if (withDescription && typeof row.description === "string" && row.description) {
        compact.description =
          row.description.length > 200
            ? `${row.description.slice(0, 200)}…`
            : row.description;
      }
      return compact;
    }),
    has_more: hasMore,
  };
}

export async function searchIssues(
  ctx: ReadContext,
  args: Record<string, unknown>
): Promise<{ issues: Array<Record<string, unknown>> } | { error: string }> {
  const query = typeof args.query === "string" ? args.query.trim() : "";
  if (!query) return { error: "query is required." };
  const limit = Math.min(
    Math.max(typeof args.limit === "number" ? Math.floor(args.limit) : 20, 1),
    100
  );

  // Exact identifier ("KEY-42") or bare number lookup first.
  const identifierMatch = query.match(/^([a-zA-Z]{2,10})-(\d+)$/);
  const bareNumber = /^\d+$/.test(query) ? Number(query) : null;
  const number = identifierMatch ? Number(identifierMatch[2]) : bareNumber;
  if (number !== null && Number.isFinite(number)) {
    const { data } = await ctx.db
      .from("issues")
      .select("*, issue_categories(category_id)")
      .is("deleted_at", null)
      .eq("project_id", ctx.projectId)
      .eq("number", number)
      .maybeSingle();
    if (data) {
      return {
        issues: [compactIssue(await decodeIssue(data as Record<string, unknown>, ctx.actorId ?? null), ctx.projectKey)],
      };
    }
  }

  // Collect a wider pool than `limit`, so the status order below (MIN-726:
  // work under way first, triage and closed issues last) is not decided by
  // recency alone; recency still orders issues within a tier.
  const pool = Math.min(limit * 2, 200);
  let matches: Array<Record<string, unknown>> = [];
  const needle = query.toLocaleLowerCase();
  for (let offset = 0; matches.length < pool; offset += 200) {
    const { data, error } = await ctx.db.from("issues")
      .select("*, issue_categories(category_id)")
      .is("deleted_at", null).eq("project_id", ctx.projectId)
      .order("updated_at", { ascending: false }).order("id", { ascending: true })
      .range(offset, offset + 199);
    if (error) return { error: error.message };
    const page = data ?? [];
    for (const stored of page) {
      const row = await decodeIssue(stored as Record<string, unknown>, ctx.actorId ?? null);
      if (String(row.title).toLocaleLowerCase().includes(needle) ||
          String(row.description ?? "").toLocaleLowerCase().includes(needle)) {
        matches.push(compactIssue(row, ctx.projectKey));
        if (matches.length === pool) break;
      }
    }
    if (page.length < 200) break;
  }
  matches = orderIssuesForSearch(matches, (issue) => issue.status as string | undefined).slice(0, limit);

  // Hybrid search (MIN-718): lexical matches stay first, and an exact
  // identifier never reaches this point. Issues found by meaning fill the
  // remaining slots, read through the same client and project filter, and
  // say how they were found. No actor (an integration), no query vector.
  if (matches.length < limit && ctx.actorId) {
    const semantic = await searchIssuesSemantically({
      userId: ctx.actorId,
      query,
      projectIds: [ctx.projectId],
      limit,
      service: ctx.service,
    });
    const known = new Set(matches.map((issue) => issue.id));
    const ids = semantic.hits.map((hit) => hit.id).filter((id) => !known.has(id));
    if (ids.length > 0) {
      const { data } = await ctx.db.from("issues")
        .select("*, issue_categories(category_id)")
        .is("deleted_at", null).eq("project_id", ctx.projectId)
        .in("id", ids);
      const byId = new Map(((data ?? []) as Record<string, unknown>[]).map((row) => [row.id as string, row]));
      const semanticMatches: Array<Record<string, unknown>> = [];
      for (const id of ids) {
        const stored = byId.get(id);
        if (!stored) continue;
        const row = await decodeIssue(stored, ctx.actorId ?? null);
        semanticMatches.push({ ...compactIssue(row, ctx.projectKey), match: "semantic" });
      }
      // Meaning matches stay after the text ones, in the same status order.
      matches.push(
        ...orderIssuesForSearch(semanticMatches, (issue) => issue.status as string | undefined)
          .slice(0, limit - matches.length),
      );
    }
  }
  return { issues: matches };
}

/** Fields of an issue that get_issue lists beside the one it reads (its
 *  sub-issues, its duplicate target): enough to name and triage it, without
 *  its text. */
const LINKED_ISSUE_FIELDS = [
  "id",
  "identifier",
  "number",
  "title",
  "status",
  "priority",
  "effort",
  "assignee_id",
  "due_date",
  "objective_id",
  "completed_at",
] as const;

export function linkedIssueSummary(
  issue: Record<string, unknown>,
): Record<string, unknown> {
  const summary: Record<string, unknown> = {};
  for (const field of LINKED_ISSUE_FIELDS) {
    if (field in issue) summary[field] = issue[field];
  }
  const plan = parsePlan(typeof issue.plan === "string" ? issue.plan : null);
  if (plan.tasks.length > 0) summary.plan_progress = plan.progress;
  return summary;
}

export interface IssueDetail {
  issue: Record<string, unknown>;
  comments: Array<Record<string, unknown>>;
  sub_issues: Array<Record<string, unknown>>;
  duplicate_of?: Record<string, unknown>;
  relations: Array<Record<string, unknown>>;
  /**
 * The board feedback this ticket implements (MIN-196) — absent when there
 * isn't there.
 *
 * It's the REQUEST behind the work, and it's often the only thing that says why it's requested: an agent reading "add a filter by
 * date" without knowing that three people requested it to find their
 * exports of the month builds the wrong filter. We only put here what
 * decide to go see; `get_feedback` opens the return and its conversation.
 */
  linked_feedback?: IssueLinkedFeedback[];
  /** Provider-specific fields preserved by the GitHub issue synchronization. */
  github_metadata?: Record<string, unknown>;
  /**
   * The commits and branches that name this issue (MIN-1037), pull request
   * commits included: an agent has no panel to see them in, and without them
   * reads a closed issue as untouched (MIN-1067). Absent when there are none.
   */
  code_work?: IssueCodeWorkView;
}

export interface IssueCodeWorkView {
  /** The most recent commits, newest first. */
  commits: Array<{
    sha: string;
    title: string | null;
    url: string | null;
    committed_at: string | null;
    authors: string[];
    on_default_branch: boolean;
    /** The message completes the issue (`Fixes KEY-42`). */
    closes: boolean;
    /** A pull request carries it: minddy_get_pull_request reads that one. */
    in_pull_request: boolean;
  }>;
  /** How many commits name the issue, listed or not. */
  commit_count: number;
  branches: Array<{ name: string; url: string | null; pushed_at: string }>;
}

/** Commits listed in an issue read; `commit_count` says how many there are. */
const ISSUE_READ_COMMIT_LIMIT = 30;

/**
 * The code work of an issue, for a reader. Best effort: the issue reads
 * without it rather than failing on a forge-side table.
 */
export async function readIssueCodeWork(
  ctx: ReadContext,
  issue: { id: string; projectId: string },
): Promise<IssueCodeWorkView | null> {
  try {
    const work = await listIssueCodeWork(ctx.db, issue, {
      pullRequestCommits: true, limit: ISSUE_READ_COMMIT_LIMIT,
    });
    if (work.commitCount === 0 && work.branches.length === 0) return null;
    return {
      commits: work.commits.map((commit) => ({
        sha: commit.sha,
        title: commit.title,
        url: commit.url,
        committed_at: commit.committedAt,
        authors: commit.authors.flatMap((author) => {
          const label = author.name ?? author.login;
          if (!label) return [];
          return [author.login && author.login !== label ? `${label} (@${author.login})` : label];
        }),
        on_default_branch: commit.onDefaultBranch,
        closes: commit.closes,
        in_pull_request: commit.inPullRequest,
      })),
      commit_count: work.commitCount,
      branches: work.branches.map((branch) => ({
        name: branch.name, url: branch.url, pushed_at: branch.pushedAt,
      })),
    };
  } catch {
    console.error("[issue-reads] code work read failed");
    return null;
  }
}

export async function getIssue(
  ctx: ReadContext,
  args: Record<string, unknown>
): Promise<IssueDetail | { error: string }> {
  let issueQuery = ctx.db
    .from("issues")
    .select("*, issue_categories(category_id)")
    .is("deleted_at", null)
    .eq("project_id", ctx.projectId);
  if (typeof args.issue_id === "string") {
    issueQuery = issueQuery.eq("id", args.issue_id);
  } else if (typeof args.number === "number") {
    issueQuery = issueQuery.eq("number", args.number);
  } else {
    return { error: "Pass issue_id or number." };
  }
  const { data: storedIssue, error } = await issueQuery.maybeSingle();
  if (error) return { error: error.message };
  if (!storedIssue) return { error: "Issue not found in this project." };
  const issue = await decodeIssue(storedIssue as Record<string, unknown>, ctx.actorId ?? null);

  const [
    { data: comments, error: commentsError },
    { data: subIssues },
    { data: attachmentRows },
    { data: githubMetadata, error: githubMetadataError },
    { data: githubCommentSyncs, error: githubCommentSyncError },
  ] =
    await Promise.all([
      commentStore(ctx.db, "comments", ctx.actorId ?? null)
        .select(
          "id, author_id, body, parent_id, via_assistant, via_mcp, api_key_id, created_at"
        )
        .eq("issue_id", issue.id)
        .order("created_at", { ascending: true }),
      ctx.db
        .from("issues")
        .select("*")
        .is("deleted_at", null)
        .eq("parent_id", issue.id)
        .eq("project_id", ctx.projectId)
        .order("number", { ascending: true }),
      // Resource metadata (MIN-24, MIN-184, MIN-275): comment_id null = on the
      // issue itself. A file's contents stay behind the app's signed-URL door —
      // agents only see names/types/sizes here; a link carries its url outright,
      // a page its id and its LIVE title (the join, so a rename shows).
      ctx.db
        .from("attachments")
        .select(
          "id, project_id, comment_id, kind, url, page_id, file_name, mime_type, size_bytes, page:pages(id, project_id, title, deleted_at, encrypted_content, encryption_version)"
        )
        .eq("issue_id", issue.id)
        .order("created_at", { ascending: true }),
      (async () => {
        const first = await ctx.db.from("github_issue_sync_metadata")
          .select("issue_id,github_node_id,author_login,author_association,state_reason,locked,active_lock_reason,milestone,created_at_remote,updated_at_remote,closed_at_remote,closed_by_login,metadata,synced_at,content_ciphertext,content_encryption_version")
          .eq("issue_id", issue.id).maybeSingle();
        return legacyGithubIssueMetadataSchema(first.error)
          ? ctx.db.from("github_issue_sync_metadata")
              .select("issue_id,github_node_id,author_login,author_association,state_reason,locked,active_lock_reason,milestone,created_at_remote,updated_at_remote,closed_at_remote,closed_by_login,metadata,synced_at")
              .eq("issue_id", issue.id).maybeSingle()
          : first;
      })(),
      (async () => {
        const first = await ctx.db.from("github_issue_comment_syncs")
          .select("issue_id,remote_comment_id,comment_id,provider,pull_request_id,thread_key,author_login,author_association,html_url,html_url_encryption_version,created_at_remote,updated_at_remote,deleted_at_remote")
          .eq("issue_id", issue.id);
        return legacyGithubCommentUrlSchema(first.error)
          ? ctx.db.from("github_issue_comment_syncs")
              .select("issue_id,remote_comment_id,comment_id,provider,pull_request_id,thread_key,author_login,author_association,html_url,created_at_remote,updated_at_remote,deleted_at_remote")
              .eq("issue_id", issue.id)
          : first;
      })(),
    ]);

  if (commentsError) return { error: "Unable to read issue comments." };
  if (githubMetadataError || githubCommentSyncError) {
    return { error: "Unable to read issue forge metadata." };
  }
  const decodedSubIssues = await Promise.all(((subIssues ?? []) as Array<Record<string, unknown>>)
    .map((row) => decodeIssue(row, ctx.actorId ?? null)));
  const resourcesByComment = new Map<string | null, Record<string, unknown>[]>();
  for (const stored of attachmentRows ?? []) {
    const row = await decodeAttachmentRow("attachments", stored, ctx.actorId ?? null);
    const key = (row.comment_id as string | null) ?? null;
    const list = resourcesByComment.get(key) ?? [];
    list.push(resourceSummary(row));
    resourcesByComment.set(key, list);
  }

  // Resolve author display names (auth admin — best effort). MCP comments are
  // attributed to their acting API key (agent), not the key's owner.
  const authorIds = (comments ?? []).map((c) => c.author_id as string);
  const [users, keyActors, decodedGithubComments] = await Promise.all([
    fetchAuthUsersById(ctx.service, authorIds),
    resolveApiKeyActors((comments ?? []).map((c) => c.api_key_id as string | null)),
    Promise.all((githubCommentSyncs ?? []).map((row) =>
      decodeGithubCommentUrl(issue.project_id as string, row, ctx.actorId ?? null))),
  ]);
  const githubCommentById = new Map(
    decodedGithubComments.map((row) => [(row as Record<string, unknown>).comment_id as string, row]),
  );
  const commentRows = (comments ?? []).map((c) => {
    const githubComment = githubCommentById.get(c.id as string);
    const named = toNamed(users.get(c.author_id as string));
    const author = githubComment?.author_login
      ? `${githubComment.provider === "gitlab" ? "GitLab" : "GitHub"} @${githubComment.author_login}`
      : c.via_assistant
      ? "Numo"
      : c.via_mcp
        ? `${keyActors.get(c.api_key_id as string)?.name ?? "Agent"} (mcp)`
        : displayName(named, "User");
    const commentResources = resourcesByComment.get(c.id as string);
    return {
      id: c.id,
      author,
      body: c.body,
      parent_id: c.parent_id,
      created_at: c.created_at,
      ...(githubComment
        ? {
            github: {
              // Which forge, and the pull request a mirrored PR comment came
              // from (MIN-802): agents can answer it there.
              provider: githubComment.provider === "gitlab" ? "gitlab" : "github",
              ...(githubComment.pull_request_id
                ? { pull_request_id: githubComment.pull_request_id }
                : {}),
              author_association: githubComment.author_association,
              url: githubComment.html_url,
              created_at: githubComment.created_at_remote,
              updated_at: githubComment.updated_at_remote,
              deleted_at: githubComment.deleted_at_remote,
            },
          }
        : {}),
      ...(commentResources ? { resources: commentResources } : {}),
    };
  });

  let duplicateOf: Record<string, unknown> | null = null;
  if (issue.duplicate_of_id) {
    // `.eq("project_id")` mandatory (MIN-339): the MCP reads with the key
    // service, donc RIEN d'autre ne borne cette jointure — un `duplicate_of_id`
    // pointing elsewhere (line before the writing guard) would bring out the
    // title of a ticket from another tenant. And the identifier composed just
    // afterwards with the key of THIS project would be wrong on top of that.
    const { data } = await ctx.db
      .from("issues")
      .select("*")
      .is("deleted_at", null)
      .eq("id", issue.duplicate_of_id)
      .eq("project_id", ctx.projectId)
      .maybeSingle();
    if (data) {
      const decoded = await decodeIssue(data as Record<string, unknown>, ctx.actorId ?? null);
      duplicateOf = {
        ...decoded,
        identifier: issueIdentifier(ctx.projectKey, decoded.number as number),
      };
    }
  }

  // Relations (MIN-25, extended to objectives in MIN-513): rows touching this
  // issue, resolved to its perspective and hydrated with the other end.
  const relations = await resolveEntityRelations(
    ctx.service,
    { projectId: ctx.projectId, projectKey: ctx.projectKey },
    issue.id as string
  );
  // The MCP shape keeps its historical keys for issue ends; objective ends
  // carry `objective_id` / `name` / `lead_user_id` instead.
  const relationList = relations.map((r) =>
    r.kind === "objective"
      ? {
          relation: r.relation,
          issue_id: null,
          objective_id: r.other.id,
          identifier: null,
          title: null,
          name: r.other.name,
          status: r.other.status,
          lead_user_id: r.other.lead_user_id,
        }
      : {
          relation: r.relation,
          issue_id: r.other.id,
          objective_id: null,
          identifier: r.other.identifier,
          title: r.other.title,
          status: r.other.status,
        }
  );

  // The returns that this ticket implements (MIN-196). Read by `ctx.service` and
  // not by `ctx.db`: `feedback_posts` is RLS deny-all, and the client of
  // Numo session would not return an error but an EMPTY list — the
  // the most costly silence, since it reads “this ticket does not come from nowhere
  // leaves”. Access to the project is already proven by reading the ticket.
  const [linkedFeedback, codeWork] = await Promise.all([
    listFeedbackForIssue(ctx.projectId, issue.id as string),
    readIssueCodeWork(ctx, { id: issue.id as string, projectId: ctx.projectId }),
  ]);

  const categories = (issue.issue_categories ?? []) as Array<{
    category_id: string;
  }>;
  const { issue_categories: _junction, ...issueFields } = issue as Record<
    string,
    unknown
  >;

  return {
    issue: {
      ...issueFields,
      identifier: issueIdentifier(ctx.projectKey, issue.number as number),
      category_ids: categories.map((c) => c.category_id),
      resources: resourcesByComment.get(null) ?? [],
    },
    comments: commentRows,
    sub_issues: decodedSubIssues.map((s) => ({
      ...s,
      identifier: issueIdentifier(ctx.projectKey, s.number as number),
    })),
    relations: relationList,
    ...(duplicateOf ? { duplicate_of: duplicateOf } : {}),
    ...(linkedFeedback.length > 0 ? { linked_feedback: linkedFeedback } : {}),
    ...(codeWork ? { code_work: codeWork } : {}),
    ...(githubMetadata ? { github_metadata: await decodeGithubIssueMetadata(
      issue.project_id as string, githubMetadata as unknown as {
        issue_id: string; metadata: Record<string, unknown>; milestone: unknown | null;
        content_ciphertext?: string | null; content_encryption_version?: number },
      ctx.actorId ?? null) } : {}),
  };
}

export async function listMembers(
  ctx: ReadContext,
  ownerId: string
): Promise<{ members: Array<Record<string, unknown>> } | { error: string }> {
  const { data: memberRows, error } = await ctx.service
    .from("project_members")
    .select("user_id, role")
    .eq("project_id", ctx.projectId);
  if (error) return { error: error.message };

  const ids = [ownerId, ...(memberRows ?? []).map((m) => m.user_id as string)];
  const users = await fetchAuthUsersById(ctx.service, ids);
  // The stored role (MIN-693): readers are listed (they can be mentioned)
  // but callers choosing an assignee or lead must skip them.
  const roles = new Map((memberRows ?? []).map((m) =>
    [m.user_id as string, memberRoleFromRow(m.role)] as const));

  const members = ids.map((id) => {
    const named = toNamed(users.get(id));
    return {
      user_id: id,
      name: displayName(named, "User"),
      role: resolveProjectRole(id, ownerId, roles.get(id)),
    };
  });

  return { members };
}
