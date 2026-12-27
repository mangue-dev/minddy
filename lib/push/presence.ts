"use client";

import { useSyncExternalStore } from "react";

import { deviceFromUserAgent } from "@/lib/device-label";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import { getMobileBridge } from "@/lib/mobile/bridge";
import type { PushTransportCapabilities } from "@/lib/push-devices-api";
import { DEVICE_REPORT_MS, type DeviceReport, type DeviceReportAnswer } from "./presence-report";

/**
 * This device's side of choosing where a notification goes (MIN-1341): when
 * the person last used it, and which banners it shows itself.
 *
 * On a computer the desktop app asks the system, since its owner may be at
 * work in another app. A phone in use is a phone whose screen shows minddy. A
 * browser tab only knows about itself: it counts while it has the focus and
 * receives input.
 */

let lastInputAt = 0;

/** The person typed, clicked or scrolled in this page. */
export function noteDeviceInput(): void {
  lastInputAt = Date.now();
}

const isPhone = (): boolean => getMobileBridge() !== null
  || ["iPhone", "iPad", "Android"].includes(deviceFromUserAgent(navigator.userAgent).platform ?? "");

/** Time since the person used this device; null when they left it, undefined when there is nothing to report. */
export async function readDeviceIdle(): Promise<number | null | undefined> {
  const desktop = getDesktopBridge();
  if (desktop) {
    // A shell from before this question: its app being open is all there is to know.
    const use = await desktop.computerUse?.().catch(() => null) ?? { idleMs: 0, away: false };
    return use.away ? null : use.idleMs;
  }
  if (document.visibilityState !== "visible") return undefined;
  if (isPhone()) return 0;
  const idle = Date.now() - lastInputAt;
  return document.hasFocus() && idle < DEVICE_REPORT_MS ? idle : undefined;
}

/** The banners this desktop app shows itself while it is open. */
function ownBanners(capabilities: PushTransportCapabilities | null): Pick<DeviceReport, "showsInbox" | "showsAgents"> {
  const desktop = getDesktopBridge();
  const banners = desktop?.notificationCapabilities;
  if (!desktop?.showLocalNotification || !banners?.localNativeBanners) return { showsInbox: false, showsAgents: false };
  // A shell that can receive native push still needs a server that sends it.
  const pushed = banners.backgroundTransport;
  return {
    showsInbox: pushed === null || (capabilities !== null && !capabilities[pushed]),
    showsAgents: desktop.code !== undefined,
  };
}

let capabilities: PushTransportCapabilities | null = null;
let deviceId: string | null = null;
const listeners = new Set<() => void>();

function setDeviceId(id: string | null): void {
  if (id === deviceId) return;
  deviceId = id;
  for (const listener of listeners) listener();
}

/** What the server can push to, once known: a desktop app shows the rest itself. */
export function setPushCapabilities(known: PushTransportCapabilities | null): void {
  capabilities = known;
}

/** Another account signed in: this device is not known to it yet. */
export function forgetNotificationDevice(): void {
  setDeviceId(null);
}

/** This device's id in `banner_device_id`, null until the server answered a first report. */
export function useNotificationDeviceId(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => deviceId,
    () => null,
  );
}

async function send(report: DeviceReport, keepalive = false): Promise<DeviceReportAnswer> {
  const response = await fetch("/api/account/notification-device", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report),
    keepalive,
  });
  if (!response.ok) throw new Error("Unable to report this device");
  return await response.json() as DeviceReportAnswer;
}

export async function reportDevice(idleMs: number | null): Promise<void> {
  setDeviceId((await send({ idleMs, ...ownBanners(capabilities) })).deviceId);
}

/** The desktop app closes: the next notification goes elsewhere at once. */
export function reportDeviceClosed(): void {
  void send({ idleMs: null, showsInbox: false, showsAgents: false }, true).catch(() => {});
}

/**
 * Whether a code agent's notice belongs on this desktop app now, rather than
 * on the phone. True when the server cannot say: a banner too many is better
 * than none.
 */
export async function isAgentNoticeHere(): Promise<boolean> {
  try {
    const idleMs = await readDeviceIdle() ?? null;
    return (await send({ idleMs, ...ownBanners(capabilities), ask: "agents" })).chosen !== false;
  } catch {
    return true;
  }
}
