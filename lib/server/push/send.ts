import "server-only";

import type { WebPushError } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

import { configureWebPush } from "./vapid";
import { apnsTarget, sendApnsNotification } from "./apns";
import { sendWnsNotification } from "./wns";
import type { PushPayload } from "./payload";
import { sendPinnedWebPushNotification } from "./web";
import { openPush } from "./content";

/**
 * Web Push delivery and the related subscription maintenance (MIN-183).
 *
 * ## The contract: never throw
 *
 * This has the same contract as `insertNotifications`: log and swallow. An unreachable
 * push service must not fail the comment that triggered it or the automation cascade
 * containing it.
 *
 * ## Subscriptions DIE, and that's normal
 *
 * A subscription has no announced end of life. The user can uninstall the PWA,
 * revoke permission, or delete site data, after which the endpoint permanently
 * responds with 404 or 410. Without purging, the table would accumulate dead rows
 * that settings still present as active devices and every event would keep trying.
 * Purging therefore happens here, when the push service reports it.
 *
 * Other status codes deliberately have different handling:
 * - 403 means the signature was refused because the VAPID keys changed beneath
 *   the subscription. The device is not dead; deleting it would erase evidence.
 * - 413 means the payload is too large, which is a construction bug, not a device issue.
 * - 429 and 5xx are transient. Count the failure and keep the subscription.
 *
 * ## One device at a time
 *
 * A notification reaches one device (`routing.ts`), so its devices are tried
 * in order and the first one that takes it ends the delivery.
 */

/** The device fields needed for delivery. */
export interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  transport?: "web" | "apns" | "wns";
  p256dh: string | null;
  auth: string | null;
  /** The APNs app and gateway recorded with the token; absent on older rows. */
  apns_platform?: string | null;
  apns_environment?: string | null;
  user_agent?: string | null;
  /** The session that registered it, the same as its report in `notification_devices`. */
  auth_session_id?: string | null;
  last_seen_at?: string | null;
  last_push_at?: string | null;
}

/**
 * After 24 hours an inbox notification is stale. A device returning three days
 * later should not receive a burst of old alerts.
 */
const TTL_SECONDS = 60 * 60 * 24;

/** The delivery outcome exposed to callers. */
export type PushSendOutcome = "sent" | "gone" | "failed" | "skipped";

const statusOf = (e: unknown): number | null => {
  const status = (e as WebPushError | undefined)?.statusCode;
  return typeof status === "number" ? status : null;
};

/**
 * Delivers to one device and maintains its row: success updates the timestamp and
 * resets failures, a dead subscription is removed, and transient failures increment.
 */
async function sendToSubscription(
  service: SupabaseClient,
  sub: PushSubscriptionRow,
  payload: PushPayload
): Promise<PushSendOutcome> {
  if (sub.transport === "apns") {
    const target = apnsTarget(sub.apns_platform, sub.apns_environment);
    const response = await sendApnsNotification(sub.endpoint, payload, target);
    if (response.status === 200) {
      await service
        .from("push_subscriptions")
        .update({ last_push_at: new Date().toISOString(), failure_count: 0 })
        .eq("id", sub.id);
      return "sent";
    }
    if (
      response.status === 410 ||
      response.reason === "BadDeviceToken" ||
      response.reason === "Unregistered"
    ) {
      await service.from("push_subscriptions").delete().eq("id", sub.id);
      return "gone";
    }
    // The reason separates a refused device from a refused key (MIN-1390):
    // `BadEnvironmentKeyIdInToken` says the APNs key does not cover the
    // gateway of this device's build. The row stays: the device is fine.
    console.error("[push/apns] delivery_failed", {
      status: response.status, reason: response.reason, ...target,
    });
    await incrementFailureCount(service, sub.id);
    return "failed";
  }

  if (sub.transport === "wns") {
    const response = await sendWnsNotification(sub.endpoint, payload, TTL_SECONDS);
    if (response.status === 200) {
      await service
        .from("push_subscriptions")
        .update({ last_push_at: new Date().toISOString(), failure_count: 0 })
        .eq("id", sub.id);
      return "sent";
    }
    if (response.status === 404 || response.status === 410) {
      await service.from("push_subscriptions").delete().eq("id", sub.id);
      return "gone";
    }
    console.error(
      "[push/wns] delivery_failed", { status: response.status }
    );
    await incrementFailureCount(service, sub.id);
    return "failed";
  }

  if (!configureWebPush() || !sub.p256dh || !sub.auth) return "skipped";
  try {
    await sendPinnedWebPushNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      JSON.stringify({ ...payload, sentAt: Date.now() }),
      { TTL: TTL_SECONDS, urgency: "normal" }
    );
    await service
      .from("push_subscriptions")
      .update({ last_push_at: new Date().toISOString(), failure_count: 0 })
      .eq("id", sub.id);
    return "sent";
  } catch (e) {
    const status = statusOf(e);

    if (status === 404 || status === 410) {
      // The subscription no longer exists with the push service. Nothing to repair:
      // the line will never again designate a reachable device.
      await service.from("push_subscriptions").delete().eq("id", sub.id);
      return "gone";
    }

    if (status === 403) {
      console.error(
        "[push] push service returned 403: this subscription no longer matches " +
          "the configured VAPID keys. The device must subscribe again."
      );
      return "failed";
    }

    console.error(
      "[push] delivery_failed", { status }
    );
    // `failure_count + 1` without RPC: the value read may be out of date, but
    // this is a maintenance indicator, not a transactional counter.
    await incrementFailureCount(service, sub.id);
    return "failed";
  }
}

async function incrementFailureCount(service: SupabaseClient, id: string): Promise<void> {
  const { data } = await service
    .from("push_subscriptions")
    .select("failure_count")
    .eq("id", id)
    .maybeSingle();
  if (!data) return;
  await service
    .from("push_subscriptions")
    .update({ failure_count: ((data.failure_count as number) ?? 0) + 1 })
    .eq("id", id);
}

/**
 * An account's active devices. The service client reads on another user's behalf,
 * outside any authenticated request.
 */
export async function activeSubscriptionsOf(
  service: SupabaseClient,
  userId: string
): Promise<PushSubscriptionRow[]> {
  const { data, error } = await service
    .from("push_subscriptions")
    .select("id, user_id, endpoint, endpoint_digest, transport, apns_platform, apns_environment, p256dh, auth, native_installation_id, device_label, user_agent, encrypted_content, auth_session_id, last_seen_at, last_push_at")
    .eq("user_id", userId)
    .eq("enabled", true);
  if (error) {
    console.error("[push] subscriptions_read_failed");
    return [];
  }
  return Promise.all((data ?? []).map(async (row) => openPush(row))) as Promise<PushSubscriptionRow[]>;
}

/**
 * Pushes to the first of these devices that takes it, in the order given. A
 * device that shows its own banners has no subscription and is passed over.
 *
 * The payload is already localized from the account's interface preference by
 * the caller, so an old locale captured when a device subscribed cannot make
 * notifications drift from the UI.
 */
export async function sendPushToDevices(
  service: SupabaseClient,
  devices: readonly { subscription: PushSubscriptionRow | null }[],
  payload: PushPayload | null,
): Promise<{ sent: number; gone: number; failed: number }> {
  const tally = { sent: 0, gone: 0, failed: 0 };
  if (!payload) return tally;
  for (const { subscription } of devices) {
    if (!subscription) continue;
    const outcome = await sendToSubscription(service, subscription, payload);
    if (outcome !== "skipped") tally[outcome]++;
    if (outcome === "sent") break;
  }
  return tally;
}
