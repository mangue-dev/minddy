"use client";

import { useEffect, useRef } from "react";
import type { CodeSession } from "@/lib/code-agent/sessions";
import type { CodeSessionController } from "@/lib/use-code-session";

/**
 * A side chat runs with the model, thinking level, fast mode, account and
 * permissions of its main conversation (MIN-1279). It takes those that changed there when
 * it opens, once for each change: a failed save is not tried in a loop.
 */
export function useMainSettings(main: CodeSession | undefined, controller: CodeSessionController): void {
  const { session, readOnly, checking, changeModel, changeFast, changeAccount, changePermissionMode } = controller;
  const taken = useRef<string | null>(null);
  const ready = session !== null && readOnly === null && !checking;
  useEffect(() => {
    if (!main || !session || !ready) return;
    const settings = JSON.stringify([main.model, main.effort, main.fastMode, main.permissionMode, main.accountId,
      // Taken once it can be: not while a turn of the side chat runs.
      session.accountId === main.accountId || changeAccount !== null]);
    if (taken.current === settings) return;
    taken.current = settings;
    void (async () => {
      if (session.model !== main.model || session.effort !== main.effort) await changeModel(main.model, main.effort);
      if (session.fastMode !== main.fastMode) await changeFast(main.fastMode);
      if (session.accountId !== main.accountId) await changeAccount?.(main.accountId);
      if (main.permissionMode && session.permissionMode !== main.permissionMode) await changePermissionMode(main.permissionMode);
    })();
  }, [main, session, ready, changeModel, changeFast, changeAccount, changePermissionMode]);
}
