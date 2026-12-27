"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { useAuthOptional } from "../auth-context";
import { resolveNotificationPrefs } from "../notification-prefs";
import { fetchCodeNotice } from "../code-sessions-api";
import { getDesktopBridge, type DesktopCodeBridge } from "../desktop/bridge";
import { isAgentNoticeHere } from "../push/presence";
import { codeRecordersFor } from "../use-code-session";
import { isCodeSessionOnScreen, useCodeActivity, watchCodeSessionsOnScreen } from "./code-activity";
import { CodeActivityWatcher, CodeSessionNotifier, type CodeNoticeText } from "./session-notifications";

/** The status of a session can arrive before the event that explains it: when to read it again. */
const NOTICE_RETRIES_MS = [2_000, 5_000];

/**
 * The desktop app's banners about the account's code conversations, while its
 * window does not have the focus: those this computer runs, from their events
 * (MIN-1132), and those of a runner or another computer, from the account's
 * activity (MIN-1304). A banner shows only while this computer is the device to
 * notify; otherwise the server pushes to the one that is (MIN-1341). It goes
 * away once its conversation is on screen in the focused window, or read on
 * another device.
 */
export function useCodeSessionNotices(bridge: DesktopCodeBridge, userId: string): void {
  const t = useTranslations("CodeAgent");
  const text = useRef<CodeNoticeText | null>(null);
  useLayoutEffect(() => {
    text.current = {
      finished: (cli) => t("noticeFinished", { cli }),
      failed: (cli) => t("noticeFailed", { cli }),
      approval: (tool) => t("approvalTitle", { tool }),
    };
  }, [t]);

  // The account's switch (MIN-1341), read when a banner would show.
  const wanted = resolveNotificationPrefs(useAuthOptional()?.user?.user_metadata).codeAgent;
  const wantedNow = useRef(wanted);
  useLayoutEffect(() => {
    wantedNow.current = wanted;
  }, [wanted]);

  const activity = useCodeActivity();
  const latest = useRef(activity);
  const [notices, setNotices] = useState<{ notifier: CodeSessionNotifier; watcher: CodeActivityWatcher } | null>(null);

  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop?.notificationCapabilities?.localNativeBanners || !desktop.showLocalNotification) return;
    // Banners whose place is still being asked: one dismissed meanwhile never shows.
    const asking = new Set<string>();
    const notifier = new CodeSessionNotifier({
      show: (payload) => {
        if (!wantedNow.current) return;
        asking.add(payload.id);
        void isAgentNoticeHere().then((here) => {
          if (asking.delete(payload.id) && here) desktop.showLocalNotification?.(payload);
        });
      },
      dismiss: (id) => {
        asking.delete(id);
        desktop.dismissLocalNotification?.(id);
      },
      focused: () => document.hasFocus(),
      text: () => text.current!,
    });
    setNotices({ notifier, watcher: new CodeActivityWatcher() });
    const stopListening = codeRecordersFor(bridge).onEvents(notifier.receive);

    let shown: string[] = [];
    const see = () => {
      if (document.hasFocus()) shown.forEach(notifier.read);
    };
    const stopWatching = watchCodeSessionsOnScreen((sessionIds) => {
      shown = [...sessionIds];
      see();
    });
    window.addEventListener("focus", see);
    return () => {
      stopListening();
      stopWatching();
      window.removeEventListener("focus", see);
      notifier.dismissAll();
      setNotices(null);
    };
  }, [bridge, userId]);

  useEffect(() => {
    latest.current = activity;
    if (!notices || !activity) return;
    const { notifier, watcher } = notices;
    const { handedBack, read } = watcher.next(activity, {
      now: Date.now(), onScreen: isCodeSessionOnScreen, recorded: (id) => codeRecordersFor(bridge).has(id),
    });
    read.forEach(notifier.read);

    const announce = async (sessionId: string) => {
      const since = activity.find(({ id }) => id === sessionId)?.unreadSince;
      for (const delay of [0, ...NOTICE_RETRIES_MS]) {
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        const found = await fetchCodeNotice(sessionId).catch(() => null);
        // Meanwhile it was read on another device, or works again. One this window shows
        // is marked read at once, even behind another window.
        const now = latest.current?.find(({ id }) => id === sessionId);
        if (now ? now.unreadSince !== since : !isCodeSessionOnScreen(sessionId)) return;
        if (!found?.notice) continue;
        notifier.announce(found.session, found.notice);
        return;
      }
    };
    for (const sessionId of handedBack) void announce(sessionId);
  }, [activity, notices, bridge]);
}
