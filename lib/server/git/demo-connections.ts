import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import type { RepoProviderId } from "@/lib/repo-providers";
import type { CandidateRepo } from "@/lib/types";
import {
  DEMO_DEFAULT_BRANCH,
  DEMO_REPOSITORIES,
  demoAccountLogin,
  demoRepositoryFor,
} from "@/lib/server/agent/demo-forge/model";
import { deleteDemoRepositoryState } from "@/lib/server/agent/demo-forge/state";
import { assertDemoForgeEnabled, DEMO_CONNECTION_SOURCE } from "./demo-forge-flag";
import { repositoryStorageName } from "./repository-name-content";

/**
 * Demo connections (MIN-1094): `git_connections` rows with the real provider
 * and `source = 'demo'`, so the interface shows them as GitHub or GitLab
 * connections. They hold no token and no installation; the demo forge serves
 * their repositories.
 */

/** The user's demo connection for this provider, created on first use. */
export async function findOrCreateDemoConnection(
  userId: string,
  provider: RepoProviderId,
): Promise<{ id: string; account_login: string }> {
  assertDemoForgeEnabled();
  const service = getServiceClient();
  const login = demoAccountLogin(userId);
  const { data: existing, error: readError } = await service
    .from("git_connections")
    .select("id, account_login")
    .eq("user_id", userId)
    .eq("provider", provider)
    .eq("source", DEMO_CONNECTION_SOURCE)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (readError) throw new Error("Unable to read demo connections");
  if (existing) return { id: existing.id, account_login: existing.account_login ?? login };

  const { data, error } = await service
    .from("git_connections")
    .insert({
      user_id: userId,
      provider,
      source: DEMO_CONNECTION_SOURCE,
      account_login: login,
      account_type: "User",
      repository_selection: "selected",
    })
    .select("id, account_login")
    .single();
  if (error || !data) throw new Error("Unable to create the demo connection");
  return { id: data.id, account_login: data.account_login ?? login };
}

/** The repositories a demo connection offers: a fixed list under its login. */
export function listDemoCandidateRepos(accountLogin: string): CandidateRepo[] {
  return DEMO_REPOSITORIES.map((repo) => ({
    external_repo_id: repo.externalRepoId,
    owner: accountLogin,
    name: repo.name,
    full_name: `${accountLogin}/${repo.name}`,
    default_branch: DEMO_DEFAULT_BRANCH,
  }));
}

/**
 * Forgets a demo repository: its state, its pull requests and its sweep
 * record. A demo repository has no life outside minddy, so unlinking it from
 * its last project, or disconnecting its account, leaves nothing behind.
 */
export async function purgeDemoRepository(opts: {
  connectionId: string;
  provider: string;
  repoFullName: string;
}): Promise<void> {
  const login = opts.repoFullName.slice(0, opts.repoFullName.lastIndexOf("/"));
  const repository = demoRepositoryFor(login, opts.repoFullName);
  if (!repository) return;
  const service = getServiceClient();
  const storedName = await repositoryStorageName(opts.provider, opts.repoFullName, false, service);
  const pulls = await service.from("pull_requests").delete()
    .eq("provider", opts.provider).eq("repo_full_name", storedName);
  const syncs = await service.from("pull_request_syncs").delete()
    .eq("provider", opts.provider).eq("repo_full_name", storedName);
  if (pulls.error || syncs.error) throw new Error("Unable to delete demo pull requests");
  await deleteDemoRepositoryState(opts.connectionId, repository.externalRepoId);
}

/** Every repository of a demo connection, before the connection goes. */
export async function purgeDemoConnection(connection: {
  id: string;
  provider: string;
  account_login: string | null;
}): Promise<void> {
  if (!connection.account_login) return;
  for (const repo of DEMO_REPOSITORIES) {
    await purgeDemoRepository({
      connectionId: connection.id,
      provider: connection.provider,
      repoFullName: `${connection.account_login}/${repo.name}`,
    });
  }
}
