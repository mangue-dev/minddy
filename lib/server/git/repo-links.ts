import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import type { RepoProviderId } from "@/lib/repo-providers";
import type { CandidateRepo, ProjectGitLink } from "@/lib/types";
import { getUserConnection } from "./connections";
import { listInstallationRepositories } from "./github-app";
import { forgeProviderForConnection } from "./forge-provider";
import { getGitlabAccessToken, listGitlabProjects } from "./gitlab-app";
import { isForgeRelayClientConfigured } from "@/lib/server/forge-relay/client";
import { pushRelayLinkEvent } from "@/lib/server/forge-relay/link-push";
import { decodeRepositoryName, registerRepositoryName,
  shouldProtectRepositoryNames } from "./repository-name-content";
import { decodeDefaultBranch,encodeDefaultBranch,
  shouldEncryptDefaultBranch } from "./default-branch-content";
import { assertDemoForgeEnabled, isDemoConnectionSource } from "./demo-forge-flag";
import { listDemoCandidateRepos, purgeDemoRepository } from "./demo-connections";

/**
 * Access to project link ↔ repository (project_git_links) — MIN-47. Customer service;
 * the gate owner is done at the route level (getProjectAccess). A project can only
 * link one repository (UNIQUE constraint on project_id).
 */

interface LinkRow {
  id: string;
  provider: string;
  connection_id: string;
  external_repo_id: string;
  repo_owner: string | null;
  repo_name: string | null;
  repo_full_name: string | null;
  repo_previous_names: string[] | null;
  default_branch: string | null;
  issue_sync_enabled: boolean | null;
  issue_sync_backfilled_at: string | null;
  created_at: string;
}

/** Current link of the project (with the login of the connected account), or null. */
export async function getProjectLink(
  projectId: string,
): Promise<ProjectGitLink | null> {
  const supabase = getServiceClient();
  const { data } = await supabase
    .from("project_git_links")
    .select(
      "id, provider, connection_id, external_repo_id, repo_owner, repo_name, repo_full_name, repo_previous_names, default_branch, issue_sync_enabled, issue_sync_backfilled_at, created_at, git_connections(account_login, source)",
    )
    .eq("project_id", projectId)
    .maybeSingle();
  if (!data) return null;
  // Embedded to-one relationship: object at runtime, cast via unknown (see Supabase).
  const row = data as unknown as LinkRow & {
    git_connections: { account_login: string | null; source: string | null } | null;
  };
  const repoFullName = await decodeRepositoryName(row.provider,
    row.repo_full_name);
  const previousNames = await Promise.all((row.repo_previous_names ?? [])
    .map((name) => decodeRepositoryName(row.provider,name)));
  const lastSlash = repoFullName?.lastIndexOf("/") ?? -1;
  return {
    id: row.id,
    provider: row.provider as RepoProviderId,
    connection_id: row.connection_id,
    external_repo_id: row.external_repo_id,
    repo_owner: row.repo_owner ?? (lastSlash>0
      ? repoFullName!.slice(0,lastSlash) : null),
    repo_name: row.repo_name ?? (lastSlash>0
      ? repoFullName!.slice(lastSlash+1) : null),
    repo_full_name: repoFullName,
    repo_previous_names: previousNames.filter((name): name is string =>
      typeof name==="string"),
    default_branch: await decodeDefaultBranch(projectId,row.default_branch),
    account_login: row.git_connections?.account_login ?? null,
    demo: isDemoConnectionSource(row.git_connections?.source),
    issue_sync_enabled: row.issue_sync_enabled === true,
    issue_sync_backfilled_at: row.issue_sync_backfilled_at,
    created_at: row.created_at,
  };
}

/**
 * Lists the candidate repositories of a connection (dispatch by provider). Used by
 * the repository selector. Raised if the provider is unknown or the API call fails.
 *
 * The GitHub token comes from the ForgeProvider seam (docs/managed-forge-relay-plan.md):
 * a RELAYED connection (`source: "relay"`) mints through the Cloud control plane —
 * minting locally would fail on a relay-only instance (no local app key) and hit the
 * wrong App in a mixed setup.
 */
const candidateRepoEnumerations = new Map<string, Promise<CandidateRepo[]>>();

export async function listCandidateRepos(
  connection: {
    id: string;
    provider: RepoProviderId;
    installation_id: number | null;
    source?: string | null;
    account_login?: string | null;
  },
): Promise<CandidateRepo[]> {
  const running = candidateRepoEnumerations.get(connection.id);
  if (running) return running;
  const enumeration = enumerateCandidateRepos(connection).finally(() => {
    if (candidateRepoEnumerations.get(connection.id) === enumeration) {
      candidateRepoEnumerations.delete(connection.id);
    }
  });
  candidateRepoEnumerations.set(connection.id, enumeration);
  return enumeration;
}

async function enumerateCandidateRepos(
  connection: {
    id: string;
    provider: RepoProviderId;
    installation_id: number | null;
    source?: string | null;
    account_login?: string | null;
  },
): Promise<CandidateRepo[]> {
  // A demo connection offers its fixed fake repositories (MIN-1094).
  if (isDemoConnectionSource(connection.source)) {
    assertDemoForgeEnabled();
    if (!connection.account_login) throw new Error("Demo connection is missing its login");
    return listDemoCandidateRepos(connection.account_login);
  }
  if (connection.provider === "github") {
    if (connection.installation_id == null) {
      throw new Error("GitHub connection is missing its installation id");
    }
    const forge = forgeProviderForConnection(connection.source);
    const repos = await listInstallationRepositories(
      connection.installation_id,
      forge.getInstallationToken,
    );
    return repos.map((r) => ({
      external_repo_id: String(r.id),
      owner: r.owner,
      name: r.name,
      full_name: r.fullName,
      default_branch: r.defaultBranch,
    }));
  }
  // gitlab
  const token = await getGitlabAccessToken(connection.id);
  const projects = await listGitlabProjects(token);
  return projects.map((p) => ({
    external_repo_id: p.id,
    owner: p.pathWithNamespace.includes("/")
      ? p.pathWithNamespace.slice(0, p.pathWithNamespace.lastIndexOf("/"))
      : null,
    name: p.name,
    full_name: p.pathWithNamespace,
    default_branch: p.defaultBranch,
  }));
}

export type BindResult =
  | { ok: true; link: ProjectGitLink }
  | {
      ok: false;
      errorKey: "connectionNotFound" | "repoNotFound" | "repoNameConflict";
      status: number;
    };

/**
 * Links a repository to a project. Verifies that the connection belongs to the user,
 * re-lists the candidates to find the SERVER METADATA of the repository (never trusting the client values) and upserts the binding (unique per project).
 */
export async function bindRepo(params: {
  projectId: string;
  userId: string;
  connectionId: string;
  externalRepoId: string;
}): Promise<BindResult> {
  const connection = await getUserConnection(params.userId, params.connectionId);
  if (!connection) {
    return { ok: false, errorKey: "connectionNotFound", status: 404 };
  }

  const candidates = await listCandidateRepos(connection);
  const repo = candidates.find(
    (c) => c.external_repo_id === params.externalRepoId,
  );
  if (!repo) {
    return { ok: false, errorKey: "repoNotFound", status: 404 };
  }

  const supabase = getServiceClient();
  const previousLink = await getProjectLink(params.projectId);
  const nowIso = new Date().toISOString();
  const protectNames = await shouldProtectRepositoryNames(supabase);
  const storedName = protectNames
    ? await registerRepositoryName(connection.provider,repo.full_name)
    : repo.full_name;
  // Pull requests and their policies find a repository by its name. A name
  // still held by another project's link to a different repository (a
  // recycled or renamed namespace) would let this link read that project's
  // pull requests (MIN-1106).
  const { data: homonyms, error: homonymError } = await supabase
    .from("project_git_links")
    .select("project_id")
    .eq("provider", connection.provider)
    .eq("repo_full_name", storedName)
    .neq("external_repo_id", repo.external_repo_id)
    .neq("project_id", params.projectId)
    .limit(1);
  if (homonymError) throw new Error(homonymError.message);
  if ((homonyms ?? []).length > 0) {
    return { ok: false, errorKey: "repoNameConflict", status: 409 };
  }
  const previousNames = previousLink?.provider === connection.provider &&
    previousLink.external_repo_id === repo.external_repo_id
    ? previousLink.repo_previous_names ?? [] : [];
  const storedPreviousNames = protectNames
    ? await Promise.all(previousNames.map((name) =>
        registerRepositoryName(connection.provider,name)))
    : previousNames;
  const defaultBranch = await shouldEncryptDefaultBranch(supabase)
    ? await encodeDefaultBranch(params.projectId,repo.default_branch)
    : repo.default_branch;
  const values = {
    project_id: params.projectId,
    connection_id: connection.id,
    provider: connection.provider,
    installation_id: connection.installation_id,
    external_repo_id: repo.external_repo_id,
    repo_owner: protectNames ? null : repo.owner,
    repo_name: protectNames ? null : repo.name,
    repo_full_name: storedName,
    repo_previous_names: storedPreviousNames,
    default_branch: defaultBranch,
    created_by: params.userId,
    updated_at: nowIso,
  };

  const { error } = await supabase
    .from("project_git_links")
    .upsert(values, { onConflict: "project_id" });
  if (error) {
    throw new Error(error.message || "Failed to bind repository");
  }

  const link = await getProjectLink(params.projectId);
  if (!link) throw new Error("Failed to read bound repository");

  // Link lifecycle sync (docs/managed-forge-relay-plan.md): a RELAYED link is
  // pushed to the control-plane mirror, which authorizes token mints. Local
  // links never touch the relay — not even to announce a repo name.
  if (
    isForgeRelayClientConfigured() &&
    connection.source === "relay" &&
    link.repo_full_name
  ) {
    await pushRelayLinkEvent({
      event: "linked",
      provider: link.provider,
      repoId: link.external_repo_id,
      repo: link.repo_full_name,
      connectionId: link.connection_id,
    });
  }

  return { ok: true, link };
}

/** Unbinds a project repository. Returns false if no binding existed. */
export async function unlinkProject(projectId: string): Promise<boolean> {
  const supabase = getServiceClient();
  const { data } = await supabase
    .from("project_git_links")
    .delete()
    .eq("project_id", projectId)
    .select(
      "id, provider, external_repo_id, repo_full_name, connection_id, git_connections(source)",
    )
    .maybeSingle();
  if (!data) return false;
  // Embedded to-one relationship: object at runtime, cast via unknown.
  const removed = data as unknown as {
    id: string;
    provider: string;
    external_repo_id: string;
    repo_full_name: string | null;
    connection_id: string;
    git_connections: { source: string | null } | null;
  };
  const connectionSource = removed.git_connections?.source ?? null;

  // A demo repository linked to no other project is forgotten with its pull
  // requests: linking it again starts from the fixtures (MIN-1094).
  if (isDemoConnectionSource(connectionSource) && removed.repo_full_name) {
    const { count } = await supabase.from("project_git_links")
      .select("id", { count: "exact", head: true })
      .eq("connection_id", removed.connection_id)
      .eq("external_repo_id", removed.external_repo_id);
    if (!count) {
      await purgeDemoRepository({
        connectionId: removed.connection_id,
        provider: removed.provider,
        repoFullName: (await decodeRepositoryName(removed.provider, removed.repo_full_name))!,
      });
    }
  }

  // Only RELAYED links are announced to the control-plane mirror (the
  // snapshot inside the push is filtered the same way).
  if (
    isForgeRelayClientConfigured() &&
    connectionSource === "relay" &&
    removed.repo_full_name
  ) {
    await pushRelayLinkEvent({
      event: "unlinked",
      provider: removed.provider,
      repoId: removed.external_repo_id,
      repo: (await decodeRepositoryName(removed.provider,
        removed.repo_full_name))!,
      connectionId: removed.connection_id,
    });
  }
  return true;
}
