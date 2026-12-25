"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, BotIcon } from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { TOOL_ICON_CLASS, TOOL_LINE_CLASS } from "@/components/assistant/tool-call-display";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MetaList } from "@/components/ui/meta-list";
import { Markdown } from "@/components/markdown";
import type { CodeSubagentView } from "@/lib/code-agent/to-assistant-messages";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { cn } from "@/lib/utils";
import { CodeMessageList } from "./code-messages";
import { useCodeThread } from "./code-thread-context";

type AgentTranslate = ReturnType<typeof useTranslations<"Agent">>;

function durationLabel(ms: number, t: AgentTranslate): string {
  const total = Math.max(1, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? t("workedForMinutes", { minutes, seconds }) : t("workedForSeconds", { seconds });
}

/**
 * A sub-agent the CLI started (MIN-1132): one foldable line with its task,
 * its kind and how long it ran, holding the sub-agent's own work and the
 * summary it returned. While it works its line shows an orb and shimmers
 * under the turn's own timer; one left running when the CLI stopped reads as stopped.
 */
export function CodeSubagent({ item, view }: { item: ToolCallItem; view: CodeSubagentView }) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const { subagentTimes } = useCodeThread();
  const [open, setOpen] = useState(false);
  const running = item.status === "running";
  const status = running ? "running" : view.status === "running" ? "interrupted" : view.status;
  const times = subagentTimes.get(view.id);
  const start = times ? Date.parse(times.startedAt) : Number.NaN;
  const end = times?.endedAt ? Date.parse(times.endedAt) : Number.NaN;
  const duration = !running && Number.isFinite(start) && Number.isFinite(end) ? durationLabel(end - start, tAgent) : null;
  const summary = view.summary?.trim();
  const hasContent = view.messages.length > 0 || Boolean(summary);

  const line = (
    <>
      {running ? <AgentOrb state="background" /> : <HugeiconsIcon icon={BotIcon} className={TOOL_ICON_CLASS} />}
      <span className={cn("min-w-0 truncate", running && "text-shimmer")}>{view.description}</span>
      <MetaList
        className="shrink-0 text-muted-foreground"
        items={[
          view.agentType,
          status === "error" ? t("subagentFailed") : status === "interrupted" ? t("subagentStopped") : duration,
        ]}
      />
    </>
  );

  if (!hasContent) {
    return <div className={cn(TOOL_LINE_CLASS, status === "error" ? "text-destructive" : "text-muted-foreground")}>{line}</div>;
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={cn(
          TOOL_LINE_CLASS,
          "group w-fit max-w-full text-left outline-hidden transition-colors hover:text-foreground",
          status === "error" ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {line}
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-2 flex flex-col gap-2 border-l border-border py-1 pl-4">
          <CodeMessageList messages={view.messages} />
          {summary ? (
            <Markdown className="content-selectable text-sm leading-relaxed text-muted-foreground">{summary}</Markdown>
          ) : null}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
