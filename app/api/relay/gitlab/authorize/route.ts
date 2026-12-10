import { type NextRequest, NextResponse } from "next/server";

import { isManagedForgeEnabled } from "@/lib/managed-services";
import { getGitlabAuthorizeUrl } from "@/lib/server/git/gitlab-app";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { verifyInstanceSignedState } from "@/lib/server/forge-relay/user-broker";
import {
  RELAY_GITLAB_STATE_KIND,
  signCloudGitlabState,
} from "@/lib/server/forge-relay/gitlab-broker";
import {
  brokerConsentPage,
  confirmedBrokerConsent,
  readConsentForm,
} from "@/lib/server/forge-relay/broker-consent";

function failed() {
  return new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui;max-width:32rem;margin:4rem auto">
      <h1>GitLab connection failed</h1>
      <p>This connection request is invalid, expired, or comes from an unknown instance.</p>
      <p>Go back to your minddy instance and restart the connection.</p>
    </body></html>`,
    { status: 400, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

/**
 * `GET /api/relay/gitlab/authorize?instance=<id>&state=<signed>` — browser
 * entry of the GitLab OAuth broker. The instance signs the request with its
 * Ed25519 key. Anyone can register an instance, so Cloud first names the
 * instance and the server that will receive the tokens, and waits for a
 * confirmation (MIN-1106, broker-consent.ts).
 */
export async function GET(request: NextRequest) {
  if (!isManagedForgeEnabled()) {
    return NextResponse.json({ error: "Managed forge relay is not configured" }, { status: 503 });
  }
  const { searchParams } = request.nextUrl;
  const instance = searchParams.get("instance");
  const state = searchParams.get("state");
  const verified = await verifyInstanceSignedState(instance, state, RELAY_GITLAB_STATE_KIND);
  if (!verified) return failed();
  return brokerConsentPage({
    forge: "GitLab",
    instanceName: verified.instanceName,
    callbackOrigin: verified.callbackOrigin,
    fields: { instance: instance ?? "", state: state ?? "" },
  });
}

/**
 * `POST /api/relay/gitlab/authorize` — the confirmation. After it, the user
 * goes to GitLab's authorize page with OUR registered callback URI and a
 * Cloud-signed state bound to this browser.
 */
export async function POST(request: NextRequest) {
  if (!isManagedForgeEnabled()) {
    return NextResponse.json({ error: "Managed forge relay is not configured" }, { status: 503 });
  }
  const field = await readConsentForm(request);
  const consent = confirmedBrokerConsent(request, field("nonce"));
  if (!consent) return failed();
  const verified = await verifyInstanceSignedState(
    field("instance"), field("state"), RELAY_GITLAB_STATE_KIND);
  if (!verified) return failed();

  const cloudState = signCloudGitlabState({
    instanceId: verified.instanceId,
    userId: verified.userId,
    callbackOrigin: verified.callbackOrigin,
    returnPath: verified.returnPath,
    consent,
  });
  const authorizeUrl = getGitlabAuthorizeUrl({
    redirectUri: `${canonicalAppOrigin()}/api/relay/gitlab/callback`,
    state: cloudState,
  });
  return NextResponse.redirect(authorizeUrl, 303);
}
