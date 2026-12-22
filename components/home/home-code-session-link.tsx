"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";

/**
 * `/home?session=8b1e04aa` (MIN-1132), as conversation links were written
 * before the Agents page (MIN-1234): opens the assistant in Code mode on that
 * conversation, then drops the parameter, so reloading
 * or coming back to Home does not open it again. Renders nothing.
 */
export function HomeCodeSessionLink() {
  const router = useRouter();
  const session = useSearchParams().get("session");
  const { open } = useAssistantPanelActions();
  useEffect(() => {
    if (!session) return;
    open({ codeSessionId: session, displayMode: "expanded" });
    router.replace("/home");
  }, [session, open, router]);
  return null;
}
