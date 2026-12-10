import { type NextRequest, NextResponse } from "next/server";

import { isForgeRelayClientConfigured, relayRequest } from "@/lib/server/forge-relay/client";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { upsertUserIdentity } from "@/lib/server/git/user-identities";
import {
  readForgeCallbackSession,
  sessionMatchesState,
} from "@/lib/server/git/callback-session";
import type { DeliveryResult } from "@/lib/server/forge-relay/user-broker";

/**
 * GET /api/git/github/relay-user-callback?delivery=<id> — the browser hop of
 * the brokered user authorization (docs/managed-forge-relay-plan.md). The
 * browser carries only a random delivery id; the token set travels over the
 * signed relay channel and is stored exactly like the local flow
 * (`upsertUserIdentity`), so refreshes and human gestures stay instance-side.
 *
 * The identity lands only in the account of the person signed in in this
 * browser, and only if they started the flow (MIN-1106), as in the local
 * callback. Every response passes through `applyCookies`.
 */
const DELIVERY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function redirectTo(outcome: "connected" | "error") {
  const url = new URL("/settings?tab=git", canonicalAppOrigin());
  url.searchParams.set("git", outcome);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const { userId: sessionUserId, applyCookies } = await readForgeCallbackSession(request);
  if (!isForgeRelayClientConfigured()) {
    return applyCookies(redirectTo("error"));
  }
  const deliveryId = request.nextUrl.searchParams.get("delivery");
  if (!deliveryId || !DELIVERY_ID_PATTERN.test(deliveryId)) {
    return applyCookies(redirectTo("error"));
  }
  // No session, no delivery read: nobody here to receive it.
  if (!sessionUserId) return applyCookies(redirectTo("error"));

  try {
    const result = await relayRequest<DeliveryResult>("/api/relay/github/user-delivery", { deliveryId });
    const delivery = result.ok && result.data?.status === "delivered" ? result.data.delivery : null;
    if (!delivery?.tokens || !delivery.account) {
      console.error("[git/github/relay-user-callback] delivery unavailable:", result.error);
      return applyCookies(redirectTo("error"));
    }
    if (!sessionMatchesState(sessionUserId, delivery.userId)) {
      return applyCookies(redirectTo("error"));
    }

    await upsertUserIdentity({
      userId: delivery.userId,
      provider: "github",
      providerAccountId: String(delivery.account.id),
      accountLogin: delivery.account.login || null,
      accountAvatarUrl: delivery.account.avatarUrl ?? null,
      tokens: delivery.tokens,
      // The grant belongs to the MANAGED app's client: the marker routes its
      // 8h refreshes through the relay instead of a local app.
      source: "relay",
    });
    return applyCookies(redirectTo("connected"));
  } catch (err) {
    console.error("[git/github/relay-user-callback] failed:", err);
    return applyCookies(redirectTo("error"));
  }
}
