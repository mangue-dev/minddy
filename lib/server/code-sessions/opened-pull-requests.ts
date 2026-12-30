import "server-only";

import type { OpenedPullRequest } from "@/lib/code-agent/opened-pull-request";
import { prStateFromRef } from "@/lib/pull-request-contract";
import { forgeFor } from "@/lib/server/agent/forge";
import { findPullRequestByNumber, reposForProject, upsertPullRequest, type PullRequestRow, type RepoRef } from "@/lib/server/agent/pull-requests";
import { resolveLinkedRepository } from "@/lib/server/agent/repo-access";

/** How far a computer's clock may be ahead of the forge's. */
const CLOCK_TOLERANCE_MS = 2 * 60_000;

/**
 * Reads at the forge a pull request no webhook told of yet. It is stored as
 * older than it is: the delivery on its way must still count as news, since
 * the notifications and the issue updates come with it.
 */
async function readAtForge(projectId: string, repo: RepoRef, number: number): Promise<PullRequestRow | null> {
  const target = await resolveLinkedRepository(projectId, repo);
  if (!target) return null;
  const { provider, repoFullName, token } = target;
  const pull = await forgeFor(target).getPullRequest({ token, repoFullName, number });
  if (!pull.createdAt) return null;
  return upsertPullRequest({
    provider, repoFullName, number, state: prStateFromRef(pull), url: pull.url, title: pull.title ?? null,
    authorLogin: pull.user?.login ?? null, authorAvatarUrl: pull.user?.avatar_url ?? null,
    headBranch: pull.head ?? null, baseBranch: pull.base ?? null, headSha: pull.headSha ?? null,
    openedAt: pull.createdAt, mergedAt: pull.mergedAt ?? null,
    updatedAt: new Date(Date.parse(pull.createdAt) - 1_000).toISOString(),
  });
}

/**
 * The pull request a command says it opened, or null when it cannot be: the
 * output is only text, so the repository must be one the project links, and the
 * pull request opened since the command started.
 */
export async function findOpenedPullRequest(projectId: string, opened: OpenedPullRequest,
  startedAt: string): Promise<PullRequestRow | null> {
  const repo = (await reposForProject(projectId)).find((linked) => linked.provider === opened.provider &&
    linked.repoFullName.toLowerCase() === opened.repoFullName.toLowerCase());
  if (!repo) return null;
  const pullRequest = await findPullRequestByNumber({ ...repo, number: opened.number })
    ?? await readAtForge(projectId, repo, opened.number);
  if (!pullRequest?.opened_at) return null;
  return Date.parse(pullRequest.opened_at) >= Date.parse(startedAt) - CLOCK_TOLERANCE_MS ? pullRequest : null;
}
