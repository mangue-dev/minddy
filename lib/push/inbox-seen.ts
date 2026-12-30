"use client";

import { useEffect } from "react";

import { getDesktopBridge } from "@/lib/desktop/bridge";
import { getMobileBridge } from "@/lib/mobile/bridge";
import { closeInboxNotifications } from "./dismiss";
import type { InboxSeen } from "./inbox-seen-contract";

/**
 * Keeps the inbox's system notifications in step between a person's devices
 * (MIN-1424): opening the inbox on one clears them on the others. The server
 * side is `lib/server/push/inbox-seen.ts`.
 */

const ENDPOINT = "/api/account/inbox-seen";
/** Returning to the app more often than this does not ask again: the broadcast covers an app that stayed open. */
const CATCH_UP_MS = 60_000;

/** The inbox is on this device's screen. Best-effort: the next opening says it again. */
export function reportInboxSeen(): void {
  void fetch(ENDPOINT, { method: "POST", keepalive: true }).catch(() => {});
}

/** The realtime bridge received the broadcast: another device, or this one, opened the inbox. */
export function receiveInboxSeen(payload: unknown): void {
  const before = (payload as InboxSeen | null)?.before;
  if (typeof before === "number") void closeInboxNotifications(before);
}

/** Whether this device can have system notifications at all. */
const canHaveNotifications = (): boolean => getDesktopBridge() !== null || getMobileBridge() !== null
  || (typeof Notification !== "undefined" && Notification.permission === "granted");

/** Catches up with an opening this device was not told about, when minddy starts or comes back on screen. */
export function useInboxSeenCatchUp(): void {
  useEffect(() => {
    let askedAt = -Infinity;
    const catchUp = async () => {
      if (document.visibilityState !== "visible" || !canHaveNotifications()) return;
      if (Date.now() - askedAt < CATCH_UP_MS) return;
      askedAt = Date.now();
      try {
        const response = await fetch(ENDPOINT);
        if (response.ok) receiveInboxSeen(await response.json());
      } catch {
        // Offline: the next return asks again.
        askedAt = -Infinity;
      }
    };
    const onVisible = () => void catchUp();
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
}
