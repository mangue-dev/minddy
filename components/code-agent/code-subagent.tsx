"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { GROUP_SURFACE } from "@/components/ui/card";
import type { CodeSubagentView } from "@/lib/code-agent/to-assistant-messages";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { cn } from "@/lib/utils";
import { CodeModelLogo } from "./code-model-logo";
import { useCodeThread } from "./code-thread-context";

export type ShownSubagentStatus = CodeSubagentView["status"];

/** Where a sub-agent stands on screen: one left running when the CLI stopped was stopped with it. */
export function shownSubagentStatus(view: CodeSubagentView, running: boolean): ShownSubagentStatus {
  if (running) return "running";
  return view.status === "running" ? "interrupted" : view.status;
}

export const SUBAGENT_STATUS_KEYS = {
  running: "subagentRunning",
  done: "subagentDone",
  error: "subagentFailed",
  interrupted: "subagentStopped",
} as const;

/**
 * A sub-agent the CLI started (MIN-1324): a row of its own where it was
 * launched, saying where it stands and what it does, under the logo of the
 * model it ran on once it no longer works. It opens the
 * sub-agent's conversation in a side panel (`CodeSubagentPanel`).
 */
export function CodeSubagent({ item, view }: { item: ToolCallItem; view: CodeSubagentView }) {
  const t = useTranslations("CodeAgent");
  const { cli, openSubagent } = useCodeThread();
  const status = shownSubagentStatus(view, item.status === "running");
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => openSubagent(item.id)}
      {...GROUP_SURFACE}
      className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-control px-4 py-3 text-left text-sm outline-hidden transition-colors hover:bg-control-hover focus-visible:bg-control-hover"
    >
      {status === "running" ? <AgentOrb state="background" />
        // OpenCode names a model `provider/model`; the other CLIs run their own maker's.
        : <CodeModelLogo cli={cli} provider={cli === "opencode" ? view.model?.split("/")[0] : null} size={16} />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("font-medium", status === "running" && "text-shimmer", status === "error" && "text-destructive")}>
          {t(SUBAGENT_STATUS_KEYS[status])}
        </span>
        {view.description ? <span className="truncate text-muted-foreground">{view.description}</span> : null}
      </span>
      <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}
