"use client";

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import {
  DEFAULT_SEND_MODE,
  isSendShortcut,
  type SendKeyEvent,
  type SendMode,
  type SendScope,
} from "@/lib/keyboard/send-shortcut";

/**
 * The account's send mode, as read by composers.
 *
 * A context, and NOT a `useAuth()` in each composer: these components are
 * mounted on both sides of authentication. The public board (MIN-37) renders
 * the same comment field for an anonymous visitor, and going through the
 * account would pull `lib/auth-context`, so the Supabase client, into the
 * bundle of a public page that loads neither.
 *
 * One place fills it: the application shell
 * ([app/(app)/send-mode-boundary.tsx]), which has the account at hand.
 * Everywhere else (public pages, authentication screens) the default applies.
 */
const SendModeContext = createContext<SendMode>(DEFAULT_SEND_MODE);

export function SendModeProvider({
  mode,
  children,
}: {
  mode: SendMode;
  children: ReactNode;
}) {
  return (
    <SendModeContext.Provider value={mode}>{children}</SendModeContext.Provider>
  );
}

const TOUCH_SCREEN = "(pointer: coarse)";

function subscribeTouchScreen(notify: () => void) {
  const query = window.matchMedia?.(TOUCH_SCREEN);
  query?.addEventListener?.("change", notify);
  return () => query?.removeEventListener?.("change", notify);
}

const onTouchScreen = () => window.matchMedia?.(TOUCH_SCREEN)?.matches === true;

/**
 * The send mode in effect here. On a touch screen Enter always breaks the
 * line: its keyboard has no handy Shift + Enter, and the send button sits
 * right above it.
 */
export function useSendMode(): SendMode {
  const mode = useContext(SendModeContext);
  const touch = useSyncExternalStore(subscribeTouchScreen, onTouchScreen, () => false);
  return touch ? "mod-enter" : mode;
}

/**
 * The send test, already bound to the mode, which composers plug in:
 *
 * ```tsx
 * const isSend = useIsSendShortcut();
 * onKeyDown={(e) => { if (isSend(e)) { e.preventDefault(); send(); } }}
 * ```
 *
 * A long text asks for the `form` scope: only ⌘/Ctrl + Enter sends it.
 * Stable as long as the mode does not change, so a handler's `useCallback`
 * can depend on it.
 */
export function useIsSendShortcut(scope: SendScope = "composer") {
  const mode = useSendMode();
  const effective = scope === "form" ? "mod-enter" : mode;
  return useCallback((e: SendKeyEvent) => isSendShortcut(e, effective), [effective]);
}
