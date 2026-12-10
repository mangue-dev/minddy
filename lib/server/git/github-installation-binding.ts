import "server-only";

import { projectPath } from "@/lib/app-urls";
import { getServiceClient } from "@/lib/supabase-service";
import { getInstallationAccount } from "@/lib/server/git/github-app";
import { upsertGithubConnection } from "@/lib/server/git/connections";
import { ACCOUNT_CONNECT_PROJECT } from "@/lib/server/git/link-state";

/**
 * Binding a GitHub App installation to a minddy account, shared by the setup
 * URL and the user-authorization callback (MIN-1106). Both reach it only
 * after the user's own GitHub account was shown to see the installation.
 */

/** Where an installation flow returns, from its signed state. */
export function githubSetupReturn(state: { projectId: string; origin?: string }): {
  base: string;
  isAccount: boolean;
  isWizard: boolean;
} {
  const isAccount = state.projectId === ACCOUNT_CONNECT_PROJECT;
  // An install started from the creation wizard (MIN-62) returns to /home:
  // the project does not exist yet, and the draft in session reopens the
  // wizard where it left off. Otherwise, return to the git settings of the
  // project (or account).
  const isWizard = isAccount && state.origin === "wizard";
  const base = isWizard
    ? "/home?setup=git"
    : isAccount
      ? "/settings?tab=git"
      : `${projectPath(state.projectId, "settings")}?tab=git`;
  return { base, isAccount, isWizard };
}

/** The query suffix of a successful binding. */
export function githubSetupSuccessSuffix(
  target: { isAccount: boolean; isWizard: boolean },
  connectionId: string,
): string {
  // The wizard needs the connection id to open the repository selector on
  // return; the account settings do not.
  return target.isAccount && !target.isWizard
    ? "&git=connected"
    : `&git=connected&connection=${encodeURIComponent(connectionId)}`;
}

export class GithubInstallationRelayClaimedError extends Error {
  constructor() {
    super("GitHub installation is claimed by a forge-relay instance");
    this.name = "GithubInstallationRelayClaimedError";
  }
}

/**
 * Store the account-level connection for a verified installation. Throws
 * when a relay instance claimed it, or when another account owns it.
 */
export async function bindGithubInstallation(
  userId: string,
  installationId: number,
): Promise<string> {
  // An installation CLAIMED by a relay instance must not become a Cloud
  // connection: the webhook receiver routes claimed installations to their
  // instance and skips local handlers, so the Cloud account would silently
  // stop receiving PR and issue events.
  const { data: relayClaimed } = await getServiceClient()
    .from("forge_relay_installations")
    .select("id")
    .eq("installation_id", installationId)
    .limit(1)
    .maybeSingle();
  if (relayClaimed) throw new GithubInstallationRelayClaimedError();
  const account = await getInstallationAccount(installationId);
  return upsertGithubConnection({
    userId,
    installationId,
    accountLogin: account?.login ?? null,
    accountType: account?.type ?? null,
    repositorySelection: account?.repositorySelection ?? null,
  });
}
