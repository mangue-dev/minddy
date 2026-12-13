import "server-only";

import type { RepoProviderId } from "@/lib/repo-providers";
import { getDeploymentEdition } from "@/lib/env";
import { isLocalGithubAppConfigured } from "./github-app";
import { isLocalGitlabOAuthConfigured } from "./gitlab-app";

/**
 * Whether a NEW connection to this forge goes through minddy's managed relay
 * rather than an operator-owned app (MIN-854). The connect screens use it to
 * say what passes through minddy before the person continues. Meaningful only
 * for a configured provider; never true on minddy Cloud, which is the relay.
 */
export function connectsThroughRelay(provider: RepoProviderId): boolean {
  if (getDeploymentEdition() === "cloud") return false;
  return provider === "github" ? !isLocalGithubAppConfigured() : !isLocalGitlabOAuthConfigured();
}
