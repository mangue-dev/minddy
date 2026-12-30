import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { agentGithubLoginFromName } from "@/lib/commit-authors";
import type { ForgeWork } from "@/lib/forge-work-status";
import {
  forgeBranchUrl,
  forgeCommitUrl,
  type IssueBranch,
  type IssueCodeWork,
  type IssueCommit,
  type IssueCommitAuthor,
} from "@/lib/issue-code-work";
import { isRepoProviderId, type RepoProviderId } from "@/lib/repo-providers";
import {
  isPullRequestOf,
  listPullRequestsForIssues,
  type PullRequestRow,
} from "@/lib/server/agent/pull-requests";
import { issueStore } from "@/lib/server/issue-store";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeWorkRow } from "./commit-content";
import { buildForgeAssigneeIndex } from "./forge-members";
import { decodeRepositoryName } from "./repository-name-content";

/**
 * Reads of the commits and branches tracked for an issue (MIN-1037): what the
 * status resolver weighs, and what the issue panel lists.
 */

interface CommitRow {
  id: string;
  provider: string;
  external_repo_id: string;
  sha: string;
  title: string | null;
  author_name: string | null;
  author_login: string | null;
  author_avatar_url: string | null;
  co_authors: string | null;
  committed_at: string | null;
  on_default_branch: boolean;
  closes: boolean;
  pull_request_id: string | null;
}

interface BranchRow {
  id: string;
  provider: string;
  external_repo_id: string;
  branch: string;
  pushed_at: string;
}

const COMMIT_COLUMNS =
  "id, provider, external_repo_id, sha, title, author_name, author_login, author_avatar_url, " +
  "co_authors, " +
  "committed_at, on_default_branch, closes, pull_request_id";
const BRANCH_COLUMNS = "id, provider, external_repo_id, branch, pushed_at";

/** The co-signers stored with a commit: a JSON list, tolerant of anything else. */
function storedCoAuthors(value: string | null): Array<{ name: string; login: string | null }> {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      const co = entry as { name?: unknown; login?: unknown } | null;
      return typeof co?.name === "string" && co.name
        ? [{ name: co.name, login: typeof co.login === "string" && co.login ? co.login : null }]
        : [];
    });
  } catch {
    return [];
  }
}

/** The tracked branches of an issue, decoded. The caller has checked its access. */
export async function readIssueBranches(
  client: SupabaseClient,
  issueId: string,
): Promise<BranchRow[]> {
  const { data, error } = await client.from("issue_branches")
    .select(BRANCH_COLUMNS).eq("issue_id", issueId);
  if (error) throw new Error("Unable to read issue branches");
  return Promise.all(((data ?? []) as unknown as BranchRow[])
    .map((row) => decodeCodeWorkRow("issue_branches", row)));
}

type RepositoryIdentity = { provider: string; external_repo_id: string };

/** The names of the repositories a project links today; null for any other one. */
async function linkedRepositoryNames(
  client: SupabaseClient,
  projectId: string | null,
): Promise<(row: RepositoryIdentity) => string | null> {
  const { data } = projectId
    ? await client.from("project_git_links").select("provider, external_repo_id, repo_full_name")
        .eq("project_id", projectId)
    : { data: [] };
  const key = (row: RepositoryIdentity) => `${row.provider}\0${row.external_repo_id}`;
  const names = new Map(await Promise.all(
    ((data ?? []) as Array<RepositoryIdentity & { repo_full_name: string | null }>).map(async (repo) =>
      [key(repo), await decodeRepositoryName(repo.provider, repo.repo_full_name)] as const),
  ));
  return (row) => names.get(key(row)) ?? null;
}

function providerOf(provider: string): RepoProviderId {
  return isRepoProviderId(provider) ? provider : "github";
}

/**
 * Whether one of these pull requests carries the branch. The same name can be
 * in several repositories: only the one of the pull request is its own. An
 * unlinked repository has no name to compare.
 */
function branchOfPullRequest(row: BranchRow, repoFullName: string | null,
  pullRequests: PullRequestRow[]): boolean {
  return pullRequests.some((pr) => pr.head_branch === row.branch && (!repoFullName ||
    isPullRequestOf(pr, { provider: providerOf(row.provider), repoFullName })));
}

/**
 * All the code work linked to an issue, for the status resolver. Read in
 * service key: the caller is a forge event or an authorized action.
 *
 * A branch that a linked pull request carries is that pull request's, so it
 * does not count as a pushed branch of its own. The same branch name pushed to
 * another repository (MIN-1337) does.
 */
export async function readForgeWork(issueId: string): Promise<ForgeWork> {
  const service = getServiceClient();
  const [pullRequests, commits, branches, repositoryName] = await Promise.all([
    listPullRequestsForIssues([issueId]).then((byIssue) => byIssue.get(issueId) ?? []),
    service.from("issue_commits")
      .select("closes, on_default_branch, committed_at, delivered_at, pull_request_id")
      .eq("issue_id", issueId),
    readIssueBranches(service, issueId),
    issueStore(service).select("project_id").eq("id", issueId).maybeSingle()
      .then(({ data }) => linkedRepositoryNames(service,
        (data as { project_id: string } | null)?.project_id ?? null)),
  ]);
  if (commits.error) throw new Error("Unable to read issue commits");
  return {
    pullRequests: pullRequests.map((pr) => ({
      state: pr.state, openedAt: pr.opened_at, mergedAt: pr.merged_at,
    })),
    commits: ((commits.data ?? []) as Array<{
      closes: boolean;
      on_default_branch: boolean;
      committed_at: string | null;
      delivered_at: string | null;
      pull_request_id: string | null;
    }>).map((commit) => ({
      closes: commit.closes,
      onDefaultBranch: commit.on_default_branch,
      committedAt: commit.committed_at,
      deliveredAt: commit.delivered_at,
      inPullRequest: !!commit.pull_request_id,
    })),
    branchPushed: branches.some((branch) =>
      !branchOfPullRequest(branch, repositoryName(branch), pullRequests)),
  };
}

/**
 * The commits and branches the issue panel lists, through the caller's own
 * client: row-level security on the issue decides what comes back.
 *
 * By default, only work that no pull request carries: a commit attached to a
 * pull request is shown there, and so is its branch. `pullRequestCommits`
 * lists those commits too, for a reader that has no pull request view next to
 * it (an agent reading the issue, MIN-1067). Links are built from the
 * repositories the issue's project links today; work pushed to a repository
 * that was since unlinked keeps its line, without a link.
 */
export async function listIssueCodeWork(
  client: SupabaseClient,
  issue: { id: string; projectId: string },
  opts: { pullRequestCommits?: boolean; limit?: number } = {},
): Promise<IssueCodeWork> {
  let commitQuery = client.from("issue_commits").select(COMMIT_COLUMNS, { count: "exact" })
    .eq("issue_id", issue.id);
  if (!opts.pullRequestCommits) commitQuery = commitQuery.is("pull_request_id", null);
  const [commitRead, branches, nameFor, pullRequests] = await Promise.all([
    commitQuery
      .order("committed_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false }).limit(opts.limit ?? 200),
    readIssueBranches(client, issue.id),
    linkedRepositoryNames(client, issue.projectId),
    listPullRequestsForIssues([issue.id]).then((byIssue) => byIssue.get(issue.id) ?? []),
  ]);
  if (commitRead.error) throw new Error("Unable to read issue commits");

  const rows = await Promise.all(((commitRead.data ?? []) as unknown as CommitRow[])
    .map((row) => decodeCodeWorkRow("issue_commits", row)));
  // The forge accounts the people of this project connected, per forge: an
  // author among them is shown under their minddy name.
  const memberIndexes = new Map(await Promise.all(
    [...new Set(rows.map((row) => providerOf(row.provider)))].map(async (provider) =>
      [provider, await buildForgeAssigneeIndex({
        projectId: issue.projectId, provider, includeReaders: true,
      })] as const),
  ));
  const commits: IssueCommit[] = rows.map((row) => {
    const provider = providerOf(row.provider);
    const name = nameFor(row);
    const members = memberIndexes.get(provider);
    const author = (person: {
      login: string | null; name: string | null; avatarUrl: string | null;
    }): IssueCommitAuthor => ({
      ...person,
      userId: (person.login && members?.get(person.login.toLowerCase())) || null,
    });
    return {
      sha: row.sha,
      title: row.title,
      authors: [
        ...(row.author_login || row.author_name
          ? [author({
              login: row.author_login, name: row.author_name, avatarUrl: row.author_avatar_url,
            })]
          : []),
        ...storedCoAuthors(row.co_authors).map((co) => author({
          ...co,
          // A co-signer stored before agents' addresses were resolved.
          login: co.login ?? (provider === "github" ? agentGithubLoginFromName(co.name) : null),
          avatarUrl: null,
        })),
      ],
      committedAt: row.committed_at,
      url: name ? forgeCommitUrl(provider, name, row.sha) : null,
      onDefaultBranch: row.on_default_branch,
      closes: row.closes,
      inPullRequest: !!row.pull_request_id,
      provider,
    };
  });

  const seen = new Set<string>();
  const shown: IssueBranch[] = [];
  for (const row of [...branches].sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))) {
    const key = `${row.provider}\0${row.external_repo_id}\0${row.branch}`;
    const name = nameFor(row);
    if (branchOfPullRequest(row, name, pullRequests) || seen.has(key)) continue;
    seen.add(key);
    const provider = providerOf(row.provider);
    shown.push({
      name: row.branch,
      url: name ? forgeBranchUrl(provider, name, row.branch) : null,
      pushedAt: row.pushed_at,
      provider,
    });
  }
  return { commits, commitCount: commitRead.count ?? commits.length, branches: shown };
}
