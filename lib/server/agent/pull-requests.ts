import { shortCodeRange } from "@/lib/app-urls";
import { issueStore } from "@/lib/server/issue-store";
import "server-only";
import { afterOrNow } from "@/lib/server/after-safe";

import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

import { getServiceClient } from "@/lib/supabase-service";
import { decodeProjectName } from "@/lib/server/project-content";
import { isRepoProviderId, prIdentifier, type RepoProviderId } from "@/lib/repo-providers";
import { forgeFor } from "./forge";
import { issueRefFromPr, parseIssueRef } from "./pr-ingest-core";
import { broadcastPrChangedByNumber } from "./pr-live";
import {
  prStateFromRef,
  type PullRequestLinkedIssue,
  type PullRequestRef,
  type PullRequestState,
} from "@/lib/pull-request-contract";
import { decodePullRequestUrlRow, encodePullRequestUrl,
  shouldEncryptPullRequestUrl } from "./pull-request-url-content";
import { decodePullRequestContentRow, encodePullRequestContent,
  PR_CONTENT_FIELDS, shouldEncryptPullRequestContent } from "./pull-request-content";
import { createRepositoryNameDecoder, decodeRepositoryName, repositoryStorageName } from
  "@/lib/server/git/repository-name-content";

/**
 * Data access from table `pull_requests` (MIN-143) — the passage point
 * UNIQUE, in service key: ingestion is server (webhooks + scans),
 * the table has no write policy.
 *
 * A PR is identified by `(provider, repo_full_name, number)`: it is a fact
 * of the REPOSITORY, not of a project. Access is resolved on READ, by joining
 * `project_git_links` — two projects that link the same repository see the same
 * line.
 */

export interface PullRequestRow {
  id: string;
  provider: string;
  repo_full_name: string;
  number: number;
  url: string | null;
  title: string | null;
  state: PullRequestState;
  author_login: string | null;
  author_avatar_url: string | null;
  head_branch: string | null;
  base_branch: string | null;
  head_sha: string | null;
  issue_id: string | null;
  opened_at: string | null;
  merged_at: string | null;
  updated_at: string;
  synced_at: string;
}

/** Columns served everywhere (the table has nothing else to hide). */
const PR_COLUMNS =
  "id, provider, repo_full_name, number, url, title, state, author_login, author_avatar_url, " +
  "head_branch, base_branch, head_sha, issue_id, opened_at, merged_at, updated_at, synced_at";

/** Provider stored → known id, with GitHub fallback (same contract as `getRepoProvider`). */
export function rowProvider(row: { provider: string }): RepoProviderId {
  return isRepoProviderId(row.provider) ? row.provider : "github";
}

export interface PullRequestUpsert {
  provider: RepoProviderId;
  repoFullName: string;
  number: number;
  state: PullRequestState;
  url?: string | null;
  title?: string | null;
  authorLogin?: string | null;
  authorAvatarUrl?: string | null;
  headBranch?: string | null;
  baseBranch?: string | null;
  headSha?: string | null;
  openedAt?: string | null;
  mergedAt?: string | null;
  /** Last update CHEZ LA FORGE — sorting the list (default: now). */
  updatedAt?: string | null;
  /**
   * Attachment to the ticket. `undefined` = DO NOT TOUCH: a webhook that does not resolve the ticket must not delete an already established attachment (by
   * a run, or by a scan that had read a branch since deleted).
   */
  issueId?: string | null;
}

export interface PullRequestUpsertOutcome {
  row: PullRequestRow;
  /** False means an equal or newer forge observation was already stored. */
  applied: boolean;
}

/**
 * DB line of an upsert. A key ABSENT from the payload does not enter the PostgREST
 * `ON CONFLICT DO UPDATE SET`: `undefined` therefore means "I don't know", and `null` "it's empty". The distinction carries all the weight here,
 * because webhooks don't carry the same fields as the API: a
 * `merge_request` GitLab doesn't say who the author is, and overwriting the login read by
 * a previous scan would flash the list on each event.
 *
 * Only `provider` / `repo_full_name` / `number` (identity) and `state` * are mandatory — you don't update a PR without knowing what state it is in.
 */
function toRow(input: PullRequestUpsert, id?: string,
  encryptedUrl?: string | null,
  encryptedContent?: Record<string, string>): Record<string, unknown> {
  const row: Record<string, unknown> = {
    provider: input.provider,
    repo_full_name: input.repoFullName,
    number: input.number,
    state: input.state,
    // The forge gives its date on almost all paths; failing that, writing
    // IS the most recent event known from this PR.
    updated_at: input.updatedAt ?? new Date().toISOString(),
    synced_at: new Date().toISOString(),
  };
  if (id) row.id = id;
  const optional: Array<[string, unknown]> = [
    ["url", encryptedUrl === undefined ? input.url : encryptedUrl],
    ["title", input.title],
    ["author_login", input.authorLogin],
    ["author_avatar_url", input.authorAvatarUrl],
    ["head_branch", input.headBranch],
    ["base_branch", input.baseBranch],
    ["head_sha", input.headSha],
    ["opened_at", input.openedAt],
    ["merged_at", input.mergedAt],
    ["issue_id", input.issueId],
  ];
  for (const [column, value] of optional) {
    if (value !== undefined) row[column] = value;
  }
  Object.assign(row, encryptedContent);
  return row;
}

async function decodeStoredPr<T extends PullRequestRow>(row: T,
  decodeName = decodeRepositoryName): Promise<T> {
  const content = await decodePullRequestContentRow(
    await decodePullRequestUrlRow(row));
  return { ...content, repo_full_name: (await decodeName(
    row.provider,row.repo_full_name))! };
}

/**
 * Creates or updates ONE pull request. Returns the current row, or null if
 * the write failed (best-effort: ingestion should never drop a
 * webhook).
 */
export async function upsertPullRequestWithOutcome(
  input: PullRequestUpsert,
): Promise<PullRequestUpsertOutcome | null> {
  const service = getServiceClient();
  const storedName = await repositoryStorageName(input.provider,
    input.repoFullName,true,service);
  // Keep the observed timestamp stable across identity and association retries.
  const storedInput = { ...input, repoFullName: storedName,
    updatedAt: input.updatedAt ?? new Date().toISOString() };
  const content = { title: input.title, head_branch: input.headBranch,
    base_branch: input.baseBranch };
  const [encryptUrl, encryptContent] = await Promise.all([
    input.url != null && shouldEncryptPullRequestUrl(),
    Object.values(content).some((value) => value != null) &&
      shouldEncryptPullRequestContent(),
  ]);
  for (let attempt = 0; attempt < 2; attempt++) {
    let id: string | undefined;
    let url: string | null | undefined;
    const protectedFields: Record<string, string> = {};
    if (encryptUrl || encryptContent) {
      const existing = await service.from("pull_requests").select("id")
        .eq("provider", input.provider).eq("repo_full_name", storedName)
        .eq("number", input.number).maybeSingle();
      if (existing.error) throw new Error("Unable to resolve pull request URL identity");
      id = existing.data?.id ?? randomUUID();
      if (encryptUrl) url = await encodePullRequestUrl(id!, input.url!);
      if (encryptContent) {
        for (const column of PR_CONTENT_FIELDS) {
          const value = content[column];
          if (value != null) {
            protectedFields[column] = await encodePullRequestContent(id!,
              column, value);
          }
        }
      }
    }
    const { data, error } = await service.rpc("upsert_pull_request_monotonic", {
      p_values: toRow(storedInput, id, url, protectedFields),
    });
    if (attempt === 0 && (error?.code === "40001" ||
        error?.message.includes("pull_request_id_changed"))) {
      continue;
    }
    if (error) {
      console.error("[pull-requests] upsert_failed", error.code);
      return null;
    }
    const result = data as { row?: PullRequestRow; applied?: boolean } | null;
    return result?.row
      ? { row: await decodeStoredPr(result.row),
        applied: result.applied === true }
      : null;
  }
  return null;
}

export async function upsertPullRequest(
  input: PullRequestUpsert,
): Promise<PullRequestRow | null> {
  return (await upsertPullRequestWithOutcome(input))?.row ?? null;
}

/** Pull request par son id minddy (service client — l'appelant authentifie). */
export async function findPullRequest(
  prId: string,
): Promise<PullRequestRow | null> {
  const service = getServiceClient();
  const { data } = await service
    .from("pull_requests")
    .select(PR_COLUMNS)
    .eq("id", prId)
    .maybeSingle();
  return data ? decodeStoredPr(data as unknown as PullRequestRow) : null;
}

/**
 * Pull requests by id, each with the projects that link its repository: the
 * projects through which a reader may see it (`pull_requests_select`). Read
 * in service key for a mention's resolution, which applies that access.
 */
export async function findPullRequestsWithProjects(
  ids: readonly string[],
  service: SupabaseClient = getServiceClient(),
): Promise<Array<{ pullRequest: PullRequestRow; projectIds: string[] }>> {
  if (ids.length === 0) return [];
  const { data, error } = await service.from("pull_requests").select(PR_COLUMNS).in("id", [...ids]);
  if (error) throw new Error("Unable to read pull requests");
  const rows = (data ?? []) as unknown as PullRequestRow[];
  const repoKey = (provider: string, name: string) => `${provider}\0${name}`;
  const links = new Map<string, string[]>();
  const names = [...new Set(rows.map((row) => row.repo_full_name))];
  if (names.length) {
    const { data: linked, error: linkError } = await service.from("project_git_links")
      .select("project_id, provider, repo_full_name").in("repo_full_name", names);
    if (linkError) throw new Error("Unable to read repository links");
    for (const link of (linked ?? []) as Array<{ project_id: string; provider: string; repo_full_name: string }>) {
      const key = repoKey(link.provider, link.repo_full_name);
      links.set(key, [...(links.get(key) ?? []), link.project_id]);
    }
  }
  return Promise.all(rows.map(async (row) => ({
    projectIds: links.get(repoKey(row.provider, row.repo_full_name)) ?? [],
    pullRequest: await decodeStoredPr(row),
  })));
}

/** Pull requests by id as their forge writes them, `#12` or `!12`, with their state and head branch. */
export async function readPullRequestReferences(
  ids: readonly string[],
  service: SupabaseClient = getServiceClient(),
): Promise<Map<string, { reference: string; state: PullRequestState; branch: string | null }>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const { data, error } = await service.from("pull_requests").select("id, provider, number, state, head_branch").in("id", unique);
  if (error) throw new Error("Unable to read pull request references");
  const rows = (data ?? []) as Array<Pick<PullRequestRow, "id" | "provider" | "number" | "state" | "head_branch">>;
  return new Map(await Promise.all(rows.map(async (row) => [row.id, {
    reference: prIdentifier(rowProvider(row), row.number), state: row.state,
    branch: (await decodePullRequestContentRow(row)).head_branch ?? null,
  }] as const)));
}

/**
 * Pull requests whose id a URL short code prefixes (lib/app-urls.ts). Read in
 * service key: the caller keeps only those its user may see.
 */
export async function findPullRequestsByShortCode(
  code: string,
): Promise<PullRequestRow[]> {
  const range = shortCodeRange(code);
  if (!range) return [];
  const service = getServiceClient();
  const { data } = await service
    .from("pull_requests")
    .select(PR_COLUMNS)
    .gte("id", range.from)
    .lte("id", range.to)
    .limit(5);
  return Promise.all(((data ?? []) as unknown as PullRequestRow[]).map((row) => decodeStoredPr(row)));
}

/** Pull request by its natural key — the resolution run → PR of the facades. */
export async function findPullRequestByNumber(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  number: number;
}): Promise<PullRequestRow | null> {
  const service = getServiceClient();
  const storedName = await repositoryStorageName(opts.provider,
    opts.repoFullName,false,service);
  const { data } = await service
    .from("pull_requests")
    .select(PR_COLUMNS)
    .eq("provider", opts.provider)
    .eq("repo_full_name", storedName)
    .eq("number", opts.number)
    .maybeSingle();
  return data ? decodeStoredPr(data as unknown as PullRequestRow) : null;
}

/**
 * PR of a repository whose HEAD is this commit. Serves the direct CI (MIN-161):
 * a `status` GitHub event only carries an SHA, never a PR number, and the
 * `check_suite` only lists PRs whose base is in the same repository (the
 * forks are not there). The SHA is still there.
 *
 * Several possible lines: two open PRs can share a head (one
 * same branch proposed on two bases).
 */
export async function findPullRequestsByHeadSha(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  headSha: string;
}): Promise<PullRequestRow[]> {
  const service = getServiceClient();
  const storedName = await repositoryStorageName(opts.provider,
    opts.repoFullName,false,service);
  const { data } = await service
    .from("pull_requests")
    .select(PR_COLUMNS)
    .eq("provider", opts.provider)
    .eq("repo_full_name", storedName)
    .eq("head_sha", opts.headSha);
  return Promise.all(((data ?? []) as unknown as PullRequestRow[])
    .map((row) => decodeStoredPr(row)));
}

const LIVE_STATES: readonly PullRequestState[] = ["draft", "open"];

/** A live pull request's head branch, null when it names no branch of its own (a fork's `main` on `main`). */
function liveHeadBranch(
  row: Pick<PullRequestRow, "state" | "head_branch" | "base_branch">,
): string | null {
  return isLivePullRequest(row) && row.head_branch !== row.base_branch ? row.head_branch : null;
}

/** The live pull request whose head is this branch, the most recently updated one. */
export async function findPullRequestByHeadBranch(
  repo: RepoRef,
  branch: string,
): Promise<string | null> {
  const service = getServiceClient();
  const { data, error } = await service.from("pull_requests")
    .select("id, state, head_branch, base_branch, updated_at")
    .eq("provider", repo.provider)
    .eq("repo_full_name", await repositoryStorageName(repo.provider, repo.repoFullName, false, service))
    .in("state", LIVE_STATES)
    .order("updated_at", { ascending: false });
  if (error) throw new Error("Unable to read live pull requests");
  // Branch names are sealed per row: the match is made in memory.
  for (const row of (data ?? []) as Array<Pick<PullRequestRow, "id" | "state" | "head_branch" | "base_branch">>) {
    if (liveHeadBranch(await decodePullRequestContentRow(row)) === branch) return row.id;
  }
  return null;
}

/** A pull request as a conversation is matched with it: never by one whose head is its own base. */
export type PullRequestHead = Pick<PullRequestRow, "id" | "state" | "head_branch" | "base_branch" | "opened_at" | "merged_at">;

/** Pull requests read to match a conversation's branches, at most. */
const HEAD_MATCH_LIMIT = 500;

/**
 * The pull requests of a repository that are live, or were opened or merged
 * since `since`, most recently updated first: those whose head may be a branch
 * worked on since then (MIN-1307).
 */
export async function pullRequestHeadsSince(repo: RepoRef, since: string): Promise<PullRequestHead[]> {
  const service = getServiceClient();
  const { data, error } = await service.from("pull_requests")
    .select("id, state, head_branch, base_branch, opened_at, merged_at, updated_at")
    .eq("provider", repo.provider)
    .eq("repo_full_name", await repositoryStorageName(repo.provider, repo.repoFullName, false, service))
    // One touched before then can be neither, unless it is still live.
    .or(`state.in.(${LIVE_STATES.join(",")}),updated_at.gte.${since}`)
    .order("updated_at", { ascending: false }).limit(HEAD_MATCH_LIMIT);
  if (error) throw new Error("Unable to read pull requests");
  return Promise.all(((data ?? []) as unknown as PullRequestHead[]).map((row) => decodePullRequestContentRow(row)));
}

/** Those of these pull requests that are still open or in draft. */
export async function livePullRequestIds(ids: readonly string[]): Promise<Set<string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Set();
  const { data, error } = await getServiceClient().from("pull_requests")
    .select("id").in("id", unique).in("state", LIVE_STATES);
  if (error) throw new Error("Unable to read pull request states");
  return new Set(((data ?? []) as Array<{ id: string }>).map((row) => row.id));
}

export interface RepoRef {
  provider: RepoProviderId;
  repoFullName: string;
}

/** Connection line → repository, or null if it is incomplete (unknown provider,
 repository never chosen: the connection exists before the repository is designated). */
async function repoFromLink(data: unknown): Promise<RepoRef | null> {
  const row = data as {
    provider: string;
    repo_full_name: string | null;
  } | null;
  if (!row?.repo_full_name || !isRepoProviderId(row.provider)) return null;
  return { provider: row.provider,repoFullName:
    (await decodeRepositoryName(row.provider,row.repo_full_name))! };
}

/**
 * The repositories the project links, first linked first (MIN-1337). The
 * opposite, the projects that link one repository, is `projectsForRepo`.
 */
export async function reposForProject(projectId: string): Promise<RepoRef[]> {
  const { data, error } = await getServiceClient()
    .from("project_git_links")
    .select("provider, repo_full_name")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error("Unable to read the project's repositories");
  const repos = await Promise.all(((data ?? []) as unknown[]).map(repoFromLink));
  return repos.filter((repo) => repo !== null);
}

/** Whether a pull request is one of these repositories'. */
export function isPullRequestOf(pr: Pick<PullRequestRow, "provider" | "repo_full_name">,
  repo: RepoRef): boolean {
  return rowProvider(pr) === repo.provider &&
    pr.repo_full_name.toLowerCase() === repo.repoFullName.toLowerCase();
}

/** Atomically append an issue without replacing any existing association. */
export async function setPullRequestIssue(
  prId: string,
  issueId: string,
): Promise<
  | "linked"
  | "already"
  | "pr_already_linked"
  | "pr_not_found"
> {
  const service = getServiceClient();
  const { data, error } = await service.rpc(
    "link_pull_request_to_issue_atomic",
    {
      p_pr_id: prId,
      p_issue_id: issueId,
    },
  );
  if (error) {
    console.error("[pull-requests] issue_link_failed", error.code);
    return "pr_not_found";
  }
  return data as
    | "linked"
    | "already"
    | "pr_already_linked"
    | "pr_not_found";
}

/**
 * EVERY pull request linked to each of these issues, decoded, most recently
 * updated first — the copied issue prompts (MIN-719) list them all so the
 * agent can tell live work from history. The caller has already verified its
 * access to the issues. An issue without links is absent from the map.
 *
 * No filter on the origin: a human PR, one attached by convention and one Numo
 * opened are the same entity since MIN-143.
 */
export async function listPullRequestsForIssues(
  issueIds: readonly string[],
): Promise<Map<string, PullRequestRow[]>> {
  const byIssue = new Map<string, PullRequestRow[]>();
  if (issueIds.length === 0) return byIssue;
  const { data, error } = await getServiceClient()
    .from("pull_request_issues")
    .select(`issue_id, pull_request:pull_requests(${PR_COLUMNS})`)
    .in("issue_id", [...issueIds]);
  if (error) throw new Error(error.message);
  const links = (data ?? []) as unknown as {
    issue_id: string;
    pull_request: PullRequestRow | null;
  }[];
  const decoded = await Promise.all(links.flatMap((link) =>
    link.pull_request
      ? [decodeStoredPr(link.pull_request).then((pr) => ({ issueId: link.issue_id, pr }))]
      : []));
  for (const { issueId, pr } of decoded) {
    byIssue.set(issueId, [...(byIssue.get(issueId) ?? []), pr]);
  }
  for (const rows of byIssue.values()) {
    rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  return byIssue;
}

/** Whether this pull request is still under way (draft or open). */
export function isLivePullRequest(pr: Pick<PullRequestRow, "state">): boolean {
  return pr.state === "draft" || pr.state === "open";
}

/**
 * Among the pull requests of an issue, most recently updated first, the one a
 * reader means by default: the latest live one, otherwise the latest. An issue
 * can have several live ones (MIN-1227), so a caller that WRITES checks for
 * that ambiguity before using it.
 */
export function currentPullRequest(rows: readonly PullRequestRow[]): PullRequestRow | null {
  return rows.find(isLivePullRequest) ?? rows[0] ?? null;
}

// ── Rattachement au ticket ───────────────────────────────────────────────────

export interface RepoProject {
  id: string;
  key: string;
}

/** Projects (id + key) that link to this repository — the scope of valid references. */
export async function projectsForRepo(
  provider: RepoProviderId,
  repoFullName: string,
): Promise<RepoProject[]> {
  const service = getServiceClient();
  const storedName = await repositoryStorageName(provider, repoFullName, false, service);
  const { data } = await service
    .from("project_git_links")
    .select("project:projects(id, key, deleted_at)")
    .eq("provider", provider)
    .eq("repo_full_name", storedName);
  // Embedded to-one relationship: object at runtime, cast via unknown (see Supabase).
  // A project in the trash no longer receives pull requests (MIN-1106), as
  // `linkedProjects` already does for commits.
  return ((data ?? []) as unknown as Array<{
    project: (RepoProject & { deleted_at: string | null }) | null;
  }>)
    .map((r) => r.project)
    .filter((p): p is RepoProject & { deleted_at: null } => !!p && p.deleted_at == null)
    .map(({ id, key }) => ({ id, key }));
}

/**
 * Ticket that a PR declares to carry, resolved to id minddy — or null.
 *
 * Two steps: the CONVENTION says which identifier (`pr-ingest-core`, pure and
 * tested), the base says if it exists. A ticket in the trash counts as
 * non-existent: reattaching it would resurrect a PR that has already disappeared from the list.
 */
export async function resolveIssueForPr(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  branch?: string | null;
  title?: string | null;
  body?: string | null;
  /** Projects from the repository, when the caller already has them (scan: once and for all). */
  projects?: RepoProject[];
}): Promise<string | null> {
  const projects =
    opts.projects ?? (await projectsForRepo(opts.provider, opts.repoFullName));
  if (projects.length === 0) return null;
  const ref = issueRefFromPr({
    projectKeys: projects.map((p) => p.key),
    branch: opts.branch,
    title: opts.title,
    body: opts.body,
  });
  if (!ref) return null;
  const parsed = parseIssueRef(ref);
  if (!parsed) return null;
  // Keys are unique per owner only: two projects linking the repository may
  // share one. The convention then names no single ticket (MIN-1106).
  const matches = projects.filter((p) => p.key === parsed.key);
  if (matches.length !== 1) return null;
  const project = matches[0];

  const service = getServiceClient();
  const { data } = await issueStore(service).select("id")
    .eq("project_id", project.id)
    .eq("number", parsed.number)
    .is("deleted_at", null)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

// ── Scanning a repository ─────────────────────────── ───────────────────────────

/**
 * Replays, on A PR whose state has drifted, what the webhook would have done if it
 * had arrived (MIN-164): the status of every linked ticket is aligned.
 *
 * What we DO NOT replay: activity and notifications. We notice a state, we did
 * not see the gesture; writing “so and so merged” hours after the fact, without
 * knowing who or when, would say more than what we know.
 *
 * `applyForgePrToIssue` arrives by DYNAMIC import: `pr-activity` imports this
 * module (`findPullRequestByNumber`), and the static cycle would break the
 * evaluation order. Scanning is not a hot path — it only serves the catch-up.
 */
async function reconcileDriftedPr(
  provider: RepoProviderId,
  repoFullName: string,
  number: number,
  state: PullRequestState,
): Promise<void> {
  try {
    const linkedPr = await findPullRequestByNumber({ provider, repoFullName, number });
    const { applyForgePrToIssue } = await import("./pr-activity");
    await applyForgePrToIssue({
      provider,
      repoFullName,
      prNumber: number,
      prState: linkedPr?.state ?? state,
      actionType: null,
      accountId: null,
      login: null,
    });
  } catch {
    console.error("[pull-requests] state_reconcile_failed");
  }
}

/**
 * Lazy scan freshness window. A lost webhook should not
 * leave the list false forever; a cron that would scan ALL related
 * repositories would be expensive for this one catch-up alone. We therefore resynchronize at the
 * reading, and not more often than that.
 *
 * The sweep IS the light background sync (MIN-595): it is stamped per
 * repository, so all the readers of a window coalesce into ONE paginated
 * forge read, whoever triggers it. The Pull Requests pages use one minute
 * (MIN-643); this TTL is what bounds how old a webhook-less fact (dev,
 * self-hosted relay) can get there.
 */
export const REPO_SYNC_TTL_MS = 60_000;

/**
 * The badge is read on every page and polled every minute, so with the page
 * window it swept every repository at the forge each minute a tab was open,
 * for a number webhooks already keep current (MIN-782). It catches up every
 * five minutes; opening the Pull Requests page still applies one minute.
 */
export const BADGE_REPO_SYNC_TTL_MS = 5 * 60_000;

export interface RepoSyncState {
  provider: string;
  repo_full_name: string;
  synced_at: string;
  truncated: boolean;
}

/** Scan status of requested repositories (key `provider:repo`). */
export async function readRepoSyncStates(
  repos: Array<{ provider: RepoProviderId; repoFullName: string }>,
): Promise<Map<string, RepoSyncState>> {
  if (repos.length === 0) return new Map();
  const service = getServiceClient();
  const stored = await Promise.all(repos.map(async (repo) => ({ ...repo,
    name: await repositoryStorageName(repo.provider, repo.repoFullName, false, service),
  })));
  const { data } = await service
    .from("pull_request_syncs")
    .select("provider, repo_full_name, synced_at, truncated")
    .in("repo_full_name", [...new Set(stored.map((r) => r.name))]);
  const map = new Map<string, RepoSyncState>();
  const decodeName = createRepositoryNameDecoder();
  const rows = (data ?? []) as RepoSyncState[];
  const names = await Promise.all(rows.map((row) => decodeName(row.provider, row.repo_full_name)));
  for (const [index, row] of rows.entries()) {
    const clearName = names[index];
    map.set(`${row.provider}:${clearName}`, { ...row, repo_full_name: clearName! });
  }
  return map;
}

export function repoSyncKey(
  provider: RepoProviderId,
  repoFullName: string,
): string {
  return `${provider}:${repoFullName}`;
}

/** Does the repository need a catch-up? (never swept, or too old). */
export function needsRepoSync(
  state: RepoSyncState | undefined,
  ttlMs = REPO_SYNC_TTL_MS,
): boolean {
  if (!state) return true;
  const syncedAt = Date.parse(state.synced_at);
  return !Number.isFinite(syncedAt) || Date.now() - syncedAt >= ttlMs;
}

/**
 * Buffers a scan without being able to read anything (forge failed, token refused).
 * Without this buffer, a failed deposit would restart a scan on EACH display
 * of the page; with it, it tries again in the next window.
 */
export async function stampRepoSync(
  provider: RepoProviderId,
  repoFullName: string,
): Promise<void> {
  const service = getServiceClient();
  const storedName = await repositoryStorageName(provider, repoFullName, true, service);
  const { error } = await service
    .from("pull_request_syncs")
    .upsert(
      {
        provider,
        repo_full_name: storedName,
        synced_at: new Date().toISOString(),
      },
      { onConflict: "provider,repo_full_name" },
    );
  if (error) console.error("[pull-requests] sync_stamp_failed", error.code);
}

/**
 * Scans ALL PRs from a deposit at the forge and updates them in minddy.
 *
 * This is the catch-up: when linking the deposit (you need a starting point)
 * and when reading when `synced_at` is old. There is no cron - the webhook
 * is the normal path, this one only fixes its holes.
 *
 * Attaching to the ticket never overwrites a link already placed: a person may
 * have placed it, or a previous scan read it on a branch deleted since.
 * We therefore only resolve the PRs which do not have one.
 *
 * It also RECONCILIATES (MIN-164): until now it failed `pull_requests.state` and
 * stopped there — a merge whose webhook was lost left the
 * ticket wrong FOREVER, including after passing the net supposed to repair the
 *. The states which have moved since the last reading therefore leave
 * in `syncPrState` and the status of the ticket.
 *
 * Returns the number of PRs seen and if the pagination has been cut. Best effort:
 * a broken forge should not cause the page to fall.
 */
export async function syncRepoPullRequests(opts: {
  provider: RepoProviderId;
  repoFullName: string;
  token: string;
  /** Source of the linking connection: picks the forge client (MIN-1094). */
  connectionSource: string | null;
  includeReviewRequests?: boolean;
  /** Read only the PRs updated since this instant, not the whole history
      (MIN-889). The stored truncation then stays the last full scan's. */
  updatedSince?: string;
  onObserved?: (pulls: PullRequestRef[]) => void;
}): Promise<{ count: number; truncated: boolean }> {
  const forge = forgeFor(opts);
  const { pulls, truncated } = await forge.listPullRequests({
    token: opts.token,
    repoFullName: opts.repoFullName,
    ...(opts.includeReviewRequests ? { includeReviewRequests: true } : {}),
    ...(opts.updatedSince ? { updatedSince: opts.updatedSince } : {}),
  });
  opts.onObserved?.(pulls);

  const service = getServiceClient();
  const storedName = await repositoryStorageName(opts.provider, opts.repoFullName,
    true, service);
  const { data: existing } = await service
    .from("pull_requests")
    .select("number, issue_id, state, head_sha, updated_at")
    .eq("provider", opts.provider)
    .eq("repo_full_name", storedName);
  const knownByNumber = new Map(
    (
      (existing ?? []) as Array<{
        number: number;
        issue_id: string | null;
        state: PullRequestState;
        head_sha: string | null;
        updated_at: string;
      }>
    ).map((r) => [r.number, r]),
  );

  const projects = await projectsForRepo(opts.provider, opts.repoFullName);
  const observations: Array<{
    input: PullRequestUpsert;
    before: { state: PullRequestState; head_sha: string | null; updated_at: string } | undefined;
    state: PullRequestState;
    at: number;
    mergeCommitShas: string[];
  }> = [];
  /** PR whose state has CHANGED since the last reading — the hole of a webhook.
 `at` = its last activity at the forge, the replay key (see below). */
  const drifted: Array<{
    number: number;
    state: PullRequestState;
    at: number;
  }> = [];
  for (const pull of pulls) {
    const before = knownByNumber.get(pull.number);
    const state = prStateFromRef(pull);
    // Resolve associations even for equal observations: a newly linked project
    // may reveal the issue that an earlier webhook could not identify.
    const issueId =
      before?.issue_id ??
      (await resolveIssueForPr({
        provider: opts.provider,
        repoFullName: opts.repoFullName,
        branch: pull.head,
        title: pull.title,
        body: pull.body,
        projects,
      }));
    // Unchanged forge observations need no write or project broadcast, unless
    // the resolver just learned a missing issue association.
    if (before && issueId === before.issue_id && before.state === state &&
        before.head_sha === (pull.headSha ?? null) && pull.updatedAt &&
        Date.parse(before.updated_at) >= Date.parse(pull.updatedAt)) continue;
    observations.push({
      input: {
        provider: opts.provider,
        repoFullName: opts.repoFullName,
        number: pull.number,
        state,
        url: pull.url,
        title: pull.title ?? null,
        authorLogin: pull.user?.login ?? null,
        authorAvatarUrl: pull.user?.avatar_url ?? null,
        headBranch: pull.head ?? null,
        baseBranch: pull.base ?? null,
        headSha: pull.headSha ?? null,
        openedAt: pull.createdAt ?? null,
        mergedAt: pull.mergedAt ?? null,
        updatedAt: pull.updatedAt ?? pull.createdAt,
        issueId,
      },
      before,
      state,
      at: Date.parse(pull.updatedAt ?? pull.createdAt ?? "") || 0,
      mergeCommitShas: pull.mergeCommitShas ?? [],
    });
  }

  // A sweep and a webhook can observe the same PR in opposite orders. Route
  // both through the same monotonic database primitive and only reconcile an
  // issue when this observation actually won.
  const applied = await Promise.all(
    observations.map(async (observation) => ({
      observation,
      outcome: await upsertPullRequestWithOutcome(observation.input),
    })),
  );
  for (const { observation, outcome } of applied) {
    if (
      outcome?.applied &&
      observation.before &&
      observation.before.state !== observation.state
    ) {
      drifted.push({
        number: observation.input.number,
        state: observation.state,
        at: observation.at,
      });
    }
  }

  // A ticket the sweep linked (its branch, title or closing line names it)
  // receives the comments the PR already carries, dated from the forge
  // (MIN-802). Each link is imported once, so a PR whose links are done costs
  // one read. One PR after the other, in a single background job: a first
  // sweep can touch dozens of PRs, and parallel imports would trip the forge's
  // rate limits. Imported lazily: the mirror module reads this one.
  const linked = applied.flatMap(({ outcome }) =>
    outcome?.applied && outcome.row?.issue_id ? [outcome.row] : []);
  if (linked.length > 0) {
    afterOrNow(async () => {
      const { backfillPendingPrComments } = await import("./pr-comment-sync");
      for (const row of linked) await backfillPendingPrComments(row);
    });
  }

  // A pull request seen merged takes back the commits its merge produced, and
  // one seen alive takes the commits pushed on its branch before it existed
  // (MIN-1037). Imported lazily: the ingestion module reads this one.
  const reconciled = applied.flatMap(({ observation, outcome }) =>
    outcome?.applied && outcome.row && observation.state !== "closed"
      ? [{ row: outcome.row, shas: observation.mergeCommitShas }]
      : []);
  if (reconciled.length > 0) {
    const { reconcilePullRequestCommits } = await import("@/lib/server/git/commit-ingest");
    for (const { row, shas } of reconciled) await reconcilePullRequestCommits(row, shas);
  }

  // A conversation whose agent opened one of them follows it (MIN-1132).
  const written = applied.flatMap(({ outcome }) => (outcome?.applied && outcome.row ? [outcome.row] : []));
  if (written.length > 0) {
    const { followPullRequests } = await import("@/lib/server/code-sessions/repository");
    await followPullRequests(opts, written);
    afterOrNow(async () => {
      const { enablePendingAutoMerge } = await import("@/lib/server/code-sessions/pull-request-defaults");
      await enablePendingAutoMerge(written);
    });
  }

  // Live catch-up (MIN-595): the sweep just repaired rows a lost webhook (or a
  // webhook-less setup) had let go stale. Open panels reread their parts on the
  // `pull-request:{id}` topic, so tell them what moved — a new HEAD means new
  // commits, new checks and fresh timeline entries, a new title alone only the
  // header and the conversation. State-only drift already reconciles below; the
  // broadcast is per-part, so a row that only flipped state stays quiet here.
  // Scheduled through `afterOrNow`, like every `pr-live` emitter: the sweep
  // does not wait for it, a failed broadcast never fails it, and the platform
  // still keeps the invocation alive until it is sent.
  for (const { observation, outcome } of applied) {
    if (!outcome?.applied || !observation.before) continue;
    const input = observation.input;
    const headMoved =
      input.headSha != null && input.headSha !== (observation.before.head_sha ?? null);
    const metadataMoved = input.updatedAt != null &&
      Date.parse(input.updatedAt) > Date.parse(observation.before.updated_at);
    if (headMoved) {
      afterOrNow(() => broadcastPrChangedByNumber({
        provider: opts.provider,
        repoFullName: opts.repoFullName,
        number: input.number,
        parts: ["pr", "conversation", "commits"],
      }));
    } else if (metadataMoved) {
      afterOrNow(() => broadcastPrChangedByNumber({
        provider: opts.provider,
        repoFullName: opts.repoFullName,
        number: input.number,
        parts: ["pr", "conversation"],
      }));
    }
  }

  const { error: stampError } = await service.from("pull_request_syncs").upsert(
    {
      provider: opts.provider,
      repo_full_name: storedName,
      synced_at: new Date().toISOString(),
      // An incremental sweep only saw a window: it says nothing about how far
      // the whole history goes, unless the window itself overflowed.
      ...(opts.updatedSince && !truncated ? {} : { truncated }),
    },
    { onConflict: "provider,repo_full_name" },
  );
  if (stampError)
    console.error("[pull-requests] sweep_stamp_failed", stampError.code);

  // AFTER writing the lines: reconciliation rereads the PR by its key
  // natural, and must find the up-to-date state there, not the one we just
  // to correct. Nothing to report in activity (`actionType: null`) — we repair a
  // state, we did not see the gesture that produced it.
  //
  // From OLDEST to most recent: several PRs of the SAME ticket can have
  // drifted together (a ticket can carry several), and each rewrites the status of this ticket.
  // The last replay wins: without order, it's a coincidence, and the two forges
  // list by DECREASING freshness — so the oldest had the last
  // word, and a ticket whose last PR was merged returned to “to do”
  // on a PR refused before. We play again in the order in which the states moved.
  drifted.sort((a, b) => a.at - b.at);
  for (const { number, state } of drifted) {
    await reconcileDriftedPr(opts.provider, opts.repoFullName, number, state);
  }

  return { count: pulls.length, truncated };
}

// ── Reading for the user ─────────────────────── ────────────────────────

/** Linked repository, seen by a user — carries the project that gives access. */
export interface VisibleRepo {
  provider: RepoProviderId;
  repoFullName: string;
  project: {
    id: string;
    key: string;
    name: string;
    icon_url: string | null;
    orb_seed: string | null;
  };
}

/**
 * Repositories that this user can see, via the AUTHENTICATED client (the RLS of
 * `project_git_links` does the filtering — no manual project filtering). A repository linked
 * by several of its projects appears once per project: it is the caller
 * who decides which one to display, and `resolveLinkedRepositoryForRepo` which one to use
 * to mint a token.
 */
export async function listVisibleRepos(
  supabase: SupabaseClient,
): Promise<VisibleRepo[]> {
  const { data } = await supabase
    .from("project_git_links")
    .select(
      "provider, repo_full_name, project:projects(id, key, name, encrypted_content, encryption_version, icon_url, orb_seed, deleted_at)",
    );
  const rows = (
    (data ?? []) as unknown as Array<{
      provider: string;
      repo_full_name: string | null;
      project: (VisibleRepo["project"] & { deleted_at: string | null }) | null;
    }>
  )
    .filter(
      (r) =>
        !!r.repo_full_name &&
        !!r.project &&
        // Project at CORBEILLE (MIN-133): its line remains in base, and the policy
        // `projects_select` only looks at access — so it came back from the
        // join like any other. The page then listed the sweaters
        // requests from a project that the user no longer sees anywhere
        // elsewhere, under a header bearing his name. Restoring it brings them back.
        !r.project.deleted_at &&
        isRepoProviderId(r.provider),
    )
  const decodeName = createRepositoryNameDecoder();
  return Promise.all(rows.map(async (r) => ({
      provider: r.provider as RepoProviderId,
      repoFullName: (await decodeName(r.provider,r.repo_full_name))!,
      project: { ...r.project!, name: await decodeProjectName(r.project!) } as VisibleRepo["project"],
    })));
}

/** A PR of the list, with its ticket and the project of this ticket (RLS joins). */
export type LinkedPullRequestIssue = Required<PullRequestLinkedIssue>;

export interface PullRequestWithIssue extends PullRequestRow {
  issue: LinkedPullRequestIssue | null;
  issues: LinkedPullRequestIssue[];
}

/** Read titles through issueStore so encrypted and deleted issues obey the same rules. */
export async function loadPullRequestIssues(
  supabase: SupabaseClient,
  prIds: string[],
): Promise<Map<string, LinkedPullRequestIssue[]>> {
  const result = new Map<string, LinkedPullRequestIssue[]>();
  if (prIds.length === 0) return result;
  const { data, error } = await supabase.from("pull_request_issues")
    .select("pull_request_id, issue_id, created_at")
    .in("pull_request_id", prIds).order("created_at").order("issue_id");
  if (error) throw new Error(error.message);
  const links = (data ?? []) as { pull_request_id: string; issue_id: string }[];
  if (links.length === 0) return result;
  const { data: issues, error: issueError } = await issueStore(supabase)
    .select("id, number, title, status, project_id, project:projects(key)")
    .in("id", [...new Set(links.map((link) => link.issue_id))]).is("deleted_at", null);
  if (issueError) throw new Error(issueError.message);
  const byId = new Map((issues ?? []).map((issue) => [issue.id, {
    id: issue.id, number: issue.number, title: issue.title,
    project_id: issue.project_id, status: issue.status,
    project_key: (issue.project as { key: string } | null)?.key ?? "",
  } as LinkedPullRequestIssue]));
  for (const link of links) {
    const issue = byId.get(link.issue_id);
    if (!issue) continue;
    const list = result.get(link.pull_request_id) ?? [];
    list.push(issue);
    result.set(link.pull_request_id, list);
  }
  return result;
}

export async function pullRequestIssueIds(prId: string): Promise<string[]> {
  const { data, error } = await getServiceClient().from("pull_request_issues")
    .select("issue_id").eq("pull_request_id", prId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((link) => link.issue_id as string);
}

/**
 * PR of the `repos` repositories, the freshest at the top, via the AUTHENTICATED client.
 *
 * The `(provider, repo_full_name)` filter is applied in TWO stages: the query
 * expands on the repository names, then the caller crosses the pair exact. A
 * `or()` PostgREST on pairs would be fragile (the repository names leave
 * in the filter grammar) to only avoid a case of inter-forge homonymy.
 */
export async function listPullRequestsForUser(
  supabase: SupabaseClient,
  repos: Array<Pick<VisibleRepo, "provider" | "repoFullName">>,
  opts?: { limit?: number; offset?: number; states?: PullRequestState[] },
): Promise<PullRequestWithIssue[]> {
  if (repos.length === 0) return [];
  const service = getServiceClient();
  const stored = await Promise.all(repos.map(async (r) => ({ ...r,
    name: await repositoryStorageName(r.provider,r.repoFullName,false,service),
  })));
  const names = [...new Set(stored.map((r) => r.name))];
  const pairs = new Set(
    stored.map((r) => repoSyncKey(r.provider, r.name)),
  );

  let query = supabase
    .from("pull_requests")
    .select(PR_COLUMNS)
    .in("repo_full_name", names)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false });
  if (opts?.states) query = query.in("state", opts.states);
  if (opts?.offset) query = query.range(opts.offset, opts.offset + (opts.limit ?? 100) - 1);
  else if (opts?.limit) query = query.limit(opts.limit);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as PullRequestWithIssue[]).filter((row) =>
    pairs.has(`${row.provider}:${row.repo_full_name}`),
  );
  const decodeName = createRepositoryNameDecoder();
  const [linked, decoded] = await Promise.all([
    loadPullRequestIssues(supabase, rows.map((row) => row.id)),
    Promise.all(rows.map((row) => decodeStoredPr(row, decodeName))),
  ]);
  return decoded.map((row) => {
    const issues = linked.get(row.id) ?? [];
    issues.sort((a, b) => Number(b.id === row.issue_id) - Number(a.id === row.issue_id));
    return { ...row, issues, issue: issues[0] ?? null };
  });
}

/**
 * Count visible pull requests without loading rows, issue joins, run
 * decorations, or triggering a forge synchronization. The app shell uses this
 * for its badge on every route; the full list remains exclusive to the Pull
 * Requests page.
 */
export async function countPullRequestsForUser(
  supabase: SupabaseClient,
  repos: VisibleRepo[],
  states: PullRequestState[],
): Promise<number> {
  const namesByProvider = new Map<string, Set<string>>();
  const service = getServiceClient();
  const unique = [...new Map(repos.map((repo) => [repoSyncKey(repo.provider, repo.repoFullName), repo])).values()];
  const stored = await Promise.all(unique.map(async (repo) => ({ ...repo,
    name: await repositoryStorageName(repo.provider, repo.repoFullName, false, service),
  })));
  for (const repo of stored) {
    const names = namesByProvider.get(repo.provider) ?? new Set<string>();
    names.add(repo.name);
    namesByProvider.set(repo.provider, names);
  }

  const counts = await Promise.all(
    [...namesByProvider.entries()].map(async ([provider, names]) => {
      const { count, error } = await supabase
        .from("pull_requests")
        .select("id", { count: "exact", head: true })
        .eq("provider", provider)
        .in("repo_full_name", [...names])
        .in("state", states);
      if (error) throw new Error(error.message);
      return count ?? 0;
    }),
  );
  return counts.reduce((total, count) => total + count, 0);
}
