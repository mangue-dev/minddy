import { NextResponse } from "next/server";
import { currentVapidKeys } from "@/lib/server/push/vapid";

/**
 * GET /api/push/vapid — the server's VAPID public key (MIN-183).
 *
 * PUBLIC, without authentication, and that's correct: this key is precisely
 * that which each subscribing browser already has, in plain text, in its
 * `PushSubscription`. It identifies the server, it does not authorize anything — it is the
 * PRIVATE half who signs the shipments.
 *
 * The only caller is the service worker's `pushsubscriptionchange` handler:
 * when the browser runs a subscription on its own, the worker must
 * resubscribe, and it doesn't have access to the runtime configuration of
 * the page.
 *
 * The key comes from the environment file or from the instance's own pair
 * (MIN-856). `key: null` when push is not configured — the worker stops
 * there instead of subscribing with `undefined`.
 */
export function GET() {
  return NextResponse.json(
    { key: currentVapidKeys()?.publicKey ?? null },
    // The instance's pair can be regenerated: never serve a former key.
    { headers: { "Cache-Control": "no-store" } },
  );
}
