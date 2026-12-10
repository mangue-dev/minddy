import { type NextRequest, NextResponse } from "next/server";

import { isForgeRelayClientConfigured, relayRequest } from "@/lib/server/forge-relay/client";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { safeRelayReturnPath } from "@/lib/server/forge-relay/user-broker";
import { upsertGitlabConnection } from "@/lib/server/git/connections";
import {
  readForgeCallbackSession,
  sessionMatchesState,
} from "@/lib/server/git/callback-session";
import type { DeliveryResult } from "@/lib/server/forge-relay/user-broker";

/**
 * GET /api/git/gitlab/relay-callback?delivery=<id> — the browser hop of the
 * brokered GitLab connection (docs/managed-forge-relay-plan.md). The browser
 * carries only a random delivery id; the token pair travels over the signed
 * relay channel and is stored exactly like the local flow, so the lazy
 * refresh in `getGitlabAccessToken` keeps working instance-side.
 *
 * The optional `return` param (mirrored from the instance-signed authorize
 * state by Cloud) leads back where the connect was started from — project
 * settings, creation wizard — instead of the account git settings.
 *
 * Like the local callback (MIN-324), the tokens land only in the account of
 * the person signed in in this browser, and only if they started the flow:
 * a forwarded authorize link must not store someone else's GitLab account
 * under the sender's minddy account (MIN-1106). Every response passes
 * through `applyCookies`.
 */
const DELIVERY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function redirectTo(
  outcome: "connected" | "error",
  returnPath?: string | null,
  connectionId?: string | null,
) {
  const base = safeRelayReturnPath(returnPath);
  const url = new URL(base, canonicalAppOrigin());
  url.searchParams.set("git", outcome);
  // The plain account-settings page ignores the connection id; every other
  // return page uses it to resume exactly like the local callback does.
  if (connectionId && base !== "/settings?tab=git") {
    url.searchParams.set("connection", connectionId);
  }
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const { userId: sessionUserId, applyCookies } = await readForgeCallbackSession(request);
  const returnPath = request.nextUrl.searchParams.get("return");
  if (!isForgeRelayClientConfigured()) {
    return applyCookies(redirectTo("error"));
  }
  const deliveryId = request.nextUrl.searchParams.get("delivery");
  if (!deliveryId || !DELIVERY_ID_PATTERN.test(deliveryId)) {
    return applyCookies(redirectTo("error"));
  }
  // No session, no delivery read: nobody here to receive it.
  if (!sessionUserId) return applyCookies(redirectTo("error", returnPath));

  try {
    const result = await relayRequest<DeliveryResult>("/api/relay/gitlab/delivery", { deliveryId });
    const delivery = result.ok && result.data?.status === "delivered" ? result.data.delivery : null;
    if (!delivery?.tokens?.refreshToken || !delivery.tokens.expiresAt || !delivery.account) {
      console.error("[git/gitlab/relay-callback] delivery unavailable:", result.error);
      return applyCookies(redirectTo("error", returnPath));
    }
    if (!sessionMatchesState(sessionUserId, delivery.userId)) {
      return applyCookies(redirectTo("error", returnPath));
    }

    const connectionId = await upsertGitlabConnection({
      userId: delivery.userId,
      providerAccountId: String(delivery.account.id),
      accountLogin: delivery.account.login || null,
      tokens: {
        accessToken: delivery.tokens.accessToken,
        refreshToken: delivery.tokens.refreshToken,
        expiresAt: delivery.tokens.expiresAt,
        scope: delivery.tokens.scope ?? "",
      },
      // The token pair belongs to the MANAGED app's client: the marker routes
      // its refresh grants through the relay instead of a local app.
      source: "relay",
    });
    return applyCookies(redirectTo("connected", returnPath, connectionId));
  } catch (err) {
    console.error("[git/gitlab/relay-callback] failed:", err);
    return applyCookies(redirectTo("error", returnPath));
  }
}
