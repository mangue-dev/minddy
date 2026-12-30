import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getAuthedUser } from "@/lib/server/api-auth";
import { isUuid } from "@/lib/app-urls";
import {
  findPullRequest,
  findPullRequestsByShortCode,
  loadPullRequestIssues,
  listPullRequestsForUser,
  listVisibleRepos,
  needsRepoSync,
  readRepoSyncStates,
  repoSyncKey,
  rowProvider,
  type PullRequestRow,
  type PullRequestWithIssue,
  type VisibleRepo,
} from "@/lib/server/agent/pull-requests";
import type { PullRequestListItem, PullRequestState } from "@/lib/pull-request-contract";
import { sweepRepo } from "@/lib/server/agent/pull-requests-sweep";
import { listUserIdentities } from "@/lib/server/git/user-identities";
import { lastReviewQueue, readReviewQueue } from "@/lib/server/agent/pull-request-review-queue";
import { logForgeFailure } from "@/lib/server/agent/forge-error";
import { afterOrNow } from "@/lib/server/after-safe";
import { COMPLETED_PULL_REQUESTS_PAGE } from "@/lib/pull-request-sections";

/**
 * GLOBAL list of pull requests from linked repositories, all projects accessible
 * combined (MIN-66, expanded by MIN-143).
 *
 * It lists `pull_requests`, where a PR is a row whoever opened it.
 *
 * Access: RLS of `project_git_links` (the client cookie is enough) to know
 * which repositories are visible, then RLS of `pull_requests` for the rows.
 */

export const runtime = "nodejs";
// A BLOCKING catch-up (deposit never scanned) makes a paginated round trip at
// the forge before responding: the default window of a route is not enough.
export const maxDuration = 120;

/** How many PRs at most per answer. An active repository has hundreds. */
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

/**
 * How long the list waits for the forge's review queues. The queue only sorts
 * PRs into "review requested", yet a cold read takes seconds: the first open
 * PR of a repository showed in the badge count, which never waits for it,
 * seconds before it reached the list. Past the budget the list answers from its
 * rows, says so with `reviewPending`, and the client asks again.
 */
const REVIEW_QUEUE_BUDGET_MS = 500;
const LATE = Symbol("late");

/** The promise's value if it settles before the deadline, `LATE` otherwise. */
async function beforeDeadline<T>(promise: Promise<T>, deadline: number): Promise<T | typeof LATE> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<typeof LATE>((resolve) => {
    timer = setTimeout(() => resolve(LATE), Math.max(0, deadline - Date.now()));
  });
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** States served by the filter. `open` includes drafts (they are). */
const STATE_FILTERS: Record<string, PullRequestState[]> = {
  open: ["open", "draft"],
  merged: ["merged"],
  closed: ["closed"],
  completed: ["merged", "closed"],
};

/**
 * PR targeted by a `?pr=` deep-link when the page does not contain it — the
 * list is limited, a link is not.
 *
 * It is read in service key, so access is rechecked here: the PR must
 * belong to a repository that this user sees. Returns null if it is already
 * in the page, not found, or outside its scope.
 */
async function pinnedRow(
  supabase: SupabaseClient,
  params: URLSearchParams,
  repos: VisibleRepo[],
  page: PullRequestWithIssue[],
): Promise<PullRequestWithIssue | null> {
  const prId = params.get("pr");
  if (!prId) return null;

  const visible = new Set(repos.map((r) => repoSyncKey(r.provider, r.repoFullName)));
  const isVisible = (row: PullRequestRow) =>
    visible.has(repoSyncKey(rowProvider(row), row.repo_full_name));
  // Readable links carry the PR's short code; legacy links its full id.
  const candidates = isUuid(prId)
    ? [await findPullRequest(prId)].filter((row) => row !== null)
    : (await findPullRequestsByShortCode(prId)).filter(isVisible);
  if (candidates.length !== 1) return null;
  const found = candidates[0];
  if (page.some((row) => row.id === found.id)) return null;
  if (!isVisible(found)) return null;

  const linked = await loadPullRequestIssues(supabase, [found.id]);
  const issues = linked.get(found.id) ?? [];
  issues.sort((a, b) => Number(b.id === found.issue_id) - Number(a.id === found.issue_id));
  return { ...found, issue: issues[0] ?? null, issues };
}

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const stateParam = params.get("state") ?? "open";
  const states = STATE_FILTERS[stateParam] ?? null; // null = all states
  const limit = Math.min(
    Math.max(Number.parseInt(params.get("limit") ?? "", 10) || DEFAULT_LIMIT, 1),
    stateParam === "completed" ? COMPLETED_PULL_REQUESTS_PAGE : MAX_LIMIT,
  );
  const offset = stateParam === "completed"
    ? Math.max(Number.parseInt(params.get("offset") ?? "", 10) || 0, 0) : 0;

  const [repos, identities] = await Promise.all([
    listVisibleRepos(auth.supabase),
    listUserIdentities(auth.user.id).catch(() => null),
  ]);
  const viewerLogins = new Map((identities ?? []).flatMap((identity) =>
    identity.account_login ? [[identity.provider, identity.account_login.toLowerCase()] as const] : [],
  ));
  if (repos.length === 0) {
    return NextResponse.json({
      pullRequests: [],
      hasMore: false,
      truncated: false,
      repoCount: 0,
      linkedProjectIds: [],
      anyPr: false,
    });
  }

  // ── Catch-up ────────────────────────────────────────────────────────────
  // Read rows and sync stamps together, then reread after any stale repository
  // catches up so this response includes newly discovered pull requests.
  const [syncs, rowsBeforeSweep] = await Promise.all([
    readRepoSyncStates(repos),
    listPullRequestsForUser(auth.supabase, repos, {
      limit: limit + 1,
      ...(offset ? { offset } : {}),
      states: states ?? undefined,
    }).catch((err: unknown) => err as Error),
  ]);
  const seen = new Set<string>();
  let sweptTruncated = false;
  // A repository never scanned has nothing stored: its first list waits for
  // the scan. One scanned before is answered from its rows and caught up
  // after the response (MIN-910): a scan that changes a visible column
  // broadcasts it, and the open list reads it again (lib/realtime-keys.ts).
  const staleRepos: VisibleRepo[] = [];
  const laterRepos: VisibleRepo[] = [];
  for (const repo of repos) {
    const key = repoSyncKey(repo.provider, repo.repoFullName);
    if (seen.has(key)) continue;
    seen.add(key);
    const state = syncs.get(key);
    if (!needsRepoSync(state)) continue;
    (state ? laterRepos : staleRepos).push(repo);
  }
  const sweepAll = async (targets: VisibleRepo[]) => {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(3, targets.length) }, async () => {
      while (next < targets.length) {
        const repo = targets[next++];
        const key = repoSyncKey(repo.provider, repo.repoFullName);
        if (await sweepRepo(auth.user.id, repo, syncs.get(key))) sweptTruncated = true;
      }
    }));
  };

  // Only authorized repositories with visible active PRs need review metadata.
  // Discovery sweeps populate the same cache, avoiding a second forge scan.
  const reviewQueues = new Map<string, Map<number, string[]>>();
  const reviewQueueAttempts = new Set<string>();
  let reviewDeadline: number | null = null;
  let reviewPending = false;
  const reviewRepos = (rows: PullRequestWithIssue[]) => [...new Map(repos.filter((repo) =>
    viewerLogins.has(repo.provider) && rows.some((row) =>
      rowProvider(row) === repo.provider && row.repo_full_name === repo.repoFullName &&
      (row.state === "open" || row.state === "draft"),
    )).map((repo) => [repoSyncKey(repo.provider, repo.repoFullName), repo])).values()];
  const readReviewQueues = async (targets: VisibleRepo[]) => {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(3, targets.length) }, async () => {
      while (next < targets.length) {
        const repo = targets[next++];
        const key = repoSyncKey(repo.provider, repo.repoFullName);
        reviewQueueAttempts.add(key);
        try {
          const read = readReviewQueue(auth.user.id, repo);
          reviewDeadline ??= Date.now() + REVIEW_QUEUE_BUDGET_MS;
          const reviewers = await beforeDeadline(read, reviewDeadline);
          if (reviewers !== LATE) {
            reviewQueues.set(key, reviewers);
            continue;
          }
          // The read goes on and fills the cache the client's next request reads.
          reviewPending = true;
          const last = lastReviewQueue(auth.user.id, repo);
          if (last) reviewQueues.set(key, last);
          afterOrNow(async () => {
            await read.catch((err: unknown) => logForgeFailure("[pull-requests] review queue unavailable", err));
          });
        } catch (err) {
          // A forge outage must not hide the cached list or its team queue.
          logForgeFailure("[pull-requests] review queue unavailable", err);
        }
      }
    }));
  };
  // The rows read before the catch-up already name the repositories with
  // active PRs: their queues are read alongside it rather than after it
  // (MIN-889). Only a repository the catch-up revealed is read afterwards.
  const earlyReviewQueues = rowsBeforeSweep instanceof Error
    ? Promise.resolve()
    : readReviewQueues(reviewRepos(rowsBeforeSweep));

  // Keep catch-up latency bounded without flooding the forge with scans: the
  // deferred scans start once the blocking ones are done.
  const blocking = sweepAll(staleRepos);
  if (laterRepos.length > 0) {
    afterOrNow(async () => {
      await blocking.catch(() => undefined);
      await sweepAll(laterRepos);
    });
  }
  await blocking;
  // ── PR ──────────────────────────────── ────────────────────────────────
  let rows: PullRequestWithIssue[];
  if (staleRepos.length > 0) {
    try {
      // The sweep may have discovered new PRs or changed existing states.
      rows = await listPullRequestsForUser(auth.supabase, repos, {
        limit: limit + 1,
        ...(offset ? { offset } : {}),
        states: states ?? undefined,
      });
    } catch (err) {
      return NextResponse.json({ error: (err as Error).message }, { status: 500 });
    }
  } else if (rowsBeforeSweep instanceof Error) {
    return NextResponse.json({ error: rowsBeforeSweep.message }, { status: 500 });
  } else {
    rows = rowsBeforeSweep;
  }
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  // Deep-link PINED. Without that, a PR older than the page (a ticket
  // closed months ago) would be missing from the list, and the page would fall back
  // silently on the first — i.e. would open the PR of another
  // ticket without signaling anything.
  const pinned = await pinnedRow(auth.supabase, params, repos, page);
  if (pinned) page.unshift(pinned);

  const projectById = new Map(repos.map((r) => [r.project.id, r.project]));
  const projectByRepo = new Map(
    repos.map((r) => [repoSyncKey(r.provider, r.repoFullName), r.project]),
  );

  const repoCountOf = new Map<string, number>();
  for (const repo of repos) repoCountOf.set(repo.project.id, (repoCountOf.get(repo.project.id) ?? 0) + 1);

  await earlyReviewQueues;
  await readReviewQueues(reviewRepos(page).filter((repo) =>
    !reviewQueueAttempts.has(repoSyncKey(repo.provider, repo.repoFullName))));

  const pullRequests: PullRequestListItem[] = page.map((row) => {
    const provider = rowProvider(row);
    const createdByMe = !!viewerLogins.get(provider) &&
      row.author_login?.toLowerCase() === viewerLogins.get(provider);
    // `issue_id` entered but zero nested resource = ticket in the trash
    // (MIN-133). RA remains in the list, simply DETACHED: it exists
    // at the forge, and hiding it would again show half the deposit.
    const issue = row.issue;
    const project = (issue ? projectById.get(issue.project_id) : null) ??
      projectByRepo.get(repoSyncKey(provider, row.repo_full_name)) ??
      null;
    return {
      prId: row.id,
      createdByMe,
      reviewRequestedForMe: (reviewQueues.get(repoSyncKey(provider, row.repo_full_name))?.get(row.number) ?? [])
        .some((login) => login.toLowerCase() === viewerLogins.get(provider)),
      pr_number: row.number,
      pr_url: row.url,
      pr_state: row.state,
      provider,
      title: row.title,
      author: row.author_login
        ? { login: row.author_login, avatar_url: row.author_avatar_url }
        : null,
      head_branch: row.head_branch,
      created_at: row.opened_at ?? row.updated_at,
      updated_at: row.updated_at,
      issue: issue ? { id: issue.id, number: issue.number, title: issue.title } : null,
      issues: row.issues,
      project,
      ...(project && (repoCountOf.get(project.id) ?? 0) > 1
        ? { repository: row.repo_full_name.split("/").at(-1) }
        : {}),
    };
  });

  // A cut forge pagination must be SEEN: the list is not exhaustive,
  // and to keep silent is to lie by omission — exactly what MIN-143 corrects.
  const truncated = sweptTruncated || [...seen].some((key) => syncs.get(key)?.truncated);

  // Empty FOR THIS STATE does not simply mean empty: one line, all
  // states combined, is enough to decide — and we only ask it in this case.
  const anyPr =
    page.length > 0
      ? true
      : states
        ? (await listPullRequestsForUser(auth.supabase, repos, { limit: 1 })).length > 0
        : false;

  return NextResponse.json({
    pullRequests,
    hasMore,
    truncated,
    repoCount: repos.length,
    linkedProjectIds: [...new Set(repos.map((repo) => repo.project.id))],
    anyPr,
    ...(reviewPending ? { reviewPending: true } : {}),
  });
}
