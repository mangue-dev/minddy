"use client";

import { useEffect, useRef } from "react";

import { useAuthOptional } from "@/lib/auth-context";
import {
  applyCodePreferences, CODE_PREFERENCES_META_KEY, parseCodePreferences, readCodePreferences,
  subscribeCodePreferences, type CodePreferences,
} from "@/lib/code-agent/cli-preference";
import { stepFromAccount, stepFromDevice, type CodePreferencesStep } from "@/lib/code-agent/code-preferences-sync";

/** Picks made in a row (a CLI, then its model) reach the account in one write. */
const PUSH_DELAY_MS = 400;

/**
 * Keeps the code agent picks (CLI, model and thinking level, permission mode,
 * worktree) on the account, so a sign-in finds them again, on this computer or another.
 * Mounted once per signed-in account in the desktop app (`DesktopCodeSessions`,
 * keyed by the account), where the code agent runs.
 *
 * While a write is waiting or in flight, copies of the account are left
 * alone: they may predate it and would put the previous picks back.
 */
export default function CodePreferencesSync() {
  const auth = useAuthOptional();
  const user = auth?.user ?? null;
  const updateRef = useRef(auth?.updateUserMetadata);
  updateRef.current = auth?.updateUserMetadata;

  const seen = useRef<CodePreferences | null | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const writing = useRef(0);
  const runRef = useRef<((step: CodePreferencesStep) => void) | null>(null);

  useEffect(() => {
    const send = (value: CodePreferences) => {
      timer.current = undefined;
      const update = updateRef.current;
      if (!update) return;
      writing.current += 1;
      void update({ [CODE_PREFERENCES_META_KEY]: value }).catch(() => {}).finally(() => {
        writing.current -= 1;
      });
    };
    const run = (step: CodePreferencesStep) => {
      seen.current = step.seen;
      if (step.apply) applyCodePreferences(step.apply);
      if (!step.push) return;
      const value = step.push;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => send(value), PUSH_DELAY_MS);
    };
    runRef.current = run;
    const stop = subscribeCodePreferences(() => {
      if (seen.current === undefined) return;
      run(stepFromDevice(seen.current, readCodePreferences()));
    });
    return () => {
      stop();
      window.clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!user || !runRef.current) return;
    if (timer.current !== undefined || writing.current > 0) return;
    const account = parseCodePreferences((user.user_metadata as Record<string, unknown> | undefined)?.[CODE_PREFERENCES_META_KEY]);
    runRef.current(stepFromAccount(seen.current, account, readCodePreferences()));
  }, [user]);

  return null;
}
