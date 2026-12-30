import "server-only";

import { parseCommitRef, commitShaMatches } from "@/lib/commit-ref";
import { forgeCommitUrl } from "@/lib/issue-code-work";
import type { IssueStatus } from "@/lib/issue-constants";
import {
  COMMIT_LINKED_EVENT,
  COMMIT_UNLINKED_EVENT,
  forgeActorValue,
} from "@/lib/pr-events";
import type { PullRequestCommit } from "@/lib/pull-request-contract";
import { ForgeApiError, forgeFor } from "@/lib/server/agent/forge";
import { readIssueStatus, syncIssueStatusFromForgeWork } from "@/lib/server/agent/issue-status-sync";
import { issueRefsFromCommit } from "@/lib/server/agent/pr-ingest-core";
import {
  findPullRequest,
  listPullRequestsForIssues,
  rowProvider,
  type PullRequestRow,
} from "@/lib/server/agent/pull-requests";
import { listProjectRepositories, type LinkedRepository } from "@/lib/server/agent/repo-access";
import { insertEvents } from "@/lib/server/issue-events";
import { issueStore } from "@/lib/server/issue-store";
import { getServiceClient } from "@/lib/supabase-service";
import { shouldEncryptCodeWorkContent } from "./commit-content";
import { fromForgeCommit, storeCommit } from "./commit-ingest";
import type { CommitLinkRefusal, CommitUnlinkRefusal } from "./commit-link-copy";
import { commitTitle } from "./push-core";

/**
 * Manual commit links (MIN-1069), the commit form of `linkPullRequestToIssue`:
 * shared by the app, Numo and the MCP. Callers authorize the issue and the
 * write; this module reads the forge and writes with the service key.
 *
 * Ingestion links a commit on its own when its message names the issue. This
 * catches the ones it missed. The rule that keeps one piece of work from being
 * counted twice: work that goes through a pull request is linked as that pull
 * request, whose commits are already its own. A commit that belongs to a pull
 * request linked to the issue is refused, and the refusal names the pull
 * request.
 */

export type { CommitLinkRefusal, CommitUnlinkRefusal } from "./commit-link-copy";

/** The pull request a refusal sends the caller to. */
export interface OwningPullRequest {
  id: string;
  number: number;
  url: string | null;
}

export interface LinkedCommit {
  sha: string;
  title: string | null;
  url: string;
  onDefaultBranch: boolean;
  closes: boolean;
}

export type CommitLinkResult =
  | {
      ok: true;
      /** The commit was already linked as asked: nothing was written. */
      already: boolean;
      commit: LinkedCommit;
      /** The issue's status after the link, null when it could not be read. */
      status: IssueStatus | null;
    }
  | { ok: false; code: CommitLinkRefusal; pullRequest?: OwningPullRequest };

export type CommitUnlinkResult =
  | { ok: true; sha: string }
  | { ok: false; code: CommitUnlinkRefusal; pullRequest?: OwningPullRequest };

/** Who made the gesture, for the activity line. */
export interface CommitLinkOrigin {
  viaAssistant?: boolean;
  viaMcp?: boolean;
  apiKeyId?: string | null;
}

function originColumns(origin: CommitLinkOrigin | undefined) {
  return {
    ...(origin?.viaAssistant ? { via_assistant: true } : {}),
    ...(origin?.viaMcp ? { via_mcp: true, api_key_id: origin.apiKeyId ?? null } : {}),
  };
}

function owningView(pr: Pick<PullRequestRow, "id" | "number" | "url">): OwningPullRequest {
  return { id: pr.id, number: pr.number, url: pr.url };
}

/**
 * The pull request linked to the issue that carries this commit: the one
 * whose merge produced it, or one the forge lists for it. Only pull requests
 * of the commit's repository can carry it.
 */
async function owningPullRequest(opts: {
  repo: LinkedRepository;
  issueId: string;
  sha: string;
}): Promise<OwningPullRequest | null> {
  const { repo, issueId, sha } = opts;
  const linked = ((await listPullRequestsForIssues([issueId])).get(issueId) ?? [])
    .filter((pr) => rowProvider(pr) === repo.provider &&
      pr.repo_full_name.toLowerCase() === repo.repoFullName.toLowerCase());
  if (linked.length === 0) return null;

  const { data, error } = await getServiceClient().from("pull_requests")
    .select("id, merge_commit_shas")
    .in("id", linked.map((pr) => pr.id));
  if (error) throw new Error("Unable to read merge commits");
  for (const row of (data ?? []) as Array<{ id: string; merge_commit_shas: string[] | null }>) {
    if ((row.merge_commit_shas ?? []).includes(sha)) {
      const pr = linked.find((candidate) => candidate.id === row.id);
      if (pr) return owningView(pr);
    }
  }

  const numbers = await forgeFor(repo).listCommitPullRequestNumbers({
    token: repo.token, repoFullName: repo.repoFullName, sha,
  });
  const pr = linked.find((candidate) => numbers.includes(candidate.number));
  return pr ? owningView(pr) : null;
}

/** The pull request a stored commit is attached to, its sealed URL decoded. */
async function storedPullRequest(id: string): Promise<OwningPullRequest> {
  const row = await findPullRequest(id);
  return row ? owningView(row) : { id, number: 0, url: null };
}

/** Whether the default branch contains the commit: it has nothing the branch lacks. */
async function isOnDefaultBranch(repo: LinkedRepository, sha: string): Promise<boolean> {
  const { commits } = await forgeFor(repo).compareCommits({
    token: repo.token,
    repoFullName: repo.repoFullName,
    base: repo.defaultBranch,
    head: sha,
  });
  return commits.length === 0;
}

/** `"MIN-42"`, the reference a commit message would use for this issue. */
async function issueIdentifier(issueId: string, projectId: string): Promise<string | null> {
  const service = getServiceClient();
  const [{ data: issue }, { data: project }] = await Promise.all([
    issueStore(service).select("number").eq("id", issueId).maybeSingle(),
    service.from("projects").select("key").eq("id", projectId).maybeSingle(),
  ]);
  const number = (issue as { number?: number } | null)?.number;
  const key = (project as { key?: string } | null)?.key;
  return number && key ? `${key}-${number}` : null;
}

/**
 * The commit a reference names among the project's repositories. A URL names
 * one of them; a SHA is looked for in each, and one that several repositories
 * have (a fork, a copied history) is refused rather than guessed.
 */
async function findCommit(projectId: string, parsed: NonNullable<ReturnType<typeof parseCommitRef>>):
  Promise<{ ok: true; repo: LinkedRepository; read: PullRequestCommit } | { ok: false; code: CommitLinkRefusal }> {
  const linked = await listProjectRepositories(projectId);
  if (linked.length === 0) return { ok: false, code: "no_repository" };
  const repositories = parsed.provider
    ? linked.filter((repository) => repository.provider === parsed.provider &&
        repository.repoFullName?.toLowerCase() === parsed.repoFullName?.toLowerCase())
    : linked;
  if (repositories.length === 0) return { ok: false, code: "commit_outside_repo" };
  const reads = await Promise.allSettled(repositories.map(async (repository) => {
    const repo = await repository.resolve();
    return repo && {
      repo,
      read: await forgeFor(repo).getCommit({
        token: repo.token, repoFullName: repo.repoFullName, sha: parsed.sha,
      }),
    };
  }));
  const [commit, another] = reads.flatMap((result) => {
    if (result.status === "rejected" || !result.value?.read) return [];
    return [{ repo: result.value.repo, read: result.value.read }];
  });
  if (!commit) {
    // A repository that did not answer may hold it: never "not found" then.
    const failed = reads.find((result) => result.status === "rejected");
    if (failed) throw failed.reason;
    if (reads.some((result) => result.status === "fulfilled" && !result.value)) {
      throw new ForgeApiError("Unable to reach the linked repository", 502);
    }
    return { ok: false, code: "commit_not_found" };
  }
  return another ? { ok: false, code: "commit_in_several_repositories" } : { ok: true, ...commit };
}

/**
 * Links a commit of one of the project's repositories to an issue. Idempotent: the
 * same link again changes nothing and reports `already`. Asking `closes` on a
 * commit linked without it adds it.
 *
 * The status follows as for a pushed commit: a link starts the issue, and a
 * closing commit on the default branch completes it.
 */
export async function linkCommitToIssue(opts: {
  /** Issue already authorized by the caller (existing, visible, not trashed, writable). */
  issue: { id: string; projectId: string };
  /** SHA, short or full, or the commit's URL on the forge. */
  ref: unknown;
  /** The commit completes the issue, whatever its message says. */
  closes?: boolean;
  actorId: string;
  origin?: CommitLinkOrigin;
}): Promise<CommitLinkResult> {
  const { issue } = opts;
  const parsed = parseCommitRef(opts.ref);
  if (!parsed) return { ok: false, code: "invalid_commit_ref" };
  const found = await findCommit(issue.projectId, parsed);
  if (!found.ok) return found;
  const { repo, read } = found;
  const sha = read.sha;
  const service = getServiceClient();

  const { data: existingRow, error: existingError } = await service.from("issue_commits")
    .select("id, closes, on_default_branch, pull_request_id")
    .eq("issue_id", issue.id)
    .eq("provider", repo.provider)
    .eq("external_repo_id", repo.externalRepoId)
    .eq("sha", sha)
    .maybeSingle();
  if (existingError) throw new Error("Unable to read issue commits");
  const existing = existingRow as {
    id: string; closes: boolean; on_default_branch: boolean; pull_request_id: string | null;
  } | null;
  if (existing?.pull_request_id) {
    return {
      ok: false, code: "commit_in_pull_request",
      pullRequest: await storedPullRequest(existing.pull_request_id),
    };
  }
  const owner = await owningPullRequest({ repo, issueId: issue.id, sha });
  if (owner) return { ok: false, code: "commit_in_pull_request", pullRequest: owner };

  const [onDefaultBranch, identifier] = await Promise.all([
    isOnDefaultBranch(repo, sha),
    issueIdentifier(issue.id, issue.projectId),
  ]);
  const key = identifier?.slice(0, identifier.lastIndexOf("-"));
  const closesByMessage = !!identifier && !!key &&
    issueRefsFromCommit({ projectKeys: [key], message: read.message })
      .some((ref) => ref.ref === identifier && ref.closes);
  const closes = opts.closes === true || closesByMessage;
  const view: LinkedCommit = {
    sha,
    title: commitTitle(read.message) || null,
    url: forgeCommitUrl(repo.provider, repo.repoFullName, sha),
    onDefaultBranch: onDefaultBranch || !!existing?.on_default_branch,
    closes: closes || !!existing?.closes,
  };

  if (existing && (existing.closes || !closes) &&
      (existing.on_default_branch || !onDefaultBranch)) {
    return { ok: true, already: true, commit: view, status: await readIssueStatus(issue.id) };
  }

  const stored = await storeCommit({
    push: { provider: repo.provider, externalRepoId: repo.externalRepoId, onDefaultBranch },
    commit: fromForgeCommit(read),
    issueId: issue.id,
    closes,
    pullRequestId: null,
    encrypt: await shouldEncryptCodeWorkContent(),
  });
  if (!stored) throw new Error("Unable to store the commit");

  if (!existing) {
    // The link is this commit's announcement: a later push that brings it
    // writes no "pushed" line of its own.
    if (stored.id) {
      const { error } = await service.from("issue_commits")
        .update({ announced_at: new Date().toISOString() })
        .eq("id", stored.id).is("announced_at", null);
      if (error) console.error("[commit-link] commit_announce_failed", error.code);
    }
    await insertEvents(service, [{
      issue_id: issue.id,
      actor_id: opts.actorId,
      type: COMMIT_LINKED_EVENT,
      from_value: forgeActorValue(repo.provider, null),
      to_value: sha,
      ...originColumns(opts.origin),
    }]);
  }

  await syncIssueStatusFromForgeWork({
    issueId: issue.id,
    actorId: opts.actorId,
    signal: { kind: "commits", closesOnDefaultBranch: view.onDefaultBranch && view.closes },
  });
  return { ok: true, already: false, commit: view, status: await readIssueStatus(issue.id) };
}

/**
 * Unlinks a commit from an issue. The status stays, as when a pull request
 * is unlinked. A commit attached to a pull request is that pull request's:
 * the refusal names it.
 */
export async function unlinkCommitFromIssue(opts: {
  issue: { id: string; projectId: string };
  ref: unknown;
  actorId: string;
  origin?: CommitLinkOrigin;
}): Promise<CommitUnlinkResult> {
  const parsed = parseCommitRef(opts.ref);
  if (!parsed) return { ok: false, code: "invalid_commit_ref" };
  const service = getServiceClient();
  const { data, error } = await service.from("issue_commits")
    .select("id, provider, external_repo_id, sha, pull_request_id")
    .eq("issue_id", opts.issue.id);
  if (error) throw new Error("Unable to read issue commits");
  const named = ((data ?? []) as Array<{
    id: string; provider: string; external_repo_id: string; sha: string; pull_request_id: string | null;
  }>).filter((row) => commitShaMatches(row.sha, parsed.sha) &&
    (!parsed.provider || row.provider === parsed.provider));
  if (named.length === 0) return { ok: false, code: "commit_not_linked" };
  if (new Set(named.map((row) => row.sha)).size > 1) {
    return { ok: false, code: "commit_ambiguous" };
  }
  // The same commit can be linked from several repositories, a fork's and its
  // origin's: a URL names one. One of a repository unlinked or renamed since
  // names none, and stands only when a single link has the SHA.
  let matches = named;
  if (parsed.repoFullName) {
    const repository = (await listProjectRepositories(opts.issue.projectId)).find((linked) =>
      linked.provider === parsed.provider &&
      linked.repoFullName?.toLowerCase() === parsed.repoFullName?.toLowerCase());
    if (repository) matches = named.filter((row) => row.external_repo_id === repository.externalRepoId);
    if (matches.length === 0) return { ok: false, code: "commit_not_linked" };
  }
  const [row, another] = matches;
  if (another) return { ok: false, code: "commit_in_several_repositories" };
  if (row.pull_request_id) {
    return {
      ok: false, code: "commit_in_pull_request",
      pullRequest: await storedPullRequest(row.pull_request_id),
    };
  }

  const { error: deleteError } = await service.from("issue_commits")
    .delete().eq("id", row.id);
  if (deleteError) throw new Error("Unable to unlink the commit");
  await insertEvents(service, [{
    issue_id: opts.issue.id,
    actor_id: opts.actorId,
    type: COMMIT_UNLINKED_EVENT,
    from_value: forgeActorValue(rowProvider(row), null),
    to_value: row.sha,
    ...originColumns(opts.origin),
  }]);
  return { ok: true, sha: row.sha };
}
