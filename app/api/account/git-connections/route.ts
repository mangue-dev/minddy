import { gitProviderUnavailable } from "@/lib/server/git/provider-unavailable";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  findReusableConnection,
  getUserConnection,
  listUserConnections,
} from "@/lib/server/git/connections";
import {
  ACTIVE_PROVIDERS,
  isRepoProviderId,
  type RepoProviderId,
} from "@/lib/repo-providers";
import {
  getGithubAppSlug,
  isGithubAppConfigured,
  isLocalGithubAppConfigured,
} from "@/lib/server/git/github-app";
import {
  getGitlabAuthorizeUrl,
  isGitlabConfigured,
  isLocalGitlabOAuthConfigured,
} from "@/lib/server/git/gitlab-app";
import {
  forgeRelayConfig,
  startGithubRelayClaim,
} from "@/lib/server/forge-relay/client";
import { ensureForgeRelayProvisioned } from "@/lib/server/forge-relay/provisioning";
import { signRelayGitlabState } from "@/lib/server/forge-relay/gitlab-broker";
import { generateAccountBoundClaimCode } from "@/lib/server/forge-relay/claims";
import { forgeRelaySigningKey } from "@/lib/server/forge-relay/client";
import {
  ACCOUNT_CONNECT_PROJECT,
  signGitLinkState,
} from "@/lib/server/git/link-state";
import { listCandidateRepos } from "@/lib/server/git/repo-links";
import { refreshForgeAccountNames } from "@/lib/server/git/account-refresh";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { reserveProviderOperation } from "@/lib/server/provider-operation-guard";
import { isDemoForgeEnabled } from "@/lib/server/git/demo-forge-flag";
import { connectsThroughRelay } from "@/lib/server/git/forge-channel";
import { findOrCreateDemoConnection } from "@/lib/server/git/demo-connections";

function isProviderConfigured(provider: RepoProviderId): boolean {
  return provider === "github" ? isGithubAppConfigured() : isGitlabConfigured();
}

/**
 * GET /api/account/git-connections
 * - default: { connections, providers } (account git connections, sanitized).
 * - ?candidates=<connectionId>: { candidates } (connection deposits).
 *
 * The `candidates` variant doubles that of `/api/projects/[id]/git-link` without the
 * project: the creation wizard chooses a repository BEFORE the project exists
 * (MIN-62), the connection is made at creation. Nothing planned here — the connection
 * belongs to the account, `getUserConnection` is the sole guardian.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const candidatesFor = request.nextUrl.searchParams.get("candidates");
  if (candidatesFor) {
    const connection = await getUserConnection(auth.user.id, candidatesFor);
    if (!connection) {
      return NextResponse.json(
        { error: t("gitConnectionNotFound") },
        { status: 404 },
      );
    }
    const reservation = await reserveProviderOperation({
      actorId: auth.user.id,
      provider: connection.provider,
      operation: "repository_enumeration",
      resourceKey: `connection:${connection.id}`,
      limit: 30,
      windowSeconds: 60,
      dedupeSeconds: 2,
    });
    if (reservation.state !== "reserved") {
      const unavailable = reservation.state === "unavailable";
      return NextResponse.json(
        { error: unavailable ? t("databaseError") : "Too many requests" },
        {
          status: unavailable ? 503 : 429,
          ...(reservation.retryAfter > 0
            ? { headers: { "Retry-After": String(reservation.retryAfter) } }
            : {}),
        },
      );
    }
    try {
      return NextResponse.json({ candidates: await listCandidateRepos(connection) });
    } catch (err) {
      return NextResponse.json({ error: (err as Error).message }, { status: 502 });
    }
  }

  // The stored login is a snapshot of the account connection. The screen asks
  // for its refresh separately (`refresh_names` below, MIN-154): waiting for
  // the forge here held the whole list back (MIN-1414).
  const connections = await listUserConnections(auth.user.id);
  if (!connections) {
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  // `demo`: this deployment offers a demo connection for the provider
  // (MIN-1094). Sent here rather than as a public variable, so a production
  // bundle carries no trace of it.
  const demo = isDemoForgeEnabled();
  const providers = ACTIVE_PROVIDERS.map((p) => ({
    id: p.id,
    configured: isProviderConfigured(p.id),
    demo,
    relay: connectsThroughRelay(p.id),
  }));
  return NextResponse.json({ connections, providers });
}

/** Where the connection starts from — that's what decides where the callback leads back to. */
const ORIGINS = new Set(["wizard", "settings"]);

/**
 * POST /api/account/git-connections — { action:'start', provider, origin? }
 *  → { mode:'reuse', connectionId } | { mode:'install'|'oauth', url }
 *
 * { action:'start_demo', provider } → { mode:'reuse', connectionId }: the
 * user's demo connection (MIN-1094), created without leaving the app. 404
 * wherever the demo forge is disabled.
 *
 * { action:'refresh_names' } → { changed }: reads the account names from the
 * forges again (MIN-154); `changed` tells the screen to read its lists again.
 *
 * Connection at the ACCOUNT level: the `state` carries the sentinel project
 * `__account__`, and its `origin` the return destination.
 * - `wizard` → `/home?setup=git`: the creation wizard reopens there from
 * his draft (lib/project-draft.ts), since at this stage there is no
 * still a project.
 * - `settings` → `/settings?tab=git`: the account settings, from where we
 * connect a git account without going through a project.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const action = (body as { action?: unknown })?.action;
  if (action === "refresh_names") {
    return NextResponse.json({ changed: await refreshForgeAccountNames(auth.user.id) });
  }
  if (action !== "start" && action !== "start_demo") {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  if (action === "start_demo" && !isDemoForgeEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const provider = (body as { provider?: unknown }).provider;
  if (!isRepoProviderId(provider)) {
    return NextResponse.json({ error: t("gitInvalidProvider") }, { status: 400 });
  }
  if (action === "start_demo") {
    const connection = await findOrCreateDemoConnection(auth.user.id, provider);
    return NextResponse.json({ mode: "reuse", connectionId: connection.id });
  }
  // The managed forge relay is a DEFAULT capability of the self-hosted
  // edition: when the local provider is absent, the first connect provisions
  // the relay identity automatically (docs/managed-forge-relay-plan.md) — no
  // environment setup for the operator.
  let providerConfigured = isProviderConfigured(provider);
  if (!providerConfigured) {
    providerConfigured = await ensureForgeRelayProvisioned();
  }
  if (!providerConfigured) {
    return gitProviderUnavailable(auth);
  }

  // Already connected → reuse: no round-trip provider, therefore no redirect
  // full screen, so no draft to save.
  const existing = await findReusableConnection(auth.user.id, provider);
  if (existing) {
    return NextResponse.json({ mode: "reuse", connectionId: existing.id });
  }

  const rawOrigin = (body as { origin?: unknown }).origin;
  const origin =
    typeof rawOrigin === "string" && ORIGINS.has(rawOrigin) ? rawOrigin : "settings";

  if (provider === "github") {
    // RELAY-ONLY instance: the official minddy GitHub App is claimed through
    // the relay instead of asking the operator to create their own app. The
    // client opens the claim URL and polls with the code until the
    // installation is bound.
    if (!isLocalGithubAppConfigured()) {
      const config = (await ensureForgeRelayProvisioned())
        ? forgeRelayConfig()
        : null;
      if (!config) {
        return gitProviderUnavailable(auth);
      }
      // Bound to this account: the instance's claim poll refuses any other code.
      const code = generateAccountBoundClaimCode({
        userId: auth.user.id,
        secret: forgeRelaySigningKey(),
      });
      try {
        const url = await startGithubRelayClaim(code);
        return NextResponse.json({ mode: "claim", url, code });
      } catch (err) {
        console.error("[account/git-connections] relay claim start failed:", err);
        return gitProviderUnavailable(auth);
      }
    }
    const state = signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: auth.user.id,
      provider,
      origin,
    });
    const url = `https://github.com/apps/${getGithubAppSlug()}/installations/new?state=${encodeURIComponent(state)}`;
    return NextResponse.json({ mode: "install", url });
  }

  // GitLab: the OAuth connection IS the account connection. Without a local
  // OAuth app, the dance is brokered by the relay (same entry as personal
  // identities); tokens come back instance-side either way.
  if (!isLocalGitlabOAuthConfigured()) {
    const config = (await ensureForgeRelayProvisioned())
      ? forgeRelayConfig()
      : null;
    if (!config) {
      return gitProviderUnavailable(auth);
    }
    const state = signRelayGitlabState({
      userId: auth.user.id,
      callbackOrigin: canonicalAppOrigin(),
      // Same return table as the local flow's signed state: the brokered
      // callback leads back where the connect was started from.
      returnPath: origin === "wizard" ? "/home?setup=git" : "/settings?tab=git",
      privateKey: config.secret,
    });
    const url = `${config.url.replace(/\/$/, "")}/api/relay/gitlab/authorize?instance=${encodeURIComponent(config.instanceId)}&state=${encodeURIComponent(state)}`;
    return NextResponse.json({ mode: "oauth", url });
  }
  const url = getGitlabAuthorizeUrl({
    redirectUri: `${canonicalAppOrigin()}/api/git/gitlab/callback`,
    state: signGitLinkState({
      projectId: ACCOUNT_CONNECT_PROJECT,
      userId: auth.user.id,
      provider,
      origin,
    }),
  });
  return NextResponse.json({ mode: "oauth", url });
}
