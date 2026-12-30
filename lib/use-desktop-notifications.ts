"use client";

import { useEffect, useRef } from "react";

import { useAuth } from "./auth-context";
import { getDesktopBridge } from "./desktop/bridge";
import { notificationTargetPath } from "./notification-target";
import { useNotificationPlainText } from "./use-notification-text";
import { useNotifications } from "./use-notifications";
import { INBOX_SEEN_EVENT } from "./push/dismiss";
import { useNotificationDeviceId } from "./push/presence";
import type { MyNotification } from "./types";

/**
 * Desktop app real-time native notifications (MIN-291, MIN-474).
 *
 * The MIN-89 real-time bridge is already subscribed to ALL projects of
 * the user and refreshes `["notifications"]` at each writing: the list
 * that we read here therefore arrives by itself, without table, without key, without issuer.
 * The renderer formats inbox rows, while the main process validates the payload
 * and owns Electron's native `Notification` objects.
 *
 * Only the rows the server left to this device (`banner_device_id`) become
 * banners (MIN-1341): the others were pushed, here or to the device the person
 * is using, so one event never produces two.
 *
 * ## Silent boot
 *
 * On the first pass, we SAVES the list without displaying anything. Without that, opening the app in the morning would drop thirty banners at once — things that happened yesterday, none of which are current events. The
 * first list is not news: it is a state.
 */
export function useDesktopNotifications(): void {
  const { notifications, unreadCount, initialized } = useNotifications();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const deviceId = useNotificationDeviceId();
  const plainText = useNotificationPlainText();

  /** `null` until the first list has arrived (see seeding). */
  const seen = useRef<Set<string> | null>(null);
  /** Banners sent to the main process and still associated with unread rows: when each row was written, by id. */
  const shown = useRef(new Map<string, number>());

  // A different account starts with a silent inbox snapshot. Banners from the
  // previous account must not survive sign-out or a session change.
  useEffect(() => {
    seen.current = null;
    return () => {
      const bridge = getDesktopBridge();
      for (const id of shown.current.keys()) bridge?.dismissLocalNotification?.(id);
      shown.current.clear();
      bridge?.setBadgeCount(0);
    };
  }, [userId]);

  // The inbox, opened here or on another device, says what the banners said. Their rows stay unread and
  // known, so none of them comes back.
  useEffect(() => {
    const clear = (event: Event) => {
      const before = (event as CustomEvent<number | undefined>).detail;
      for (const [id, writtenAt] of shown.current) {
        if (typeof before === "number" && writtenAt > before) continue;
        getDesktopBridge()?.dismissLocalNotification?.(id);
        shown.current.delete(id);
      }
    };
    window.addEventListener(INBOX_SEEN_EVENT, clear);
    return () => window.removeEventListener(INBOX_SEEN_EVENT, clear);
  }, []);

  // The dock counter: the exact number of unread numbers, the same one that
  // carries the sidebar. `0` removes the token.
  useEffect(() => {
    const bridge = getDesktopBridge();
    if (bridge?.notificationCapabilities?.badge === "dock") {
      bridge.setBadgeCount(userId ? unreadCount : 0);
    }
  }, [unreadCount, userId]);

  useEffect(() => {
    const bridge = getDesktopBridge();
    // Pending and failed initial requests are not empty inbox snapshots.
    if (!bridge || !userId || !initialized) return;
    const capabilities = bridge.notificationCapabilities;
    if (!capabilities?.localNativeBanners || !bridge.showLocalNotification) return;

    // Existing local banners must follow read/deleted rows even while this
    // device waits for its id.
    const byId = new Map(notifications.map((n) => [n.id, n]));
    for (const id of shown.current.keys()) {
      const row = byId.get(id);
      if (row && !row.read_at) continue;
      bridge.dismissLocalNotification?.(id);
      shown.current.delete(id);
    }

    if (seen.current === null) {
      // The inbox snapshot defines history even before this device has its id.
      // Later arrivals remain fresh until then.
      seen.current = new Set(notifications.map((n) => n.id));
      return;
    }
    if (!deviceId) return;

    const fresh: MyNotification[] = [];
    for (const n of notifications) {
      if (seen.current.has(n.id)) continue;
      if (!n.read_at && n.banner_device_id === deviceId) fresh.push(n);
    }

    // The list goes from newest to oldest; the banners are stacking up
    // in the order of issue. We therefore start from the oldest so that the
    // most recent ends up ON TOP of the stack.
    for (const n of fresh.reverse()) {
      const target = notificationTargetPath(n);
      // The same three lines as the inbox row, the target printed as text.
      const text = plainText(n);
      bridge.showLocalNotification({
        id: n.id,
        title: text.actor,
        body: text.context ? `${text.title}\n${text.context}` : text.title,
        target,
      });
      shown.current.set(n.id, Date.parse(n.created_at));
    }

    // The register follows the list rather than growing indefinitely: one line
    // deleted leaves it, and it won't come back.
    seen.current = new Set(byId.keys());
  }, [notifications, initialized, userId, deviceId, plainText]);
}
