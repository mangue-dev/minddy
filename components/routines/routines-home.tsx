"use client";

import { PageHeading } from "@/components/page-heading";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight02Icon, FileEditIcon } from "@hugeicons/core-free-icons";
import { AppContentHeader } from "@/components/app-content-header";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { CategoryPills } from "@/components/ui/category-pills";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PULL_REQUEST_ICON } from "@/components/feature-icons";
import { WorkflowGlyph } from "@/components/workflows/workflow-icon";
import { WorkflowFacts, WorkflowSteps } from "@/components/workflows/workflow-steps";
import { WorkflowWindow } from "@/components/workflows/workflow-window";
import { AssistantShell, type AssistantShellHandle } from "@/components/assistant/assistant-shell";
import { AssistantChatProvider, useAssistantChatContext } from "@/lib/assistant-chat-context";
import { AssistantComposerProvider } from "@/lib/assistant-composer-context";
import { useAssistantPanel } from "@/lib/assistant-panel-context";
import type { AssistantPageContext } from "@/lib/assistant-types";
import { useAiSurfaceAvailability } from "@/lib/use-ai-surface-availability";
import { cn } from "@/lib/utils";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { MONTHLY_CADENCE } from "@/lib/routine-schedule";
import { useBuiltinWorkflows, useProjectWorkflows, type ShownWorkflow } from "@/lib/workflows/use-workflows";
import type { RoutineStart } from "@/components/routines/create-routine-wizard";
import {
  FEATURED_WORKFLOW,
  ROUTINE_EXAMPLE_CATEGORIES,
  TRIGGER_ICONS,
  routineExamplesIn,
  type RoutineExample,
  type RoutineExampleCategory,
} from "@/components/routines/routine-examples";

/** No suggestion rows above the composer: the examples sit under it. */
const NO_STARTERS: ReadonlyArray<{ label: string; prompt: string }> = [];

/**
 * The routines home (MIN-983): where a routine starts. The user describes
 * it to Numo in the full Numo composer, starts from one of the examples, or
 * sets it up by hand with "Start from scratch" (the wizard).
 *
 * The page holds a Numo conversation of its own
 * (`AssistantChatProvider standalone`, its own draft): once the user writes,
 * the conversation takes the whole pane in expanded mode. Its messages carry
 * the `newRoutine` context, so Numo sets up a routine with `create_routine`
 * instead of doing the work once. An example fills the composer rather than
 * sending it: the user adjusts the hour or the wording first. Without an AI
 * provider there is no composer, and an example opens the wizard with its
 * instruction instead.
 *
 * Examples for a code agent and workflows (MIN-1377) always open the wizard:
 * the person sets up such a routine, never Numo (MIN-1362).
 */
export function RoutinesHome(props: {
  /** The project the routine goes in, when it is already known. */
  projectId: string | null;
  /** Bumped by the "+" buttons: back to a blank home, caret in the composer. */
  focusRequest?: number;
  /** Opens the manual wizard, filled in from an example when given. */
  onStartFresh: (start?: RoutineStart) => void;
}) {
  return (
    <AssistantChatProvider standalone>
      <AssistantComposerProvider>
        <RoutinesConversation {...props} />
      </AssistantComposerProvider>
    </AssistantChatProvider>
  );
}

function RoutinesConversation({
  projectId,
  focusRequest = 0,
  onStartFresh,
}: {
  projectId: string | null;
  focusRequest?: number;
  onStartFresh: (start?: RoutineStart) => void;
}) {
  const t = useTranslations("Routines");
  const tAssistant = useTranslations("Assistant");
  const shellRef = useRef<AssistantShellHandle>(null);
  const ai = useAiSurfaceAvailability("assistant");
  const composerAvailable = ai.loading || ai.available;
  // The open panel owns the keyboard while it covers the page.
  const { isOpen: panelOpen } = useAssistantPanel();
  const { state: chat, isBusy } = useAssistantChatContext();
  const blankConversation = !chat.conversationId && chat.messages.length === 0 && !isBusy;
  const pageContext = useMemo<AssistantPageContext>(
    () => ({ newRoutine: true, ...(projectId ? { projectId } : {}) }),
    [projectId],
  );

  // A "+" brings back a blank home, ready to write.
  useEffect(() => {
    if (focusRequest === 0) return;
    if (!blankConversation) shellRef.current?.newConversation();
    shellRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  const pickExample = (example: RoutineExample) => {
    const prompt = t(`example_${example.id}_prompt` as "example_triage_prompt");
    if (example.codeCadence) {
      onStartFresh({ prompt, mode: "code", schedule: example.codeCadence });
      return;
    }
    if (!composerAvailable) {
      onStartFresh({ prompt });
      return;
    }
    shellRef.current?.fill(prompt);
  };

  // The sidebar already holds the page's h1 ("Routines").
  const heading = <PageHeading as="h2" title={t("title")} description={t("homeSubtitle")} />;
  const examples = (
    <RoutineExamples
      projectId={projectId}
      onPick={pickExample}
      onPickWorkflow={(workflow) => onStartFresh({ workflow, schedule: MONTHLY_CADENCE })}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="routines-home">
      <AppContentHeader contentClassName="justify-end gap-2">
        {blankConversation ? null : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={tAssistant("newConversation")}
                onClick={() => shellRef.current?.newConversation()}
              >
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} align="end">
              {tAssistant("newConversation")}
            </TooltipContent>
          </Tooltip>
        )}
        <Button variant="outline" size="sm" onClick={() => onStartFresh()}>
          {t("startFresh")}
        </Button>
      </AppContentHeader>
      <div className="min-h-0 flex-1">
        <AssistantShell
          ref={shellRef}
          projectId={projectId}
          pageContext={pageContext}
          compact
          hideHeader
          startFresh
          displayMode="expanded"
          visible={!panelOpen}
          intro={heading}
          afterComposer={examples}
          composerPlaceholder={t("homePlaceholder")}
          // The page is browsed first (the examples): no caret on arrival.
          // A "+" still puts it there (`focusRequest`).
          autoFocusComposer={false}
          starterItems={NO_STARTERS}
          unavailableFallback={
            <div className="scrollbar-pane-inset h-full overflow-y-auto [scrollbar-gutter:stable]">
              <div className="mx-auto box-content flex max-w-content min-w-0 flex-col gap-8 px-4 py-6 app-desktop:px-6">
                {heading}
                {examples}
              </div>
            </div>
          }
        />
      </div>
    </div>
  );
}

function RoutineExamples({ projectId, onPick, onPickWorkflow }: {
  projectId: string | null;
  onPick: (example: RoutineExample) => void;
  onPickWorkflow: (workflow: ShownWorkflow) => void;
}) {
  const t = useTranslations("Routines");
  const [category, setCategory] = useState<RoutineExampleCategory>("featured");
  const [opened, setOpened] = useState<ShownWorkflow | null>(null);
  const builtin = useBuiltinWorkflows();
  // The project's own come first, as in the workflow collection.
  const { workflows: own } = useProjectWorkflows(category === "workflows" ? projectId : null);
  const workflows = category === "workflows" ? [...own, ...builtin].filter((workflow) => workflow.repeatable)
    : category === "featured" ? builtin.filter((workflow) => workflow.id === FEATURED_WORKFLOW)
    : [];
  // The edge that still hides tabs fades out.
  const tabsFade = useScrollFade<HTMLDivElement>("x");
  return (
    <div className="flex flex-col gap-4">
      {/* The categories scroll sideways on a narrow screen, faded on the side
          that still hides some. */}
      <div ref={tabsFade.ref} {...tabsFade.scrollProps} className="overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <CategoryPills
          label={t("homeExamples")}
          value={category}
          onChange={setCategory}
          options={ROUTINE_EXAMPLE_CATEGORIES.map((id) => ({ value: id, label: t(`homeCategory_${id}` as "homeCategory_featured") }))}
          className="w-max"
        />
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {routineExamplesIn(category).map((example) => (
          <li key={example.id} className="flex">
            <ExampleCard example={example} onPick={() => onPick(example)} />
          </li>
        ))}
        {workflows.map((workflow) => (
          <li key={workflow.id} className="flex min-w-0">
            <WorkflowCard workflow={workflow} onOpen={() => setOpened(workflow)} />
          </li>
        ))}
      </ul>
      {opened ? (
        <WorkflowPreview
          workflow={opened}
          onClose={() => setOpened(null)}
          onPick={() => {
            setOpened(null);
            onPickWorkflow(opened);
          }}
        />
      ) : null}
    </div>
  );
}

function ExampleCard({ example, onPick }: { example: RoutineExample; onPick: () => void }) {
  const t = useTranslations("Routines");
  const key = (part: string) => `example_${example.id}_${part}` as "example_triage_title";
  return (
    <SuggestionCard
      data-routine-example={example.id}
      onClick={onPick}
      glyph={<HugeiconsIcon icon={example.icon} className={cn("size-5 shrink-0", example.tone)} />}
      title={t(key("title"))}
      description={t(key("desc"))}
      when={{ icon: TRIGGER_ICONS[example.trigger], label: t(key("when")) }}
      action={{ icon: example.actionIcon, label: t(key("action")) }}
    />
  );
}

/** A workflow worth repeating: the routine starts out monthly, like the one its result card offers. */
function WorkflowCard({ workflow, onOpen }: { workflow: ShownWorkflow; onOpen: () => void }) {
  const t = useTranslations("Routines");
  return (
    <SuggestionCard
      data-routine-workflow={workflow.id}
      onClick={onOpen}
      glyph={<WorkflowGlyph icon={workflow.icon} />}
      title={workflow.title}
      description={workflow.summary}
      when={{ icon: TRIGGER_ICONS.schedule, label: t("frequency_monthly") }}
      action={workflow.result
        ? { icon: workflow.changesCode ? PULL_REQUEST_ICON : FileEditIcon, label: workflow.result } : null}
    />
  );
}

/** The steps an agent will follow with nobody watching, read before the routine is set up. */
function WorkflowPreview({ workflow, onClose, onPick }: {
  workflow: ShownWorkflow;
  onClose: () => void;
  onPick: () => void;
}) {
  const t = useTranslations("Workflows");
  return (
    <WorkflowWindow
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      workflow={workflow}
      footer={<Button className="ml-auto" onClick={onPick}>{t("makeRoutine")}</Button>}
    >
      <WorkflowSteps steps={workflow.steps} />
      <div className="border-t border-border pt-6">
        <WorkflowFacts facts={[
          { label: t("youGet"), value: workflow.result },
          { label: t("changesCode"), value: workflow.changesCode ? t("changesCodeYes") : t("changesCodeNo") },
        ]} />
      </div>
    </WorkflowWindow>
  );
}

type CardFact = { icon: RoutineExample["icon"]; label: string };

/** What a routine does, then when it starts and what comes out of it. */
function SuggestionCard({ glyph, title, description, when, action, ...button }: {
  glyph: ReactNode;
  title: string;
  description: string;
  when: CardFact;
  action: CardFact | null;
  onClick: () => void;
  "data-routine-example"?: string;
  "data-routine-workflow"?: string;
}) {
  return (
    <button
      type="button"
      {...button}
      // The hover gray fades in instead of landing at once.
      data-hover-fade=""
      // The composer's gray, with no edge of its own.
      {...GROUP_SURFACE}
      className="flex w-full min-w-0 flex-col gap-3 rounded-xl bg-control p-4 text-left outline-none transition-colors hover:bg-control-hover focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {glyph}
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-sm font-medium [overflow-wrap:anywhere]">{title}</span>
        <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{description}</span>
      </span>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <HugeiconsIcon icon={when.icon} className="size-3.5 shrink-0" />
          {when.label}
        </span>
        {action ? (
          <>
            <HugeiconsIcon icon={ArrowRight02Icon} aria-hidden className="size-3 shrink-0" />
            <span className="flex min-w-0 items-center gap-1.5">
              <HugeiconsIcon icon={action.icon} className="size-3.5 shrink-0" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{action.label}</span>
            </span>
          </>
        ) : null}
      </span>
    </button>
  );
}
