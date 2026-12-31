"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAuthOptional } from "@/lib/auth-context";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { useCodeBridge, useCodeDeviceId } from "@/lib/code-agent/use-code-desktop";

/**
 * Opens the system's terminal in a conversation's folder (MIN-1278), from its
 * menu or by keyboard: its owner's alone, in the desktop app that runs it.
 */
export function useCodeTerminal(): {
  available: (session: CodeSession) => boolean;
  open: (session: CodeSession) => Promise<void>;
} {
  const t = useTranslations("AgentsPage");
  const userId = useAuthOptional()?.user?.id ?? null;
  const bridge = useCodeBridge();
  const deviceId = useCodeDeviceId();
  const available = useCallback((session: CodeSession) =>
    session.owner.id === userId && bridge?.openTerminal !== undefined && deviceId !== null && session.deviceId === deviceId,
  [userId, bridge, deviceId]);
  const open = useCallback(async (session: CodeSession) => {
    const outcome = await bridge?.openTerminal?.({
      sessionId: session.id, projectId: session.projectId, withoutFolder: session.withoutFolder,
      sideChatOf: session.sideChatOf?.sessionId ?? null,
    }).catch(() => "failed" as const);
    if (outcome !== "opened") toast.error(t(outcome === "no_folder" ? "openTerminalNoFolder" : "openTerminalFailed"));
  }, [bridge, t]);
  return { available, open };
}
