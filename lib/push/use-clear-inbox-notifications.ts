"use client";

import { useEffect } from "react";

import { closeInboxNotifications } from "./dismiss";
import { reportInboxSeen } from "./inbox-seen";

/**
 * Clears the inbox's system notifications while the inbox is open (MIN-1424):
 * when it opens, when the person comes back to the app with it open, when a
 * browser push lands on it, and when it closes. The last one covers the apps,
 * whose page is not told when Apple delivers a push. The first two also clear
 * the person's other devices.
 */
export function useClearInboxNotifications(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    // Behind another tab or app, nobody has seen the row yet.
    const onScreen = () => document.visibilityState === "visible";
    const clear = () => {
      if (onScreen()) void closeInboxNotifications();
    };
    const seen = () => {
      clear();
      if (onScreen()) reportInboxSeen();
    };
    const onMessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === "push-shown") clear();
    };

    seen();
    document.addEventListener("visibilitychange", seen);
    // Absent outside a secure context.
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      clear();
    };
  }, [open]);
}
