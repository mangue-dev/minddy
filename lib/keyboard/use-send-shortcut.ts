"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isSendShortcut, type SendKeyEvent, type SendScope } from "@/lib/keyboard/send-shortcut";

const TOUCH_SCREEN = "(pointer: coarse)";

function subscribeTouchScreen(notify: () => void) {
  const query = window.matchMedia?.(TOUCH_SCREEN);
  query?.addEventListener?.("change", notify);
  return () => query?.removeEventListener?.("change", notify);
}

const onTouchScreen = () => window.matchMedia?.(TOUCH_SCREEN)?.matches === true;

/**
 * Does plain Enter send in this scope? Never in a long text, and never on a
 * touch screen: its keyboard has no handy Shift + Enter, and the send button
 * sits right above it.
 */
export function useEnterSends(scope: SendScope = "composer"): boolean {
  const touch = useSyncExternalStore(subscribeTouchScreen, onTouchScreen, () => false);
  return scope === "composer" && !touch;
}

/**
 * The send test, already bound to the scope, which composers plug in:
 *
 * ```tsx
 * const isSend = useIsSendShortcut();
 * onKeyDown={(e) => { if (isSend(e)) { e.preventDefault(); send(); } }}
 * ```
 *
 * A long text asks for the `form` scope: only ⌘/Ctrl + Enter sends it.
 * Stable, so a handler's `useCallback` can depend on it.
 */
export function useIsSendShortcut(scope: SendScope = "composer") {
  const enterSends = useEnterSends(scope);
  return useCallback((e: SendKeyEvent) => isSendShortcut(e, enterSends), [enterSends]);
}
