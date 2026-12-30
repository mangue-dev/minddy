import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { INBOX_SEEN_BROADCAST } from "@/lib/push/inbox-seen-contract";
import { capability } from "@/lib/server/capabilities";
import { sendApnsInboxSeen, apnsTarget } from "./apns";
import { deviceKindFromUserAgent } from "./routing";
import { activeSubscriptionsOf } from "./send";

/**
 * The inbox was opened on one device: the others clear its notifications too
 * (MIN-1424). Three ways, since no single one reaches every device:
 *
 * - a page that runs, even hidden, hears the broadcast on the user's topic;
 * - an iPhone suspends the page, so its app gets a silent push;
 * - a device neither reached (closed, asleep, offline) asks when minddy comes
 *   back on screen (`inboxSeenBefore`).
 *
 * A browser cannot be sent a silent push: Web Push requires each one to show
 * something.
 */

export interface InboxSeenDevice {
  userId: string;
  sessionId: string;
  userAgent: string | null;
}

const time = (value: string | null | undefined): number => Date.parse(value ?? "") || 0;

/** When the account last opened its inbox, on any device; 0 when never. Throws when it cannot be read. */
async function lastInboxSeen(service: SupabaseClient, userId: string): Promise<number> {
  const { data, error } = await service
    .from("notification_devices")
    .select("inbox_seen_at")
    .eq("user_id", userId);
  if (error) throw new Error("Unable to read when the inbox was opened");
  return Math.max(0, ...(data ?? []).map((row) => time(row.inbox_seen_at as string | null)));
}

/** Records the opening. Returns the one before it, which `tellOtherDevices` needs. */
export async function recordInboxSeen(service: SupabaseClient, device: InboxSeenDevice, now: number): Promise<number> {
  const previous = await lastInboxSeen(service, device.userId);
  const { error } = await service
    .from("notification_devices")
    .upsert({
      session_id: device.sessionId,
      user_id: device.userId,
      kind: deviceKindFromUserAgent(device.userAgent),
      inbox_seen_at: new Date(now).toISOString(),
    }, { onConflict: "session_id" });
  if (error) throw new Error("Unable to record that the inbox was opened");
  return previous;
}

/** Tells the account's other devices. Best-effort: they catch up later otherwise. */
export async function tellOtherDevices(
  service: SupabaseClient,
  device: Pick<InboxSeenDevice, "userId" | "sessionId">,
  now: number,
  previous: number,
): Promise<void> {
  await Promise.all([
    service.rpc("broadcast_private_realtime", {
      p_topic: `user:${device.userId.toLowerCase()}`,
      p_event: INBOX_SEEN_BROADCAST,
      p_payload: { before: now },
    }).then(({ error }) => {
      if (error) console.error("[push] inbox_seen_broadcast_failed");
    }),
    pushToPhones(service, device, now, previous),
  ]);
}

async function pushToPhones(
  service: SupabaseClient,
  { userId, sessionId }: Pick<InboxSeenDevice, "userId" | "sessionId">,
  now: number,
  previous: number,
): Promise<void> {
  if (!capability("apns").configured) return;
  const phones = (await activeSubscriptionsOf(service, userId)).filter((sub) =>
    sub.transport === "apns" && sub.apns_platform === "ios" && sub.auth_session_id !== sessionId
    // Nothing arrived there since it was last cleared. iOS allows an app only
    // a few silent pushes an hour, so none is spent for nothing.
    && time(sub.last_push_at) > previous);
  await Promise.all(phones.map((sub) =>
    sendApnsInboxSeen(sub.endpoint, now, apnsTarget(sub.apns_platform, sub.apns_environment))));
}

/**
 * The time before which this device's inbox notifications were seen, here or
 * on another device; null when there is nothing to clear.
 */
export async function inboxSeenBefore(service: SupabaseClient, device: InboxSeenDevice): Promise<number | null> {
  const seen = await lastInboxSeen(service, device.userId);
  if (!seen) return null;
  if (deviceKindFromUserAgent(device.userAgent) !== "desktop") return seen;
  // macOS does not tell the desktop app when a push was sent, so it clears all
  // of them or none: none once a newer one reached it.
  const own = (await activeSubscriptionsOf(service, device.userId))
    .find((sub) => sub.auth_session_id === device.sessionId);
  return own && time(own.last_push_at) > seen ? null : seen;
}
