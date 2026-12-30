import "server-only";

import type { RepoProviderId } from "@/lib/repo-providers";
import { parseRepositoryReference } from "@/lib/repository-reference";
import { syncRepoPullRequests } from "@/lib/server/agent/pull-requests";
import { resolveLinkedRepository } from "@/lib/server/agent/repo-access";
import { afterOrNow } from "@/lib/server/after-safe";
import {
  releaseProviderOperation,
  reserveProviderOperation,
  type ProviderOperationReservation,
} from "@/lib/server/provider-operation-guard";
import type { CandidateRepo, ProjectGitLink } from "@/lib/types";
import { syncDefaultBranchCommits } from "./commit-ingest";
import { getUserConnection, listUserConnections } from "./connections";
import { isDemoForgeEnabled } from "./demo-forge-flag";
import { bindRepo, getProjectLinks, listCandidateRepos } from "./repo-links";

/**
 * Linking a repository to a project, for the settings route, the MCP server
 * and Numo (MIN-1309). A link goes through a GitHub or GitLab account the
 * owner connected to minddy: an address alone gives access to nothing, so an
 * agent names a repository and minddy looks for it among those that account
 * lets it see. The caller has checked that `userId` owns the project.
 */

/**
 * Scans the pull requests of the repository just linked (MIN-143). Best
 * effort: the link succeeded, and `/api/pull-requests` catches up anyway.
 */
async function backfillRepoPullRequests(projectId: string, link: ProjectGitLink): Promise<void> {
  try {
    const target = await resolveLinkedRepository(projectId,
      { provider: link.provider, externalRepoId: link.external_repo_id });
    if (!target) return;
    const { count, truncated } = await syncRepoPullRequests({
      provider: target.provider,
      repoFullName: target.repoFullName,
      token: target.token,
      connectionSource: target.connectionSource,
    });
    if (truncated) {
      console.warn(`[git-link] ${target.repoFullName}: ${count} pull requests ingested; pagination stopped`);
    }
    // Note where the default branch stands now, on the sweep row the scan
    // just wrote: the first push after linking is then read as new work,
    // even when no webhook brings it (MIN-1067).
    await syncDefaultBranchCommits(target);
  } catch (err) {
    console.error("[git-link] pull request backfill failed:", (err as Error).message);
  }
}

/**
 * How many repositories a person can link, import or stop importing per hour
 * and per forge. The count covers all their projects, and one project can link
 * a whole organization's repositories in a row (MIN-1337).
 */
export const REPOSITORY_OPERATIONS_PER_HOUR = 60;

interface BackfillScope {
  actorId: string;
  provider: RepoProviderId;
  projectId: string;
  externalRepoId: string;
  kind: "issues" | "pull_requests";
}

function backfillLease({ actorId, provider, projectId, externalRepoId, kind }: BackfillScope) {
  return {
    actorId,
    provider,
    operation: `${kind}_backfill`,
    resourceKey: `project:${projectId}:repo:${externalRepoId}:${kind}`,
  };
}

/**
 * Admits the import of a repository's issues or pull requests. Only
 * `reserved` starts one: `deduplicated` means it already runs.
 */
export async function reserveBackfill(params: BackfillScope): Promise<ProviderOperationReservation> {
  const reservation = await reserveProviderOperation({
    ...backfillLease(params),
    limit: REPOSITORY_OPERATIONS_PER_HOUR,
    windowSeconds: 3600,
    dedupeSeconds: 120,
  });
  if (reservation.state === "unavailable") {
    console.error(`[git-link] ${params.kind} backfill admission unavailable`);
  }
  return reservation;
}

/** Gives back an admission whose import will not start. */
export async function releaseBackfill(params: BackfillScope): Promise<void> {
  await releaseProviderOperation(backfillLease(params));
}

type Refused = { ok: false; reason: "rate_limited"; retryAfter: number } | { ok: false; reason: "database" };

export type BindRepositoryResult =
  | { ok: true; link: ProjectGitLink }
  | Refused
  | { ok: false; reason: "connectionNotFound" | "repoNotFound" | "repoNameConflict"; status: number }
  | { ok: false; reason: "forge"; message: string };

/**
 * Links one repository of a connection the person holds, then brings in its
 * pull requests once the answer left: the webhook announces only what moves
 * after the link, so without that scan the list would open empty.
 */
export async function bindRepositoryToProject({ projectId, userId, connectionId, externalRepoId }: {
  projectId: string;
  userId: string;
  connectionId: string;
  externalRepoId: string;
}): Promise<BindRepositoryResult> {
  const connection = await getUserConnection(userId, connectionId);
  if (!connection) return { ok: false, reason: "connectionNotFound", status: 404 };
  const lease = {
    actorId: userId,
    provider: connection.provider,
    operation: "repository_bind",
    resourceKey: `connection:${connection.id}:repo:${externalRepoId}`,
  };
  const reservation = await reserveProviderOperation({
    ...lease, limit: REPOSITORY_OPERATIONS_PER_HOUR, windowSeconds: 3600, dedupeSeconds: 120,
  });
  if (reservation.state === "unavailable") return { ok: false, reason: "database" };
  if (reservation.state !== "reserved") {
    return { ok: false, reason: "rate_limited", retryAfter: reservation.retryAfter };
  }
  try {
    const result = await bindRepo({ projectId, userId, connectionId, externalRepoId });
    if (!result.ok) return { ok: false, reason: result.errorKey, status: result.status };
    const backfill = await reserveBackfill({
      actorId: userId, provider: result.link.provider, projectId, externalRepoId, kind: "pull_requests",
    });
    if (backfill.state === "reserved") {
      afterOrNow(() => backfillRepoPullRequests(projectId, result.link));
    }
    return { ok: true, link: result.link };
  } catch (err) {
    return { ok: false, reason: "forge", message: (err as Error).message };
  } finally {
    await releaseProviderOperation(lease);
  }
}

/** A repository a connected account lets minddy see. */
export interface AccessibleRepository {
  provider: RepoProviderId;
  fullName: string;
  defaultBranch: string | null;
  connectionId: string;
  externalRepoId: string;
}

export type AccessibleRepositories =
  | {
      ok: true;
      /** The forges the person connected, among those asked for. */
      connected: RepoProviderId[];
      repositories: AccessibleRepository[];
      /** Accounts whose repositories could not be read now, such as one whose access was revoked. */
      unreadable: Array<{ provider: RepoProviderId; account: string | null }>;
    }
  | Refused;

/** The repositories of every GitHub and GitLab account the person connected, or of one forge. */
export async function listAccessibleRepositories(userId: string,
  provider: RepoProviderId | null = null): Promise<AccessibleRepositories> {
  const all = await listUserConnections(userId);
  if (!all) return { ok: false, reason: "database" };
  const connections = all.filter((connection) =>
    (!provider || connection.provider === provider) && (!connection.demo || isDemoForgeEnabled()));

  const repositories = new Map<string, AccessibleRepository>();
  const unreadable: Array<{ provider: RepoProviderId; account: string | null }> = [];
  for (const { id, provider: forge, account_login: account } of connections) {
    const connection = await getUserConnection(userId, id);
    if (!connection) continue;
    const reservation = await reserveProviderOperation({
      actorId: userId,
      provider: forge,
      operation: "repository_enumeration",
      resourceKey: `connection:${id}`,
      limit: 30,
      windowSeconds: 60,
    });
    if (reservation.state === "unavailable") return { ok: false, reason: "database" };
    if (reservation.state !== "reserved") {
      return { ok: false, reason: "rate_limited", retryAfter: reservation.retryAfter };
    }
    let candidates: CandidateRepo[];
    try {
      candidates = await listCandidateRepos(connection);
    } catch (err) {
      console.error("[project-repository] repository list failed:", (err as Error).message);
      unreadable.push({ provider: forge, account });
      continue;
    }
    for (const repo of candidates) {
      const key = `${forge}:${repo.external_repo_id}`;
      // Two accounts may see the same repository: the latest connection wins.
      if (repositories.has(key)) continue;
      repositories.set(key, {
        provider: forge, fullName: repo.full_name, defaultBranch: repo.default_branch,
        connectionId: id, externalRepoId: repo.external_repo_id,
      });
    }
  }
  return {
    ok: true,
    connected: [...new Set(connections.map((connection) => connection.provider))],
    repositories: [...repositories.values()],
    unreadable,
  };
}

export type FindRepositoryResult =
  | { ok: true; repository: AccessibleRepository }
  | Refused
  | { ok: false; reason: "invalid_reference" }
  /** No account of that forge (`provider`), or none at all, is connected. */
  | { ok: false; reason: "not_connected"; provider: RepoProviderId | null }
  | { ok: false; reason: "not_accessible" | "unreadable" }
  /** GitHub and GitLab both hold a repository of that name. */
  | { ok: false; reason: "ambiguous" };

/** Finds the repository an address or a name designates, among those the person's accounts can see. */
export async function findAccessibleRepository(userId: string, reference: string): Promise<FindRepositoryResult> {
  const wanted = parseRepositoryReference(reference);
  if (!wanted) return { ok: false, reason: "invalid_reference" };
  const listed = await listAccessibleRepositories(userId, wanted.provider);
  if (!listed.ok) return listed;
  if (listed.connected.length === 0) return { ok: false, reason: "not_connected", provider: wanted.provider };
  const name = wanted.fullName.toLowerCase();
  const matches = listed.repositories.filter((repo) => repo.fullName.toLowerCase() === name);
  if (matches.length > 1) return { ok: false, reason: "ambiguous" };
  if (matches.length === 1) return { ok: true, repository: matches[0] };
  return { ok: false, reason: listed.unreadable.length > 0 ? "unreadable" : "not_accessible" };
}

export type LinkRepositoryResult =
  | { ok: true; link: ProjectGitLink }
  | Exclude<FindRepositoryResult, { ok: true }>
  | Exclude<BindRepositoryResult, { ok: true }>;

/**
 * Links the repository a person or an agent named, next to those the project
 * already links (MIN-1337). One already linked is left as it is.
 */
export async function linkRepositoryByReference({ projectId, userId, repository }: {
  projectId: string;
  userId: string;
  repository: string;
}): Promise<LinkRepositoryResult> {
  const found = await findAccessibleRepository(userId, repository);
  if (!found.ok) return found;
  const { provider, connectionId, externalRepoId } = found.repository;
  const linked = (await getProjectLinks(projectId)).find((link) =>
    link.provider === provider && link.external_repo_id === externalRepoId);
  return linked ? { ok: true, link: linked } : bindRepositoryToProject({ projectId, userId, connectionId, externalRepoId });
}
