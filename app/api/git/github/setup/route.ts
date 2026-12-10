import { type NextRequest, NextResponse } from "next/server";
import { signGitLinkState, verifyGitLinkState } from "@/lib/server/git/link-state";
import {
  readForgeCallbackSession,
  sessionMatchesState,
} from "@/lib/server/git/callback-session";
import {
  getGithubUserAuthorizeUrl,
  githubUserCanAccessInstallation,
  isLocalGithubUserAuthConfigured,
} from "@/lib/server/git/github-user-auth";
import { getGithubUserToken } from "@/lib/server/git/user-identities";
import {
  bindGithubInstallation,
  githubSetupReturn,
  githubSetupSuccessSuffix,
} from "@/lib/server/git/github-installation-binding";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { isManagedForgeEnabled } from "@/lib/managed-services";
import { bindBrowserToForgeFlow } from "@/lib/server/forge-relay/broker-consent";
import {
  reserveRelayClaimInstallation,
  signRelayClaimAuthorizationState,
  verifyRelayClaimState,
} from "@/lib/server/forge-relay/claims";

/**
 * GET /api/git/github/setup — GitHub App setup URL (MIN-47).
 *
 * After the user installs the minddy app on an account/repository, GitHub
 * redirects here with `installation_id`, `setup_action` and our signed `state`. The
 * `state` says which project to return to; the SESSION says which account owns
 * the installation (MIN-324 — see callback-session.ts). The user's GitHub
 * account must also see the installation (MIN-1106), checked with their
 * linked GitHub identity or through GitHub user authorization. Then we save
 * the connection at account level and return the user to the project
 * settings to choose a repository.
 *
 * RELAY claims (docs/managed-forge-relay-plan.md): when the state is a
 * forge-relay claim state, the callback reserves one installation for the
 * pending setup. A GitHub user authorization must then verify that installation
 * and one stable repository identity before it is bound to the claiming
 * INSTANCE. No Cloud session applies; the operator's account lives on the
 * instance.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = canonicalAppOrigin();

  const relayClaim = verifyRelayClaimState(searchParams.get("state"));
  if (relayClaim) {
    // Same kill switch as every other relay route (GA runbook commitment):
    // the local flow below stays reachable, only claims are cut.
    const failPage = (title: string, detail: string, status: number) =>
      new NextResponse(
        `<!doctype html><html><body style="font-family:system-ui;max-width:32rem;margin:4rem auto">
          <h1>${title}</h1>${detail}
        </body></html>`,
        { status, headers: { "content-type": "text/html; charset=utf-8" } },
      );
    if (!isManagedForgeEnabled()) {
      return failPage(
        "GitHub claim failed",
        "<p>The managed forge relay is not configured on Cloud.</p><p>Go back to your minddy instance and restart the connection.</p>",
        503,
      );
    }
    const installationId = Number(searchParams.get("installation_id"));
    if (!Number.isSafeInteger(installationId) || installationId <= 0) {
      return failPage(
        "GitHub claim failed",
        "<p>Missing installation id.</p><p>Go back to your minddy instance and restart the connection.</p>",
        400,
      );
    }
    const reserved = await reserveRelayClaimInstallation({
      instanceId: relayClaim.instanceId,
      code: relayClaim.code,
      installationId,
    });
    if (!reserved) {
      return failPage(
        "GitHub claim failed",
        "<p>This pending setup is expired, already used, or does not match.</p><p>Go back to your minddy instance and restart the connection.</p>",
        409,
      );
    }
    try {
      // Only this browser may finish the claim: an authorize link handed to
      // someone else fails at the callback (MIN-1106).
      const browser = bindBrowserToForgeFlow();
      const state = signRelayClaimAuthorizationState({
        instanceId: relayClaim.instanceId,
        code: relayClaim.code,
        installationId,
        consent: browser.consent,
      });
      return browser.apply(NextResponse.redirect(
        getGithubUserAuthorizeUrl({
          redirectUri: `${origin}/api/relay/github/user-callback`,
          state,
        }),
      ));
    } catch (err) {
      console.error("[git/github/setup] claim authorization failed:", err);
      return failPage(
        "GitHub claim failed",
        "<p>GitHub user authorization is not configured.</p><p>Go back to your minddy instance and restart the connection.</p>",
        503,
      );
    }
  }

  const { userId: sessionUserId, applyCookies } =
    await readForgeCallbackSession(request);
  const state = verifyGitLinkState(searchParams.get("state"));
  const installationIdRaw = searchParams.get("installation_id");

  // Without a valid state we don't know where to return: return to account settings.
  if (!state) {
    return applyCookies(
      NextResponse.redirect(new URL("/settings?tab=git&git=error", origin)),
    );
  }

  const target = githubSetupReturn(state);
  const { base } = target;

  // A valid `state` is not an identity: its bearer may have minted it
  // from another account. Without a corresponding session, nothing is written.
  if (!sessionMatchesState(sessionUserId, state.userId)) {
    return applyCookies(
      NextResponse.redirect(new URL(`${base}&git=error`, origin)),
    );
  }

  const installationId = installationIdRaw ? Number(installationIdRaw) : NaN;
  if (!Number.isSafeInteger(installationId) || installationId <= 0) {
    // setup_action === 'request' (org approval pending) or install canceled.
    return applyCookies(
      NextResponse.redirect(new URL(`${base}&git=error`, origin)),
    );
  }

  try {
    // GitHub documents this `installation_id` as spoofable (MIN-1106): the
    // installation is bound only once the user's own GitHub account is shown
    // to see it. A linked GitHub identity answers directly; otherwise GitHub
    // user authorization does, and the callback finishes the binding.
    const identity = await getGithubUserToken(state.userId);
    if (identity && await githubUserCanAccessInstallation(identity.token, installationId)) {
      const connectionId = await bindGithubInstallation(state.userId, installationId);
      return applyCookies(NextResponse.redirect(
        new URL(`${base}${githubSetupSuccessSuffix(target, connectionId)}`, origin),
      ));
    }
    if (!isLocalGithubUserAuthConfigured()) {
      console.error("[git/github/setup] installation access cannot be verified");
      return applyCookies(
        NextResponse.redirect(new URL(`${base}&git=error`, origin)),
      );
    }
    return applyCookies(NextResponse.redirect(getGithubUserAuthorizeUrl({
      redirectUri: `${origin}/api/git/github/user-callback`,
      state: signGitLinkState({
        projectId: state.projectId,
        userId: state.userId,
        provider: "github",
        origin: state.origin,
        installationId,
      }),
    })));
  } catch (err) {
    // Including `GithubInstallationOwnedByAnotherUserError`: the screen says
    // “error”, and nothing more — especially not who owns the installation.
    console.error("[git/github/setup] failed:", err);
    return applyCookies(
      NextResponse.redirect(new URL(`${base}&git=error`, origin)),
    );
  }
}
