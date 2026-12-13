import "server-only";

import { isForgeRelayOptedOut, resolveForgeRelayConfig } from "@/lib/forge-relay";
import type { PublicReachability } from "@/lib/capabilities";
import { capability, publicReachability } from "@/lib/server/capabilities";
import { isLocalGithubAppConfigured } from "@/lib/server/git/github-app";
import { isLocalGitlabOAuthConfigured } from "@/lib/server/git/gitlab-app";
import {
  getProvisionedRelayConfig,
  getProvisioningFailure,
  isProvisionedIdentityUnreadable,
  loadProvisionedRelayConfig,
  type ProvisioningFailure,
} from "./provisioning";

/**
 * How this instance reaches GitHub and GitLab, for the admin dashboard's Git
 * section (MIN-854). Mirrors the precedence of `lib/capabilities.ts`: an
 * operator-owned app wins for new connections, then the managed relay unless
 * `MINDDY_FORGE_RELAY=0` turns it off.
 */
export type GitChannelMode = "own" | "relay" | "off";

/**
 * The relay identity:
 * - `ready`: pinned by environment variables or registered and stored;
 * - `pending`: nothing registered yet; the first connect registers it;
 * - `failed`: the last registration failed (`failure` says why);
 * - `incomplete`: instance secrets are missing (`missing` names them);
 * - `unreadable`: a stored identity no longer decrypts.
 */
export type RelayIdentityState = "ready" | "pending" | "failed" | "incomplete" | "unreadable";

export interface GitChannelStatus {
  mode: GitChannelMode;
  ownApp: { github: boolean; gitlab: boolean };
  optedOut: boolean;
  relay: {
    pinned: boolean;
    state: RelayIdentityState;
    instanceId: string | null;
    failure: ProvisioningFailure | null;
    missing: string[];
  };
  /** Forge webhooks reach only a public instance (fan-out refuses private targets). */
  reachability: PublicReachability;
}

export async function gitChannelStatus(): Promise<GitChannelStatus> {
  const ownApp = {
    github: isLocalGithubAppConfigured(),
    gitlab: isLocalGitlabOAuthConfigured(),
  };
  const optedOut = isForgeRelayOptedOut(process.env);
  const pinned = resolveForgeRelayConfig(process.env);
  const mode: GitChannelMode = ownApp.github || ownApp.gitlab ? "own" : optedOut ? "off" : "relay";

  let state: RelayIdentityState;
  let instanceId: string | null = pinned?.instanceId ?? null;
  let missing: string[] = [];
  const github = capability("github");
  if (pinned) {
    state = "ready";
  } else if (optedOut) {
    state = "pending";
  } else if (!ownApp.github && github.state === "incomplete") {
    state = "incomplete";
    missing = github.missing;
  } else if (await loadProvisionedRelayConfig().catch(() => false)) {
    state = "ready";
    instanceId = getProvisionedRelayConfig()?.instanceId ?? null;
  } else if (isProvisionedIdentityUnreadable()) {
    state = "unreadable";
  } else {
    state = getProvisioningFailure() ? "failed" : "pending";
  }

  return {
    mode,
    ownApp,
    optedOut,
    relay: {
      pinned: Boolean(pinned),
      state,
      instanceId,
      failure: state === "failed" ? getProvisioningFailure() : null,
      missing,
    },
    reachability: publicReachability(),
  };
}
