"use client";

import { useTranslations } from "next-intl";
import { AgentOrb } from "@/components/agent-orb";
import { TOOL_LINE_CLASS } from "@/components/assistant/tool-call-display";
import { cn } from "@/lib/utils";

/**
 * What shows under a message instead of `ThinkingStep` while the computer
 * clones the project's repository (MIN-1344): the agent has not started, and
 * the wait is long enough to look like a message that was never sent.
 */
export function CodeCloningStep() {
  const t = useTranslations("CodeAgent");
  return (
    <div role="status" className="text-muted-foreground">
      <div className={cn(TOOL_LINE_CLASS, "items-start")}>
        <span className="flex h-lh shrink-0 items-center"><AgentOrb state="reasoning" /></span>
        <span className="min-w-0">
          <span className="block text-shimmer">{t("cloning")}</span>
          <span className="block">{t("cloningWait")}</span>
        </span>
      </div>
    </div>
  );
}
