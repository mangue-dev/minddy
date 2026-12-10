import { projectPath } from "@/lib/app-urls";
import { after, NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import {
  ACTIVE_PROVIDERS,
  isRepoProviderId,
  type RepoProviderId,
} from "@/lib/repo-providers";
import { signGitLinkState } from "@/lib/server/git/link-state";
import {
  getGithubAppSlug,
  getIssuesPermission,
  installationReceivesPush,
  isGithubAppConfigured,
} from "@/lib/server/git/github-app";
import {
  ensureGitlabIssuesHook,
  getGitlabAccessToken,
  getGitlabAuthorizeUrl,
  isGitlabConfigured,
  isLocalGitlabOAuthConfigured,
} from "@/lib/server/git/gitlab-app";
import { isLocalGithubAppConfigured } from "@/lib/server/git/github-app";
import {
  forgeRelayConfig,
  startGithubRelayClaim,
} from "@/lib/server/forge-relay/client";
import { ensureForgeRelayProvisioned } from "@/lib/server/forge-relay/provisioning";
import { signRelayGitlabState } from "@/lib/server/forge-relay/gitlab-broker";
import { generateAccountBoundClaimCode } from "@/lib/server/forge-relay/claims";
import { forgeRelaySigningKey } from "@/lib/server/forge-relay/client";
import { ensureRepoWebhookSecret } from "@/lib/server/git/webhook-secret";
import {
  backfillRemoteIssues,
  getIssueSyncLink,
  setIssueSyncEnabled,
} from "@/lib/server/git/issue-sync";
import {
  findReusableConnection,
  getUserConnection,
} from "@/lib/server/git/connections";
import {
  bindRepo,
  getProjectLink,
  listCandidateRepos,
  unlinkProject,
} from "@/lib/server/git/repo-links";
import { resolveLinkedRepository } from "@/lib/server/agent/repo-access";
import { syncRepoPullRequests } from "@/lib/server/agent/pull-requests";
import { syncDefaultBranchCommits } from "@/lib/server/git/commit-ingest";
import type { ProjectGitLink } from "@/lib/types";
import { isDemoConnectionSource, isDemoForgeEnabled } from "@/lib/server/git/demo-forge-flag";
import { updateDemoRepository } from "@/lib/server/agent/demo-forge/state";
import { addDemoPull } from "@/lib/server/agent/demo-forge/fixtures";
import { isDemoTemplateId } from "@/lib/server/agent/demo-forge/model";
import { findOrCreateDemoConnection } from "@/lib/server/git/demo-connections";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import {
  releaseProviderOperation,
  reserveProviderOperation,
} from "@/lib/server/provider-operation-guard";

type RouteContext = { params: Promise<{ id: string }> };

// The activation backfill chains one dialing RPC per ticket (up to
// 500) after the response — same budget as the CSV import route.
export const maxDuration = 120;

function isProviderConfigured(provider: RepoProviderId): boolean {
  return provider === "github" ? isGithubAppConfigured() : isGitlabConfigured();
}

/**
 * Scans the pull requests from the repository we just linked (MIN-143). Best effort:
 * the connection was successful - and the lazy catching up of
 * `/api/pull-requests` will come back anyway.
 */
async function backfillRepoPullRequests(projectId: string): Promise<void> {
  try {
    const target = await resolveLinkedRepository(projectId);
    if (!target) return;
    const { count, truncated } = await syncRepoPullRequests({
      provider: target.provider,
      repoFullName: target.repoFullName,
      token: target.token,
      connectionSource: target.connectionSource,
    });
    if (truncated) {
      console.warn(
        `[git-link] ${target.repoFullName}: ${count} pull requests ingested; pagination stopped`,
      );
    }
    // Note where the default branch stands now, on the sweep row the scan
    // just wrote: the first push after linking is then read as new work,
    // even when no webhook brings it (MIN-1067).
    await syncDefaultBranchCommits(target);
  } catch (err) {
    console.error("[git-link] pull request backfill failed:", (err as Error).message);
  }
}

async function reserveBackfill(params: {
  actorId: string;
  provider: RepoProviderId;
  projectId: string;
  kind: "issues" | "pull_requests";
}): Promise<boolean> {
  const reservation = await reserveProviderOperation({
    actorId: params.actorId,
    provider: params.provider,
    operation: `${params.kind}_backfill`,
    resourceKey: `project:${params.projectId}:${params.kind}`,
    limit: 10,
    windowSeconds: 3600,
    dedupeSeconds: 120,
  });
  if (reservation.state === "unavailable") {
    console.error(`[git-link] ${params.kind} backfill admission unavailable`);
  }
  return reservation.state === "reserved";
}

/** The GitHub page where to grant permission to an installation. */
const permissionsUrlFor = (installationId: number | null): string | null =>
  installationId != null
    ? `https://github.com/settings/installations/${installationId}/permissions/update`
    : null;

/**
 * The URL to grant “Issues (Write)”, or `null` if nothing is to be reported.
 *
 * Queried on EACH reading rather than memorized on activation, for both
 * meaning: the warning survives a reload (otherwise anyone who has not
 * granted that reading never sees it again, and the status return fails in
 * silence in the logs), and it DISAPPEARS on its own as soon as permission is granted.
 * granted on GitHub, without anything to re-upload here.
 *
 * Cost: a GitHub call, and only in the narrow case that requires it — owner,
 * GitHub, active sync. A settings panel is not a hot path.
 */
async function issueSyncWriteMissingUrl(
  projectId: string,
  link: ProjectGitLink | null,
  isOwner: boolean,
): Promise<string | null> {
  if (!isOwner || link?.provider !== "github" || !link.issue_sync_enabled) {
    return null;
  }
  try {
    const sync = await getIssueSyncLink(projectId);
    if (sync?.installationId == null) return null;
    const level = await getIssuesPermission(sync.installationId);
    // `none` is another problem (no event would be delivered) and it already has
    // been said upon activation: here we are only talking about RETURN, which requires `write`.
    return level === "write" ? null : permissionsUrlFor(sync.installationId);
  } catch (err) {
    // An advisory warning does not bring down the settings page — and
    // as the promise is launched BEFORE being expected, a naked rejection
    // would come out as `unhandledRejection` rather than readable 500.
    console.error("[git-link] issues permission probe failed:", (err as Error).message);
    return null;
  }
}

/**
 * The URL to accept the `push` event, or `null` if nothing is to be reported
 * (MIN-1067). Without it, commits pushed straight to the default branch only
 * reach their issues through the scheduled catch-up, up to fifteen minutes
 * late, and branch pushes never do. Read on each settings view, like the
 * Issues warning, so it disappears once the owner accepts the update.
 */
async function pushEventMissingUrl(
  projectId: string,
  link: ProjectGitLink | null,
  isOwner: boolean,
): Promise<string | null> {
  if (!isOwner || link?.provider !== "github") return null;
  try {
    const sync = await getIssueSyncLink(projectId);
    if (sync?.installationId == null) return null;
    const receives = await installationReceivesPush(sync.installationId);
    return receives === false ? permissionsUrlFor(sync.installationId) : null;
  } catch (err) {
    console.error("[git-link] push event probe failed:", (err as Error).message);
    return null;
  }
}

/**
 * GET /api/projects/[id]/git-link
 * - default: { link, isOwner, providers[], writeMissingUrl, pushMissingUrl }.
 * - ?candidates=<connectionId>: { candidates } (connection repositories, owner).
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }

  // Subquery: candidate repositories of a connection (repository selector).
  const candidatesFor = request.nextUrl.searchParams.get("candidates");
  if (candidatesFor) {
    if (!access.isOwner) {
      return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
    }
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
      const candidates = await listCandidateRepos(connection);
      return NextResponse.json({ candidates });
    } catch (err) {
      return NextResponse.json(
        { error: (err as Error).message },
        { status: 502 },
      );
    }
  }

  const linkRead = getProjectLink(id);
  // In parallel with providers: it's a GitHub call, it has no reason
  // to wait for the connection lookups to complete.
  const writeMissing = linkRead.then((link) =>
    issueSyncWriteMissingUrl(id, link, access.isOwner));
  const pushMissing = linkRead.then((link) =>
    pushEventMissingUrl(id, link, access.isOwner));

  // Providers configured + possible reusable connection (owner only).
  const [link, providers, writeMissingUrl, pushMissingUrl] = await Promise.all([
    linkRead,
    Promise.all(
      ACTIVE_PROVIDERS.map(async (p) => {
        const configured = isProviderConfigured(p.id);
        const connection =
          access.isOwner && configured
            ? await findReusableConnection(auth.user.id, p.id)
            : null;
        return { id: p.id, configured, connection, demo: isDemoForgeEnabled() };
      }),
    ),
    writeMissing,
    pushMissing,
  ]);

  return NextResponse.json({
    link,
    isOwner: access.isOwner,
    providers,
    writeMissingUrl,
    pushMissingUrl,
  });
}

/**
 * POST /api/projects/[id]/git-link — owner uniquement.
 *  - { action:'start', provider } → { mode:'reuse'|'install'|'oauth', url?, connectionId? }
 *  - { action:'bind', connection_id, external_repo_id } → { link }
 * - { action:'issue_sync', enabled } → { link } (sync issues depot → minddy)
 * - { action:'start_demo', provider } → { mode:'reuse', connectionId } (MIN-1094)
 * - { action:'add_demo_pull', template } → { number }: a new sample pull
 *   request on the linked demo repository (MIN-1094)
 *
 * The two demo actions answer 404 wherever the demo forge is disabled.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }
  if (!access.isOwner) {
    return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const action = (body as { action?: unknown })?.action;

  // The owner's demo connection (MIN-1094), created without leaving the app.
  if (action === "start_demo") {
    if (!isDemoForgeEnabled()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const provider = (body as { provider?: unknown }).provider;
    if (!isRepoProviderId(provider)) {
      return NextResponse.json({ error: t("gitInvalidProvider") }, { status: 400 });
    }
    const connection = await findOrCreateDemoConnection(auth.user.id, provider);
    return NextResponse.json({ mode: "reuse", connectionId: connection.id });
  }

  // Another sample pull request, made from one of the templates.
  if (action === "add_demo_pull") {
    if (!isDemoForgeEnabled()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const template = (body as { template?: unknown }).template;
    if (!isDemoTemplateId(template)) {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }
    const target = await resolveLinkedRepository(id);
    if (!target || !isDemoConnectionSource(target.connectionSource)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const number = await updateDemoRepository({
      connectionId: target.connectionId,
      provider: target.provider,
      repoFullName: target.repoFullName,
      mutate: (state) => addDemoPull(state, template, Date.now()).number,
    });
    // In the critical path: the pull request is listed once the answer lands.
    await syncRepoPullRequests({
      provider: target.provider,
      repoFullName: target.repoFullName,
      token: target.token,
      connectionSource: target.connectionSource,
    });
    return NextResponse.json({ number });
  }

  if (action === "start") {
    const provider = (body as { provider?: unknown }).provider;
    if (!isRepoProviderId(provider)) {
      return NextResponse.json({ error: t("gitInvalidProvider") }, { status: 400 });
    }
    // The managed forge relay is a DEFAULT capability of the self-hosted
    // edition: without a local app, the first connect provisions the relay
    // identity automatically (docs/managed-forge-relay-plan.md).
    let providerConfigured = isProviderConfigured(provider);
    if (!providerConfigured) {
      providerConfigured = await ensureForgeRelayProvisioned();
    }
    if (!providerConfigured) {
      return NextResponse.json(
        { error: t("gitProviderNotConfigured") },
        { status: 503 },
      );
    }

    // Already connected → reuse (no round-trip provider), the UI lists the repositories.
    const existing = await findReusableConnection(auth.user.id, provider);
    if (existing) {
      return NextResponse.json({ mode: "reuse", connectionId: existing.id });
    }

    // Always from project settings. The creation wizard connects at account
    // level (/api/account/git-connections) because it does not yet have a
    // project to attach the installation to.
    if (provider === "github") {
      // RELAY-ONLY instance: claim the official minddy App through the relay
      // instead of an operator-owned app (same contract as the account route).
      if (!isLocalGithubAppConfigured()) {
        const config = (await ensureForgeRelayProvisioned())
          ? forgeRelayConfig()
          : null;
        if (!config) {
          return NextResponse.json(
            { error: t("gitProviderNotConfigured") },
            { status: 503 },
          );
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
          console.error("[projects/git-link] relay claim start failed:", err);
          return NextResponse.json(
            { error: t("gitProviderNotConfigured") },
            { status: 502 },
          );
        }
      }
      const state = signGitLinkState({
        projectId: id,
        userId: auth.user.id,
        provider,
      });
      const url = `https://github.com/apps/${getGithubAppSlug()}/installations/new?state=${encodeURIComponent(state)}`;
      return NextResponse.json({ mode: "install", url });
    }
    if (!isLocalGitlabOAuthConfigured()) {
      const config = (await ensureForgeRelayProvisioned())
        ? forgeRelayConfig()
        : null;
      if (!config) {
        return NextResponse.json(
          { error: t("gitProviderNotConfigured") },
          { status: 503 },
        );
      }
      const state = signRelayGitlabState({
        userId: auth.user.id,
        callbackOrigin: canonicalAppOrigin(),
        returnPath: `${projectPath(id, "settings")}?tab=git`,
        privateKey: config.secret,
      });
      const url = `${config.url.replace(/\/$/, "")}/api/relay/gitlab/authorize?instance=${encodeURIComponent(config.instanceId)}&state=${encodeURIComponent(state)}`;
      return NextResponse.json({ mode: "oauth", url });
    }
    const url = getGitlabAuthorizeUrl({
      redirectUri: `${canonicalAppOrigin()}/api/git/gitlab/callback`,
      state: signGitLinkState({
        projectId: id,
        userId: auth.user.id,
        provider,
      }),
    });
    return NextResponse.json({ mode: "oauth", url });
  }

  if (action === "bind") {
    const connectionId = (body as { connection_id?: unknown }).connection_id;
    const externalRepoId = (body as { external_repo_id?: unknown }).external_repo_id;
    // Wide bounds: a connection uuid and a forge depot id fit
    // far below — beyond, these are not ids.
    if (
      typeof connectionId !== "string" ||
      connectionId.length > 64 ||
      typeof externalRepoId !== "string" ||
      externalRepoId.length > 200
    ) {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }
    const connection = await getUserConnection(auth.user.id, connectionId);
    if (!connection) {
      return NextResponse.json({ error: t("gitConnectionNotFound") }, { status: 404 });
    }
    const bindLease = {
      actorId: auth.user.id,
      provider: connection.provider,
      operation: "repository_bind",
      resourceKey: `connection:${connection.id}:repo:${externalRepoId}`,
    };
    const bindReservation = await reserveProviderOperation({
      ...bindLease,
      limit: 30,
      windowSeconds: 3600,
      dedupeSeconds: 120,
    });
    if (bindReservation.state !== "reserved") {
      const unavailable = bindReservation.state === "unavailable";
      return NextResponse.json(
        { error: unavailable ? t("databaseError") : "Too many requests" },
        {
          status: unavailable ? 503 : 429,
          ...(bindReservation.retryAfter > 0
            ? { headers: { "Retry-After": String(bindReservation.retryAfter) } }
            : {}),
        },
      );
    }
    try {
      const result = await bindRepo({
        projectId: id,
        userId: auth.user.id,
        connectionId,
        externalRepoId,
      });
      if (!result.ok) {
        const key =
          result.errorKey === "connectionNotFound"
            ? "gitConnectionNotFound"
            : result.errorKey === "repoNameConflict"
              ? "gitRepoNameConflict"
              : "gitRepoNotFound";
        return NextResponse.json({ error: t(key) }, { status: result.status });
      }
      // Catching up pull requests from the repository (MIN-143): there needs to be a point
      // start — the webhook only announces what moves AFTER the link, and
      // without this scan the Pull Requests page would open empty on a repository which
      // has dozens of them. Outside the critical path: the answer starts from
      // continuation, and the list fills up behind.
      if (
        await reserveBackfill({
          actorId: auth.user.id,
          provider: result.link.provider,
          projectId: id,
          kind: "pull_requests",
        })
      ) {
        after(() => backfillRepoPullRequests(id));
      }
      return NextResponse.json({ link: result.link });
    } catch (err) {
      return NextResponse.json({ error: (err as Error).message }, { status: 502 });
    } finally {
      await releaseProviderOperation(bindLease);
    }
  }

  // One-way repository → minddy issue synchronization (MIN-97). The toggle
  // does not touch tickets already imported: disabling it stops new arrivals
  // without deleting anything.
  if (action === "issue_sync") {
    const enabled = (body as { enabled?: unknown }).enabled;
    if (typeof enabled !== "boolean") {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }
    const link = await getIssueSyncLink(id);
    if (!link) {
      return NextResponse.json({ error: t("gitRepoNotFound") }, { status: 404 });
    }
    // A demo repository has no issues to import (MIN-1094).
    if (link.connectionSource === "demo") {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }

    let hookId: string | null | undefined;
    /** Does the installation allow you to WRITE at the forge? Informed for
 GitHub only: on the GitLab side, the OAuth token of the connection already carries
 the rights of its owner on the repository. */
    let permissionsUrl: string | null = null;
    let canWrite = true;
    if (link.provider === "github") {
      // An App that gains permission does not obtain it retroactively:
      // the installation must accept `Issues (Read)`. Without that, no event
      // `issues` would not be delivered — we say this BEFORE activating.
      if (enabled) {
        permissionsUrl = permissionsUrlFor(link.installationId);
        const level =
          link.installationId != null
            ? await getIssuesPermission(link.installationId)
            : "none";
        if (level === "none") {
          return NextResponse.json(
            { error: t("gitIssuesPermissionMissing"), url: permissionsUrl },
            { status: 400 },
          );
        }
        // `read` is NOT refused: the downward direction works perfectly with it,
        // and hardening the door would cut the connections that are already running. This is the
        // RETURN (close remote exit) which needs `write` — we say so
        // without imposing it, rather than letting it fail in silent 403.
        canWrite = level === "write";
      }
    } else {
      // GitLab: the hook lives on the repository, we provision/switch it here. Her
      // secret is specific to THIS deposit (MIN-333) and minted before the call: the
      // receiver will only recognize the hook by this secret.
      const hookLease = {
        actorId: auth.user.id,
        provider: "gitlab",
        operation: "issues_hook",
        resourceKey: `repo:${link.externalRepoId}:issues-hook`,
      };
      const hookReservation = await reserveProviderOperation({
        ...hookLease,
        limit: 20,
        windowSeconds: 3600,
        dedupeSeconds: 120,
      });
      if (hookReservation.state !== "reserved") {
        const unavailable = hookReservation.state === "unavailable";
        return NextResponse.json(
          { error: unavailable ? t("databaseError") : "Too many requests" },
          {
            status: unavailable ? 503 : 429,
            ...(hookReservation.retryAfter > 0
              ? { headers: { "Retry-After": String(hookReservation.retryAfter) } }
              : {}),
          },
        );
      }
      try {
        const secret = await ensureRepoWebhookSecret({
          provider: "gitlab",
          externalRepoId: link.externalRepoId,
        });
        const token = await getGitlabAccessToken(link.connectionId);
        hookId = await ensureGitlabIssuesHook(token, link.externalRepoId, {
          enabled,
          secret,
          // Relay-ness belongs to the connection: a local GitLab app on an
          // instance that also uses the relay keeps its instance-pointed hook.
          source: link.connectionSource ?? null,
        });
      } catch (err) {
        console.error("[git-link] gitlab hook failed:", (err as Error).message);
        // When deactivating we continue anyway: cutting the sync should not
        // not depend on a GitLab call. The false flag is enough — the receiver
        // will no longer find a target.
        if (enabled) {
          return NextResponse.json({ error: t("gitHookFailed") }, { status: 502 });
        }
      } finally {
        await releaseProviderOperation(hookLease);
      }
    }

    try {
      await setIssueSyncEnabled({ linkId: link.linkId, enabled, hookId });
    } catch (err) {
      console.error("[git-link] issue_sync toggle failed:", (err as Error).message);
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }

    // Backfill of open issues outside the critical path: the response leaves
    // straight away, the tickets then arrive via realtime.
    if (enabled) {
      if (
        await reserveBackfill({
          actorId: auth.user.id,
          provider: link.provider,
          projectId: id,
          kind: "issues",
        })
      ) {
        after(() =>
          backfillRemoteIssues(link).catch((err) =>
            console.error("[git-link] backfill failed:", (err as Error).message),
          ),
        );
      }
    }

    return NextResponse.json({
      link: await getProjectLink(id),
      // The panel uses this to prompt you to accept “Issues (Write)” when
      // only reading is granted. Absent on deactivation.
      ...(enabled && !canWrite ? { writeMissingUrl: permissionsUrl } : {}),
    });
  }

  return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
}

/** DELETE /api/projects/[id]/git-link — owner unlinks the project repository. */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }
  if (!access.isOwner) {
    return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
  }

  await unlinkProject(id);
  return NextResponse.json({ ok: true });
}
