"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/lib/auth-context";
import {
  ACCOUNT_THEME_META_KEY,
  resolveStoredAccountTheme,
} from "@/lib/account-theme";
import {
  accountAppearanceChange,
  readAccountAppearance,
  type SeenAccountAppearance,
} from "@/lib/account-appearance-sync";
import { getSupabase } from "@/lib/supabase";
import { hasPendingAppearanceWrite } from "@/lib/use-account-theme";
import {
  applyDocumentAppearance,
  clearDocumentAppearance,
} from "@/lib/theme-appearance";

/** A return to the foreground re-reads the account at most this often. */
const FOREGROUND_REFRESH_INTERVAL_MS = 60_000;

/**
 * Reconciles the device theme with the ACCOUNT theme.
 *
 * The pre-paint path (proxy header → ThemeInitScript) already renders the
 * account theme correctly on every document load; this component covers what
 * a document load cannot see:
 *
 * - **Legacy accounts** — `user_metadata.theme` doesn't exist yet. The current
 *   device preference is CLAIMED as the account setting, so the fleet adopts
 *   itself the first time each account opens the app (same repair-at-session
 *   pattern as the `locale` refresher in AuthProvider). A device without any
 *   stored choice claims nothing: an absence stays an absence.
 * - **Drift within a live session** — a stale localStorage (the cache the
 *   provider reads on mount) is corrected from the metadata right after
 *   hydration instead of waiting for the next reload.
 * - **Changes made on another device (MIN-1077)** — the mobile and desktop
 *   apps keep one document for days and only come back to the foreground, so
 *   "the next document load" may never come. A return to the foreground
 *   refreshes the session (at most once a minute), which brings the account
 *   as it is now into the auth context, and every later copy of the account
 *   is applied when its theme or palettes MOVED since the last one seen.
 *
 * Comparing against the last account value, never against the device, is
 * what keeps the user's own click safe: supabase-js re-issues auth events
 * with fresh objects constantly, and a copy that predates a write still in
 * flight would otherwise put the old value back. Copies received while this
 * device has an appearance write in flight are skipped for the same reason.
 */
export function ThemeAccountSync() {
  const { user, updateUserMetadata } = useAuth();
  const { theme, setTheme } = useTheme();

  // Live mirror of the applied theme: the effects below must read the
  // CURRENT value, not the one captured when they were set up.
  const themeRef = useRef(theme);
  themeRef.current = theme;

  // The user id the sign-in reconciliation ran for, and the account's
  // appearance as last seen for it.
  const syncedFor = useRef<string | null>(null);
  const seen = useRef<SeenAccountAppearance | null>(null);

  useEffect(() => {
    if (!user) return;
    const meta = user.user_metadata;

    if (syncedFor.current === user.id && seen.current) {
      if (hasPendingAppearanceWrite()) return;
      const change = accountAppearanceChange(seen.current, meta);
      seen.current = change.seen;
      if (change.appearance) {
        applyDocumentAppearance(document.documentElement, change.appearance);
      }
      if (change.theme && themeRef.current !== change.theme) setTheme(change.theme);
      return;
    }

    syncedFor.current = user.id;
    seen.current = readAccountAppearance(meta);
    applyDocumentAppearance(document.documentElement, seen.current.appearance);

    const saved = seen.current.theme;
    if (saved) {
      if (themeRef.current !== saved) setTheme(saved);
      return;
    }
    // No account theme yet: claim the device's own preference, once.
    const local = resolveStoredAccountTheme(window.localStorage);
    if (local) {
      void updateUserMetadata({ [ACCOUNT_THEME_META_KEY]: local }).catch(
        () => {},
      );
    }
  }, [user, setTheme, updateUserMetadata]);

  // Back in the foreground: refresh the session, whose TOKEN_REFRESHED event
  // hands the auth context the account as it is now (the effect above takes
  // it from there). A plain `getUser()` would not do: it leaves the stored
  // session, and with it every later copy of the account, on the old value.
  const signedIn = user !== null;
  useEffect(() => {
    if (!signedIn) return;
    let lastRefresh = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastRefresh < FOREGROUND_REFRESH_INTERVAL_MS) return;
      lastRefresh = Date.now();
      void getSupabase().auth.refreshSession().catch(() => {});
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [signedIn]);

  // On unmount the palettes leave with the shell. Resetting the guard lets a
  // remount (React's development double-mount included) apply them again.
  useEffect(
    () => () => {
      syncedFor.current = null;
      seen.current = null;
      clearDocumentAppearance(document.documentElement);
    },
    [],
  );

  return null;
}
