import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess } from "@/lib/server/project-access";
import { forgeProviderForConnection } from "@/lib/server/git/forge-provider";
import { mintLinkedRepositoryToken } from "@/lib/server/git/linked-repository-token";
import type { RepoProviderId } from "@/lib/repo-providers";
import { decodeRepositoryName, repositoryNameToken,
  shouldProtectRepositoryNames } from
  "@/lib/server/git/repository-name-content";
import { decodeDefaultBranch } from "@/lib/server/git/default-branch-content";
import { isDemoConnectionSource, isDemoForgeEnabled } from "@/lib/server/git/demo-forge-flag";
import { demoCredential } from "./demo-forge/model";

/**
 * Forge credentials of the repositories linked to a project (MIN-46, MIN-69):
 * the token server code uses for forge API calls in minddy's name.
 *
 * Read `project_git_links` with its bound connection rather than getProjectLinks(),
 * which does not return the installation ID required to mint the token. Older
 * links may omit that denormalized ID even when the connection still has it.
 * Call again before a later network operation when the credential may have expired.
 */

export interface LinkedRepository {
  provider: RepoProviderId;
  /** `owner/name`. */
  repoFullName: string;
  /** Base branch (fallback "main" if the repository does not expose it). */
  defaultBranch: string;
  /** Forge API token: a repository-scoped installation token on GitHub, the
      linking account's OAuth token on GitLab. A demo connection has none: it
      carries a handle only the demo forge reads (MIN-1094). */
  token: string;
  linkId: string;
  connectionId: string;
  /** `git_connections.source` of the linking connection: `local`, `relay` or
      `demo`. `forgeFor` reads it to pick the forge client. */
  connectionSource: string | null;
  /** Stable forge repository identity; unlike owner/name, it survives renames. */
  externalRepoId: string;
}

interface LinkConnection {
  provider: string;
  source: string | null;
  installation_id: number | null;
}

interface GitLinkRow {
  id: string;
  provider: string;
  connection_id: string;
  installation_id: number | null;
  external_repo_id: string;
  repo_full_name: string | null;
  default_branch: string | null;
  project_id?: string;
  /** Embedded from git_connections; PostgREST types it as an array, the
   * runtime serves a to-one object. */
  git_connections?: LinkConnection | LinkConnection[] | null;
}

function linkConnection(row: GitLinkRow): LinkConnection | null {
  const embedded = row.git_connections;
  if (!embedded) return null;
  return Array.isArray(embedded) ? (embedded[0] ?? null) : embedded;
}

function githubInstallationId(row: GitLinkRow): number | null {
  const connection = linkConnection(row);
  // Recover only from the connection bound by this link's foreign key. Never
  // search another account or installation by repository name.
  const id = row.installation_id ?? (connection?.provider === "github"
    ? connection.installation_id : null);
  return id != null && Number.isSafeInteger(id) && id > 0 ? id : null;
}

const GIT_LINK_COLUMNS =
  "id, project_id, provider, connection_id, installation_id, external_repo_id, repo_full_name, default_branch, git_connections(source, provider, installation_id)";

/** The forge's own name of a repository, or its stable id. */
export type RepositoryKey = { provider: RepoProviderId } & ({ repoFullName: string } | { externalRepoId: string });

/** The project's links, first linked first. */
async function projectLinkRows(projectId: string): Promise<GitLinkRow[]> {
  const { data, error } = await getServiceClient()
    .from("project_git_links")
    .select(GIT_LINK_COLUMNS)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error("Unable to read the project's repositories");
  return (data ?? []) as GitLinkRow[];
}

/**
 * Forge target of one of the project's repositories, or null when the project
 * does not link it or its GitHub installation is unavailable. Other malformed
 * links and unknown providers raise.
 */
export async function resolveLinkedRepository(
  projectId: string,
  repository: RepositoryKey,
): Promise<LinkedRepository | null> {
  for (const row of await projectLinkRows(projectId)) {
    if (row.provider !== repository.provider) continue;
    const matches = "externalRepoId" in repository
      ? row.external_repo_id === repository.externalRepoId
      : (await decodeRepositoryName(row.provider, row.repo_full_name))?.toLowerCase() ===
        repository.repoFullName.toLowerCase();
    if (matches) return targetFromLink(row);
  }
  return null;
}

/**
 * Forge targets of every repository the project links (MIN-1337), first linked
 * first. An unavailable one is left out, so it never hides the others; when
 * none is usable, the error of a malformed link raises.
 */
export async function resolveLinkedRepositories(projectId: string): Promise<LinkedRepository[]> {
  const settled = await Promise.allSettled((await projectLinkRows(projectId)).map(targetFromLink));
  const targets = settled.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : []);
  const failed = settled.find((result) => result.status === "rejected");
  if (failed && targets.length === 0) throw failed.reason;
  if (failed) console.error("[repo-access] linked_repository_unavailable");
  return targets;
}

/**
 * The repository that stands for the project where only one can: the first
 * linked that is usable.
 */
export async function resolveDefaultRepository(projectId: string): Promise<LinkedRepository | null> {
  let failure: unknown = null;
  for (const row of await projectLinkRows(projectId)) {
    try {
      const target = await targetFromLink(row);
      if (target) return target;
    } catch (error) {
      failure ??= error;
    }
  }
  if (failure) throw failure;
  return null;
}

/**
 * Every linked repository, once each, for maintenance that acts in minddy's
 * name with no user behind it (MIN-1067). Several projects may link the same
 * repository: the oldest usable link stands for it. Each entry resolves its
 * forge target on demand, so a caller that stops early mints no token it
 * would not use. A repository with no usable link resolves to null.
 */
export async function listLinkedRepositories(): Promise<Array<{
  key: string;
  resolve: () => Promise<LinkedRepository | null>;
}>> {
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("project_git_links")
    .select(GIT_LINK_COLUMNS)
    .order("created_at", { ascending: true });
  if (error) throw new Error("Unable to list linked repositories");
  const rowsByRepo = new Map<string, GitLinkRow[]>();
  for (const row of (data ?? []) as GitLinkRow[]) {
    const key = `${row.provider}:${row.external_repo_id}`;
    rowsByRepo.set(key, [...(rowsByRepo.get(key) ?? []), row]);
  }
  return [...rowsByRepo].map(([key, rows]) => ({
    key,
    // A link whose installation is gone must not hide another project's
    // working link to the same repository.
    resolve: async () => {
      for (const row of rows) {
        const target = await targetFromLink(row);
        if (target) return target;
      }
      return null;
    },
  }));
}

/**
 * Forge target of a REPOSITORY, for a given user (MIN-143).
 *
 * A pull request belongs to a repository, which several projects can link, so
 * the link must be one whose project this user can access. Without this
 * filter, a member of any project could act on a repository linked elsewhere.
 *
 * Returns null when no accessible project has a usable link to this repository;
 * callers respond with the same 404 used for an inaccessible repository.
 */
export async function resolveLinkedRepositoryForRepo(opts: {
  userId: string;
  provider: RepoProviderId;
  repoFullName: string;
}): Promise<LinkedRepository | null> {
  const target = await resolveLinkedRepositoryWithAccess(opts);
  return target ? target.target : null;
}

/**
 * The same choice, plus whether this user may WRITE through it (MIN-693): a
 * link in a project where they are owner or member is preferred, so a reader
 * in one project and member in another acts through the second. Read-only
 * access still resolves (reads stay open), with `canWrite: false`.
 */
export async function resolveLinkedRepositoryWithAccess(opts: {
  userId: string;
  provider: RepoProviderId;
  repoFullName: string;
}): Promise<{ target: LinkedRepository; canWrite: boolean } | null> {
  const link = await resolveProjectLinkForRepo(opts);
  if (!link) return null;
  const target = await targetFromLink(link.row);
  return target ? { target, canWrite: link.canWrite } : null;
}

/**
 * The projects this user can access that link this repository (MIN-1212):
 * a runner's owner links a folder already on the machine by its remote.
 */
export async function projectsLinkedToRepository(opts: {
  userId: string;
  provider: RepoProviderId;
  repoFullName: string;
}): Promise<string[]> {
  const supabase = getServiceClient();
  const storedName = await shouldProtectRepositoryNames(supabase)
    ? await repositoryNameToken(opts.provider, opts.repoFullName)
    : opts.repoFullName;
  const { data } = await supabase
    .from("project_git_links")
    .select("project_id")
    .eq("provider", opts.provider)
    .eq("repo_full_name", storedName);
  const projectIds: string[] = [];
  for (const row of (data ?? []) as { project_id: string | null }[]) {
    if (row.project_id && await getProjectAccess(opts.userId, row.project_id)) projectIds.push(row.project_id);
  }
  return projectIds;
}

/**
 * The project↔repository link by which this user reaches this repository: a
 * link whose project they can access, a writable one first.
 */
async function resolveProjectLinkForRepo(opts: {
  userId: string;
  provider: RepoProviderId;
  repoFullName: string;
}): Promise<{ row: GitLinkRow; canWrite: boolean } | null> {
  const supabase = getServiceClient();
  const storedName = await shouldProtectRepositoryNames(supabase)
    ? await repositoryNameToken(opts.provider,opts.repoFullName)
    : opts.repoFullName;
  const { data } = await supabase
    .from("project_git_links")
    .select(`${GIT_LINK_COLUMNS}, project_id`)
    .eq("provider", opts.provider)
    .eq("repo_full_name", storedName);

  const rows = (data ?? []) as GitLinkRow[];
  // A writable link wins; the first read-only one is the fallback (MIN-693).
  let readOnly: GitLinkRow | null = null;
  for (const row of rows) {
    if (!row.project_id || !row.repo_full_name) continue;
    const access = await getProjectAccess(opts.userId, row.project_id);
    if (!access) continue;
    // An incomplete link must not hide a usable link in another accessible
    // project, or turn every PR read into an unhandled server exception.
    if (row.provider === "github" && githubInstallationId(row) == null &&
        !isDemoConnectionSource(linkConnection(row)?.source)) continue;
    if (!access.canWrite) {
      readOnly ??= row;
      continue;
    }
    return { row, canWrite: true };
  }
  return readOnly ? { row: readOnly, canWrite: false } : null;
}

/**
 * The minddy token for an already resolved `project_git_links` row.
 *
 * This token always acts in minddy's name: on GitHub the installation token
 * writes as `minddy-app[bot]`. A human gesture (approve, comment, react,
 * merge) goes through `resolveForgeActor` (`lib/server/git/forge-actor.ts`)
 * and the clicking person's own git account instead (MIN-144). GitLab API
 * calls still act as the linked account, the only identity GitLab offers
 * (MIN-146).
 */
async function targetFromLink(row: GitLinkRow): Promise<LinkedRepository | null> {
  const connectionSource = linkConnection(row)?.source ?? null;
  if (isDemoConnectionSource(connectionSource)) return demoTargetFromLink(row);
  const installationId = githubInstallationId(row);
  // Inert fixtures and disconnected installations carry no forge authority.
  // Treat them as unavailable instead of minting a token or throwing a 500.
  if (row.provider === "github" && installationId == null) return null;
  if (!row.repo_full_name) {
    throw new Error("Project git link is missing repo_full_name");
  }
  if (row.provider !== "github" && row.provider !== "gitlab") {
    throw new Error(`Unknown repo provider '${row.provider}'`);
  }
  const repoFullName = (await decodeRepositoryName(row.provider,
    row.repo_full_name))!;
  const token = row.provider === "github"
    ? (await mintLinkedRepositoryToken({
        installationId: installationId!,
        externalRepoId: row.external_repo_id,
        connectionSource,
      })).token
    : await forgeProviderForConnection(connectionSource).getGitlabAccessToken(row.connection_id);
  return {
    provider: row.provider,
    repoFullName,
    defaultBranch: await decodeDefaultBranch(row.project_id!, row.default_branch) ?? "main",
    token,
    linkId: row.id,
    connectionId: row.connection_id,
    connectionSource,
    externalRepoId: row.external_repo_id,
  };
}

/**
 * The target of a demo repository (MIN-1094): no token is minted, the demo
 * forge reads the connection from its handle. With the demo forge disabled the
 * repository is unavailable, never served by the real forge.
 */
async function demoTargetFromLink(row: GitLinkRow): Promise<LinkedRepository | null> {
  if (!isDemoForgeEnabled()) {
    console.warn("[repo-access] demo_link_refused");
    return null;
  }
  if (!row.repo_full_name) throw new Error("Project git link is missing repo_full_name");
  if (row.provider !== "github" && row.provider !== "gitlab") {
    throw new Error(`Unknown repo provider '${row.provider}'`);
  }
  return {
    provider: row.provider,
    repoFullName: (await decodeRepositoryName(row.provider, row.repo_full_name))!,
    defaultBranch: await decodeDefaultBranch(row.project_id!, row.default_branch) ?? "main",
    token: demoCredential(row.connection_id),
    linkId: row.id,
    connectionId: row.connection_id,
    connectionSource: linkConnection(row)?.source ?? null,
    externalRepoId: row.external_repo_id,
  };
}
