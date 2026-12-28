"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { itemsPerWindow, KeepPlaceContext, MountedItems, useMountedRange } from "@/components/ai-elements/conversation-history";
import { cn } from "@/lib/utils";
import { useSteadyValue } from "@/lib/use-steady-actions";
import { groupWorkEvents, workEventsRevealKey, type WorkEvent } from "@/lib/work-event-groups";
import { AgentOrb } from "@/components/agent-orb";
import { AppIcon } from "@/components/icon";
import {
  runningToolCall,
  TOOL_ICON_CLASS,
  TOOL_LINE_CLASS,
  ToolCallFigure,
  toolCallIcon,
  toolGroupLabel,
} from "@/components/assistant/tool-call-display";
import { GroupedActionsProvider } from "./grouped-actions-context";
import { useToolCallPresenter } from "./tool-call-presenter";

function ActionGroup({
  group,
  children,
}: {
  group: ReturnType<typeof groupWorkEvents<ReactNode>>[number];
  children: ReactNode;
}) {
  const t = useTranslations("ToolCall");
  const presenter = useToolCallPresenter();
  const revealKey = workEventsRevealKey(group.events);
  const toolCalls = group.events.flatMap((event) => event.toolCalls ?? []);
  const runningTool = runningToolCall(toolCalls);
  // A thinking event IS an action while it runs: it takes the group heading,
  // orb and shimmer included, like a running tool call would. Once it ends, it
  // leaves: the summary counts only what the tools did.
  const active = Boolean(runningTool) || group.active;
  const label = !runningTool && group.active
    ? t("thinking")
    : toolCalls.length > 0
      ? toolGroupLabel(toolCalls, t, presenter)
      : t("toolCallSummary", { count: group.count });
  const figureTool = runningTool ?? toolCalls.at(-1);
  // Quick actions follow each other in the heading at a pace that can be read.
  const heading = useSteadyValue(
    {
      label,
      figure: !runningTool && group.active ? <AgentOrb state="reasoning" />
        : figureTool ? <ToolCallFigure item={figureTool} />
        : <AppIcon icon={toolCallIcon("")} className={TOOL_ICON_CLASS} />,
    },
    runningTool?.id ?? (group.active ? "thinking" : "done"),
    active,
  );
  // The step stays folded on its one line, live or done (MIN-918): the label
  // already names the running action, and the detail is one click away. Only
  // a newly received credential opens it, while the user may close an
  // already acknowledged one.
  const [open, setOpen] = useState(Boolean(revealKey));
  useEffect(() => {
    if (revealKey) setOpen(true);
  }, [revealKey]);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="flex min-w-0 items-center gap-2">
        <CollapsibleTrigger
          className={cn(
            TOOL_LINE_CLASS,
            "group w-fit min-w-0 max-w-full text-left text-muted-foreground outline-hidden transition-colors hover:text-foreground",
          )}
        >
          {heading.value.figure}
          <span key={heading.key} className="min-w-0 truncate animate-in fade-in-0 duration-200 motion-reduce:animate-none">
            <span className={cn(active && "text-shimmer")}>{heading.value.label}</span>
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
        </CollapsibleTrigger>
        {/* What the calls of the step produced together, such as the images they read. */}
        {toolCalls.length > 0 ? presenter?.groupTrailing?.(toolCalls) : null}
      </div>
      <CollapsibleContent>
        <GroupedActionsProvider value={true}>
          <div className="ml-2 flex flex-col gap-1 border-l border-border py-1 pl-4">{children}</div>
        </GroupedActionsProvider>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The height (px) of the shortest line with the gap under it, a little rounded
 *  up: the composer takes some of the window. */
const WORK_LINE_PITCH = 40;
/** The lines each later step mounts, few enough to fit between two frames. */
const NEXT_WORK_LINES = 4;
/** The accordion measures its height as it opens (220 ms, `CollapsibleContent`):
 *  a line that came during that animation would make its end jump. */
const UNFOLD_MS = 250;
const WHOLE = { start: 0, end: Infinity };

/** Action groups live inside the turn accordion, separated only by narration.
 *  A single action stays a plain line, thinking included: the reasoning row
 *  shimmers and counts by itself, so a step around it would only add a fold.
 *
 *  A long turn mounts in steps: a finished one from its first lines, which it
 *  unfolds on, a running one from its last, which the thread opens on. */
export function WorkEvents({ events, active }: { events: WorkEvent<ReactNode>[]; /** The turn runs. */ active: boolean }) {
  const inConversation = useContext(KeepPlaceContext) !== null;
  // A one-time credential shows at once, wherever it is in the turn.
  const reveals = workEventsRevealKey(events) !== undefined;
  const lines = useMemo(() => groupWorkEvents(events).map((group) => {
    const content = group.events.map((event) => (
      <Fragment key={event.key}>{event.content}</Fragment>
    ));
    return group.count > 1 ? (
      <ActionGroup key={group.key} group={group}>{content}</ActionGroup>
    ) : (
      <Fragment key={group.key}>{content}</Fragment>
    );
  }), [events]);
  const [range, setRange] = useMountedRange(lines.length, () => {
    if (reveals) return WHOLE;
    if (!active) return { start: 0, end: itemsPerWindow(WORK_LINE_PITCH) };
    return inConversation ? { start: Math.max(0, lines.length - itemsPerWindow(WORK_LINE_PITCH)), end: Infinity } : WHOLE;
  }, { step: NEXT_WORK_LINES, delay: active ? undefined : UNFOLD_MS });
  // The turn resumed while it unfolded: its latest lines are the ones being read.
  const partial = range.end !== Infinity || (reveals && range.start > 0);
  if ((active || reveals) && partial) setRange(WHOLE);
  return <MountedItems items={lines} range={range} />;
}
