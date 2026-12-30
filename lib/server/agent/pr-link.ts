import "server-only";

import type { IssueStatus } from "@/lib/issue-constants";
import { resolveLinkedRepositoryForRepo } from "./repo-access";
import { parsePullRequestRef } from "./pr-ingest-core";
import { afterOrNow } from "@/lib/server/after-safe";
import { broadcastPrChanged } from "./pr-live";
import { backfillPendingPrComments } from "./pr-comment-sync";
import { readIssueStatus, syncIssueStatusFromPr } from "./issue-status-sync";
import {
  findPullRequestByNumber,
  isPullRequestOf,
  projectsForRepo,
  reposForProject,
  rowProvider,
  setPullRequestIssue,
  syncRepoPullRequests,
  type PullRequestRow,
  type RepoRef,
} from "./pull-requests";

/** Shared manual linking rules for the app, MCP, and Numo. Callers authorize the issue. */

export type PrLinkRefusal =
  /** The PR disappeared or the atomic write could not complete. */
  | "pr_already_linked"
  /** The ticket project does not bind the filing of this PR. */
  | "issue_outside_repo";

export type PrLinkResult =
  | {
      ok: true;
      /** True when the PR ALREADY pointed to this ticket: nothing was written. */
      already: boolean;
      /**
       * Status of the issue once linked. Read back rather than derived from
       * this PR: another live PR of the same issue may hold it (MIN-1227).
       */
      status: IssueStatus | null;
    }
  | { ok: false; code: PrLinkRefusal };

/**
 * Append an association; repeating the same link succeeds without changing
 * issue status. An issue can carry several PRs, live or not (MIN-1227).
 */
export async function linkPullRequestToIssue(opts: {
  pr: PullRequestRow;
  /** Ticket already authorized by the caller (existing, visible, not in the trash). */
  issue: { id: string; projectId: string };
  actorId: string;
}): Promise<PrLinkResult> {
  const { pr, issue, actorId } = opts;

  // The exact perimeter of the conventional route (`resolveIssueForPr`): a
  // ticket only attaches to a PR of a repository that its project links.
  const projects = await projectsForRepo(rowProvider(pr), pr.repo_full_name);
  if (!projects.some((p) => p.id === issue.projectId)) {
    return { ok: false, code: "issue_outside_repo" };
  }

  // The database locks the target issue and PR together, so concurrent links
  // to the same PR or the same issue are all kept.
  const linked = await setPullRequestIssue(pr.id, issue.id);
  if (linked === "already") {
    return { ok: true, already: true, status: await readIssueStatus(issue.id) };
  }
  if (linked !== "linked") return { ok: false, code: "pr_already_linked" };

  // The list and the ticket panel pass through the broadcast trigger
  // (`issue_id` is one of the columns that broadcast); the OPEN sign on the
  // PR shows the ticket in a header served by the forge.
  broadcastPrChanged(pr.id, ["pr"]);
  await syncIssueStatusFromPr({
    issueId: issue.id,
    actorId,
    prState: pr.state,
    openedAt: pr.opened_at,
  });

  // The discussion that already happened on the PR joins the ticket (MIN-802);
  // from now on the webhooks keep it in step. Off the response path: the
  // forge reads are best effort and the link stands without them.
  afterOrNow(() => backfillPendingPrComments(pr));

  return { ok: true, already: false, status: await readIssueStatus(issue.id) };
}

export type PrResolveFailure =
  /** The reference given is not a pull request number/url. */
  | "invalid_ref"
  /** The project has no linked repository — there are no PRs to designate. */
  | "no_repository"
  /** None of the linked repositories has a PR with this number. */
  | "not_found"
  /** Several linked repositories have a PR with this number: only a URL names one. */
  | "ambiguous"
  /** The URL names a pull request of a repository the project does not link. */
  | "outside_repo";

const PROVIDER_HOSTS: Record<string, string> = {
  "github.com": "github",
  "www.github.com": "github",
  "gitlab.com": "gitlab",
  "www.gitlab.com": "gitlab",
};

/**
 * Whether a pull request URL belongs to this repository: the path
 * before `/pull/N` (GitHub) or `/-/merge_requests/N` (GitLab) must be its
 * full name, and a known forge host must be its provider. A bare number
 * can be of any repository the project links (MIN-1106).
 */
export function pullRequestUrlMatchesRepo(
  ref: string | number | null | undefined,
  repo: { provider: string; repoFullName: string },
): boolean {
  if (typeof ref !== "string" || !/^https?:\/\//i.test(ref.trim())) return true;
  let url: URL;
  try {
    url = new URL(ref.trim());
  } catch {
    return false;
  }
  const provider = PROVIDER_HOSTS[url.hostname.toLowerCase()];
  if (provider && provider !== repo.provider) return false;
  const segments = url.pathname.split("/").filter(Boolean);
  const end = segments.findIndex((part) => part === "-" || part === "pull" || part === "pulls"
    || part === "merge_requests");
  if (end < 2) return false;
  let path: string;
  try {
    path = segments.slice(0, end).map((part) => decodeURIComponent(part)).join("/");
  } catch {
    return false;
  }
  return path.toLowerCase() === repo.repoFullName.toLowerCase();
}

/**
 * The pull request that a user DESIGNATES in a project: "#42", or
 * the URL he copied. This is the entry for agents, who do not have a minddy de
 * PR ID on hand — the app always leaves it.
 *
 * CATCH-UP counts here more than elsewhere. `pull_requests` is populated by
 * webhooks and by periodic scanning: a PR opened thirty seconds ago
 * on a repository without a deployed webhook is simply not there yet, and responding
 * "not found" on a PR that the user has in front of them would pass
 * the tool for broken. We therefore scan the deposit ONE time on a shortage, then we
 * read again. A number found in one of several repositories (MIN-1337) is not
 * taken before the others are scanned too: theirs may be the one meant, opened
 * a moment ago, and the caller may merge it. The scan remains best-effort:
 * forge down = “not found”, not an error that comes up.
 */
export async function resolveProjectPullRequest(opts: {
  projectId: string;
  /** Number, `#42`, `!42` (MR GitLab), or forge URL. */
  ref: string | number | null | undefined;
  /** User on whose behalf the catchup reads the forge. */
  userId: string;
}): Promise<{ pr: PullRequestRow } | { error: PrResolveFailure }> {
  const number = parsePullRequestRef(opts.ref);
  if (number == null) return { error: "invalid_ref" };

  const linked = await reposForProject(opts.projectId);
  if (linked.length === 0) return { error: "no_repository" };
  const repos = linked.filter((repo) => pullRequestUrlMatchesRepo(opts.ref, repo));
  if (repos.length === 0) return { error: "outside_repo" };

  const existing = await pullRequestsNumbered(repos, number);
  const missing = repos.filter((repo) => !existing.some((pr) => isPullRequestOf(pr, repo)));
  if (existing.length > 1 || missing.length === 0) return onlyOne(existing);

  await Promise.all(missing.map((repo) => sweepRepository(repo, opts.userId)));
  return onlyOne(await pullRequestsNumbered(repos, number));
}

async function pullRequestsNumbered(repos: readonly RepoRef[], number: number): Promise<PullRequestRow[]> {
  const found = await Promise.all(repos.map((repo) => findPullRequestByNumber({ ...repo, number })));
  return found.filter((pr) => pr !== null);
}

function onlyOne(found: PullRequestRow[]): { pr: PullRequestRow } | { error: PrResolveFailure } {
  const [pr, another] = found;
  if (!pr) return { error: "not_found" };
  return another ? { error: "ambiguous" } : { pr };
}

async function sweepRepository(repo: RepoRef, userId: string): Promise<void> {
  try {
    const target = await resolveLinkedRepositoryForRepo({
      userId,
      provider: repo.provider,
      repoFullName: repo.repoFullName,
    });
    if (target) {
      await syncRepoPullRequests({ ...repo, token: target.token,
        connectionSource: target.connectionSource });
    }
  } catch {
    console.error("[pr-link] sweep_failed");
  }
}
