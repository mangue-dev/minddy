"use client";

import { useEffect } from "react";

import { closeInboxNotifications } from "./dismiss";

/**
 * Clears the inbox's system notifications while the inbox is open (MIN-1424):
 * when it opens, when the person comes back to the app with it open, when a
 * browser push lands on it, and when it closes. The last one covers the apps,
 * whose page is not told when Apple delivers a push.
 */
export function useClearInboxNotifications(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    const clear = () => {
      // Behind another tab or app, nobody has seen the row yet.
      if (document.visibilityState === "visible") void closeInboxNotifications();
    };
    const onMessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === "push-shown") clear();
    };

    clear();
    document.addEventListener("visibilitychange", clear);
    // Absent outside a secure context.
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      document.removeEventListener("visibilitychange", clear);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      clear();
    };
  }, [open]);
}
