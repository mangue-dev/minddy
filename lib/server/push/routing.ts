import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { deviceFromUserAgent } from "@/lib/device-label";
import { DEVICE_AWAY_MS, DEVICE_OPEN_MS, type DeviceReport } from "@/lib/push/presence-report";
import { capability } from "@/lib/server/capabilities";
import { activeSubscriptionsOf, type PushSubscriptionRow } from "./send";

/**
 * Which device a notification goes to (MIN-1341): one, where the person most
 * likely is, never all of them.
 *
 * Each signed-in device reports when it is used (`components/device-presence.tsx`).
 * Among the devices in use, the desktop app comes first, then the phone or
 * tablet, then the browser. With nobody in front of any of them, the phone
 * comes first: it is the one a person carries. The others follow, in case the
 * first refuses the push.
 */

export type NotificationDeviceKind = "desktop" | "mobile" | "web";

/** What a notification is about: a desktop app may show one kind itself and be pushed the other. */
export type NotificationChannel = "inbox" | "agents";

export interface NotificationDevice {
  /** Its row in `notification_devices`; null for a device that never reported. */
  id: string | null;
  kind: NotificationDeviceKind;
  /** When the person last used it, in epoch milliseconds; null when unknown or left. */
  activeAt: number | null;
  /** The last sign of life of any sort, which only orders devices of one kind. */
  seenAt: number;
  /** The desktop app is open and shows this notification itself: nothing to push. */
  showsItself: boolean;
  subscription: PushSubscriptionRow | null;
}

/** Devices used this close together are used together: their kind decides. */
const TOGETHER_MS = 2 * 60_000;

const IN_USE_ORDER: Record<NotificationDeviceKind, number> = { desktop: 0, mobile: 1, web: 2 };
const AWAY_ORDER: Record<NotificationDeviceKind, number> = { mobile: 0, desktop: 1, web: 2 };

/** The devices a notification goes to, best first. Each one is only for when those before it failed. */
export function rankNotificationDevices(devices: readonly NotificationDevice[], now: number): NotificationDevice[] {
  const latest = Math.max(...devices.map((device) => device.activeAt ?? -Infinity));
  const inUse = (device: NotificationDevice) => device.activeAt !== null
    && now - device.activeAt <= DEVICE_AWAY_MS && latest - device.activeAt <= TOGETHER_MS;
  const by = (order: Record<NotificationDeviceKind, number>) => (a: NotificationDevice, b: NotificationDevice) =>
    order[a.kind] - order[b.kind] || (b.activeAt ?? 0) - (a.activeAt ?? 0) || b.seenAt - a.seenAt;
  return [
    ...devices.filter(inUse).sort(by(IN_USE_ORDER)),
    ...devices.filter((device) => !inUse(device)).sort(by(AWAY_ORDER)),
  ];
}

const MOBILE_PLATFORMS: ReadonlySet<string | null> = new Set(["iPhone", "iPad", "Android"]);

/** The kind of device behind a user agent; both of minddy's shells sign theirs. */
export function deviceKindFromUserAgent(userAgent: string | null | undefined): NotificationDeviceKind {
  if (/\bminddy-desktop\//i.test(userAgent ?? "")) return "desktop";
  if (/\bminddy-mobile\//i.test(userAgent ?? "")) return "mobile";
  return MOBILE_PLATFORMS.has(deviceFromUserAgent(userAgent).platform) ? "mobile" : "web";
}

function kindOfSubscription(sub: PushSubscriptionRow): NotificationDeviceKind {
  if (sub.transport === "apns") return sub.apns_platform === "ios" ? "mobile" : "desktop";
  if (sub.transport === "wns") return "desktop";
  return deviceKindFromUserAgent(sub.user_agent);
}

interface DeviceRow {
  id: string;
  session_id: string;
  kind: NotificationDeviceKind;
  active_at: string | null;
  seen_at: string;
  shows_inbox: boolean;
  shows_agents: boolean;
}

/**
 * The devices of an account that can show a notification of this channel now,
 * best first. Never throws: without the reports, the push subscriptions alone
 * decide.
 */
export async function notificationDevicesOf(
  service: SupabaseClient,
  userId: string,
  channel: NotificationChannel,
  now = Date.now(),
): Promise<NotificationDevice[]> {
  const [subscriptions, reports] = await Promise.all([
    activeSubscriptionsOf(service, userId).catch(() => {
      console.error("[push] subscriptions_read_failed");
      return [];
    }),
    readReports(service, userId),
  ]);
  const bySession = new Map(reports.map((row) => [row.session_id, row]));
  const showsItself = (row: DeviceRow) => now - Date.parse(row.seen_at) <= DEVICE_OPEN_MS
    && (channel === "inbox" ? row.shows_inbox : row.shows_agents);

  const devices: NotificationDevice[] = [];
  for (const subscription of subscriptions) {
    const transport = subscription.transport ?? "web";
    if (!capability(transport === "web" ? "webPush" : transport).configured) continue;
    const report = subscription.auth_session_id ? bySession.get(subscription.auth_session_id) : undefined;
    if (report) bySession.delete(report.session_id);
    devices.push({
      id: report?.id ?? null,
      kind: kindOfSubscription(subscription),
      activeAt: report?.active_at ? Date.parse(report.active_at) : null,
      seenAt: Math.max(Date.parse(report?.seen_at ?? "") || 0, Date.parse(subscription.last_seen_at ?? "") || 0),
      showsItself: report ? showsItself(report) : false,
      subscription,
    });
  }
  // A desktop app without a push transport still shows its own banners while it is open.
  for (const report of bySession.values()) {
    if (!showsItself(report)) continue;
    devices.push({
      id: report.id,
      kind: report.kind,
      activeAt: report.active_at ? Date.parse(report.active_at) : null,
      seenAt: Date.parse(report.seen_at),
      showsItself: true,
      subscription: null,
    });
  }
  return rankNotificationDevices(devices, now);
}

async function readReports(service: SupabaseClient, userId: string): Promise<DeviceRow[]> {
  try {
    const { data, error } = await service
      .from("notification_devices")
      .select("id, session_id, kind, active_at, seen_at, shows_inbox, shows_agents")
      .eq("user_id", userId);
    if (!error) return (data ?? []) as DeviceRow[];
  } catch {
    // Reported below.
  }
  console.error("[push] device_reports_read_failed");
  return [];
}

/** Records what a device said about its use, and returns its id. */
export async function recordDeviceReport(
  service: SupabaseClient,
  device: { userId: string; sessionId: string; userAgent: string | null },
  report: DeviceReport,
  now = Date.now(),
): Promise<string> {
  const kind = deviceKindFromUserAgent(device.userAgent);
  const { data, error } = await service
    .from("notification_devices")
    .upsert({
      session_id: device.sessionId,
      user_id: device.userId,
      kind,
      active_at: report.idleMs === null ? null : new Date(Math.max(0, now - report.idleMs)).toISOString(),
      seen_at: new Date(now).toISOString(),
      // Only the desktop app has banners of its own.
      shows_inbox: kind === "desktop" && report.showsInbox,
      shows_agents: kind === "desktop" && report.showsAgents,
    }, { onConflict: "session_id" })
    .select("id")
    .single();
  if (error || !data) throw new Error("Unable to record the device report");
  return data.id as string;
}
