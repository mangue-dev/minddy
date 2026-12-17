"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";

import { CodeSessionNotifier, type CodeNoticeText } from "@/lib/code-agent/session-notifications";
import { fetchWorkingCodeSessions } from "@/lib/code-sessions-api";
import { getDesktopBridge, type DesktopCodeBridge } from "@/lib/desktop/bridge";
import { codeRecordersFor, codeSessionQuery } from "@/lib/use-code-session";

/** Time before a session that could not be read is tried again. */
const RETRY_MS = 5_000;
/** Time before the sessions a past run left working are looked up again. */
const SETTLE_RETRY_MS = 60_000;

/**
 * Keeps recording the code agent sessions this computer runs while no chat
 * shows them (MIN-1132): a conversation closed mid-turn, or every running one
 * after the page reloads. When the app starts, it also closes those a past
 * run left working. While the window does not have the focus, a native banner
 * says that a turn ended or that the CLI waits for an answer. Renders nothing;
 * mounted once, in the desktop app.
 */
export default function CodeSessionKeeper({ bridge, userId }: { bridge: DesktopCodeBridge; userId: string }) {
  const client = useQueryClient();
  const t = useTranslations("CodeAgent");
  const text = useRef<CodeNoticeText | null>(null);
  useLayoutEffect(() => {
    text.current = {
      finished: (cli) => t("noticeFinished", { cli }),
      failed: (cli) => t("noticeFailed", { cli }),
      approval: (tool) => t("approvalTitle", { tool }),
    };
  }, [t]);

  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop?.notificationCapabilities?.localNativeBanners || !desktop.showLocalNotification) return;
    const notifier = new CodeSessionNotifier({
      show: (payload) => desktop.showLocalNotification?.(payload),
      dismiss: (id) => desktop.dismissLocalNotification?.(id),
      focused: () => document.hasFocus(),
      text: () => text.current!,
    });
    const stopListening = codeRecordersFor(bridge).onEvents(notifier.receive);
    return () => {
      stopListening();
      notifier.dismissAll();
    };
  }, [bridge, userId]);

  useEffect(() => {
    const recorders = codeRecordersFor(bridge);
    const tried = new Map<string, number>();
    let stopped = false;

    const keep = async (sessionId: string) => {
      const last = tried.get(sessionId);
      if (recorders.has(sessionId) || (last !== undefined && Date.now() - last < RETRY_MS)) return;
      tried.set(sessionId, Date.now());
      try {
        const detail = await client.fetchQuery(codeSessionQuery(client, sessionId));
        if (stopped) return;
        // Left running by the account signed in before this one.
        if (detail.session.owner.id !== userId) await bridge.close(sessionId);
        else await recorders.adopt(detail);
      } catch {
        // Offline: its next event tries again, and the desktop replays the rest.
      }
    };

    const stopListening = recorders.onUnknown((sessionId) => void keep(sessionId));
    void bridge.live().then((running) => {
      for (const sessionId of running) void keep(sessionId);
    }, () => {});

    let retry: ReturnType<typeof setTimeout> | undefined;
    const settle = async () => {
      let settled = true;
      try {
        const deviceId = await bridge.deviceId();
        if (!deviceId) return;
        for (const session of await fetchWorkingCodeSessions(deviceId)) {
          const detail = await client.fetchQuery(codeSessionQuery(client, session.id));
          if (stopped) return;
          settled = await recorders.settle(detail) && settled;
        }
      } catch {
        settled = false;
      }
      if (!settled && !stopped) retry = setTimeout(() => void settle(), SETTLE_RETRY_MS);
    };
    void settle();

    const saveHidden = () => {
      if (document.visibilityState === "hidden") recorders.flush();
    };
    const saveAll = () => recorders.flush();
    document.addEventListener("visibilitychange", saveHidden);
    window.addEventListener("pagehide", saveAll);
    return () => {
      stopped = true;
      clearTimeout(retry);
      stopListening();
      document.removeEventListener("visibilitychange", saveHidden);
      window.removeEventListener("pagehide", saveAll);
    };
  }, [bridge, client, userId]);

  return null;
}
