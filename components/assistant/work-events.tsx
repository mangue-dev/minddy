"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Fragment, startTransition, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
/** The lines a finished turn unfolds with: enough to fill the window, so that
 *  what comes later never pushes something in view. */
const firstWorkLines = () => Math.ceil(window.innerHeight / WORK_LINE_PITCH);
/** The lines each later step adds, few enough to fit between two frames. */
const NEXT_WORK_LINES = 4;
/** The accordion measures its height as it opens (220 ms, `CollapsibleContent`):
 *  a line that came during that animation would make its end jump. */
const UNFOLD_MS = 250;
const FRAME_MS = 16;

/**
 * How many of a turn's lines are mounted. Each narration is a Markdown document,
 * so a long turn mounted at once froze the page for as long as it was long
 * (MIN-1376). The lines out of view follow in small steps instead.
 */
function useMountedLines(total: number, gradual: boolean): number {
  const [first] = useState(() => (gradual ? firstWorkLines() : Infinity));
  const [mounted, setMounted] = useState(first);
  // For good: a turn that ends keeps the lines it showed while it folds.
  if (!gradual && mounted !== Infinity) setMounted(Infinity);
  useEffect(() => {
    if (mounted >= total) return;
    const timer = setTimeout(
      () => startTransition(() => setMounted((count) => count + NEXT_WORK_LINES)),
      mounted === first ? UNFOLD_MS : FRAME_MS,
    );
    return () => clearTimeout(timer);
  }, [mounted, first, total]);
  return mounted;
}

/** Action groups live inside the turn accordion, separated only by narration.
 *  A single action stays a plain line, thinking included: the reasoning row
 *  shimmers and counts by itself, so a step around it would only add a fold. */
export function WorkEvents({ events, active }: {
  events: WorkEvent<ReactNode>[];
  /** The turn runs: its latest lines are the ones being read, so all of them show. */
  active: boolean;
}) {
  const groups = groupWorkEvents(events);
  // A one-time credential shows at once, wherever it is in the turn.
  const mounted = useMountedLines(groups.length, !active && !workEventsRevealKey(events));
  return groups.slice(0, mounted).map((group) => {
    const content = group.events.map((event) => (
      <Fragment key={event.key}>{event.content}</Fragment>
    ));
    return group.count > 1 ? (
      <ActionGroup key={group.key} group={group}>{content}</ActionGroup>
    ) : (
      <Fragment key={group.key}>{content}</Fragment>
    );
  });
}
