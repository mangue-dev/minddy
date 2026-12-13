import { randomBytes, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

import { isManagedForgeEnabled } from "@/lib/managed-services";
import { getServiceClient } from "@/lib/supabase-service";
import { getGithubAppSlug } from "@/lib/server/git/github-app";
import {
  RELAY_INSTANCE_LABEL_COLUMNS,
  relayInstanceName,
  type RelayInstanceContentRow,
} from "@/lib/server/forge-relay/instance-content";
import {
  hasPendingRelayClaim,
  isValidClaimCode,
  signRelayClaimState,
} from "@/lib/server/forge-relay/claims";

const CONFIRM_COOKIE = "minddy_relay_claim";
const CONFIRM_MAX_AGE_SECONDS = 10 * 60;

/** Pages on this route are never framed: the confirm button must be seen. */
const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "frame-ancestors 'none'",
  "x-frame-options": "DENY",
  "cache-control": "no-store",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

function fail(message: string, status = 400) {
  return new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui;max-width:32rem;margin:4rem auto">
      <h1>GitHub claim failed</h1><p>${message}</p>
      <p>Go back to your minddy instance and restart the connection.</p>
    </body></html>`,
    { status, headers: PAGE_HEADERS },
  );
}

type ClaimCheck =
  | { ok: true; instanceName: string; installUrl: (state: string) => URL }
  | { ok: false; response: NextResponse };

/** The checks both steps repeat: active instance, pending claim, App slug. */
async function checkClaim(instanceId: string | null, code: string | null): Promise<ClaimCheck> {
  // Same kill switch as every other relay route (GA runbook commitment):
  // with the managed forge off, no claim can even start.
  if (!isManagedForgeEnabled()) {
    return { ok: false, response: fail("The managed forge relay is not configured on Cloud.", 503) };
  }
  if (!instanceId || !isValidClaimCode(code)) {
    return { ok: false, response: fail("The claim link is malformed.") };
  }
  const supabase = getServiceClient();
  const { data: instance } = await supabase
    .from("forge_relay_instances")
    .select(`id,status,${RELAY_INSTANCE_LABEL_COLUMNS}`)
    .eq("id", instanceId)
    .maybeSingle();
  const instanceRow = instance as (RelayInstanceContentRow & { status: string }) | null;
  if (!instanceRow || instanceRow.status !== "active") {
    return {
      ok: false,
      response: fail("This minddy instance is not a registered relay instance (or was revoked)."),
    };
  }
  if (!(await hasPendingRelayClaim({ instanceId, code }))) {
    return {
      ok: false,
      response: fail("This claim was not registered, has expired, or was already used."),
    };
  }
  let slug: string;
  try {
    slug = getGithubAppSlug();
  } catch {
    return { ok: false, response: fail("The managed GitHub App is not configured on Cloud.") };
  }
  return {
    ok: true,
    instanceName: await relayInstanceName(instanceRow),
    installUrl: (state) => {
      const url = new URL(`https://github.com/apps/${slug}/installations/new`);
      url.searchParams.set("state", state);
      return url;
    },
  };
}

/**
 * `GET /api/relay/github/claim?instance=<id>&code=<code>` — browser entry of
 * the installation claim flow. The self-hosted instance sends the operator
 * here. Anyone can register an instance and start a claim, so the page names
 * the instance and asks for a confirmation before GitHub (MIN-1106): a link
 * someone else sent cannot install the App for their instance unseen.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const instanceId = searchParams.get("instance");
  const code = searchParams.get("code");
  const check = await checkClaim(instanceId, code);
  if (!check.ok) return check.response;

  const nonce = randomBytes(32).toString("hex");
  const response = new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui;max-width:32rem;margin:4rem auto">
      <h1>Connect GitHub to ${escapeHtml(check.instanceName)}?</h1>
      <p>The minddy instance <strong>${escapeHtml(check.instanceName)}</strong> asks to receive
      events from the GitHub account or organization where you install the minddy App,
      and to act on its repositories.</p>
      <p>Continue only if you run this instance or trust the person who does.
      If someone sent you this link, close this page.</p>
      <form method="post">
        <input type="hidden" name="instance" value="${escapeHtml(instanceId ?? "")}">
        <input type="hidden" name="code" value="${escapeHtml(code ?? "")}">
        <input type="hidden" name="nonce" value="${nonce}">
        <button type="submit">Continue to GitHub</button>
      </form>
    </body></html>`,
    { status: 200, headers: PAGE_HEADERS },
  );
  response.cookies.set(CONFIRM_COOKIE, nonce, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/api/relay/github/claim",
    maxAge: CONFIRM_MAX_AGE_SECONDS,
  });
  return response;
}

/**
 * `POST /api/relay/github/claim` — the confirmation. The nonce must match the
 * strict same-site cookie the confirmation page set, so a form posted from
 * another site cannot skip the page.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const field = (name: string) => {
    const value = form?.get(name);
    return typeof value === "string" ? value : null;
  };
  const nonce = field("nonce");
  const cookie = request.cookies.get(CONFIRM_COOKIE)?.value ?? null;
  const confirmed = nonce !== null && cookie !== null && nonce.length === cookie.length &&
    timingSafeEqual(Buffer.from(nonce), Buffer.from(cookie));
  if (!confirmed) {
    return fail("This confirmation expired or did not come from this page.", 403);
  }
  const instanceId = field("instance");
  const code = field("code");
  const check = await checkClaim(instanceId, code);
  if (!check.ok) return check.response;

  const state = signRelayClaimState({ instanceId: instanceId!, code: code! });
  const response = NextResponse.redirect(check.installUrl(state), 303);
  response.cookies.delete({ name: CONFIRM_COOKIE, path: "/api/relay/github/claim" });
  return response;
}
