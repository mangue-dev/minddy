"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { ThinkingStep } from "@/components/agent/reasoning-block";
import { Conversation, ConversationContent } from "@/components/ai-elements/conversation";
import { ChatMessage } from "@/components/assistant/chat-message";
import { WorkAccordion } from "@/components/assistant/work-accordion";
import { WorkEvents } from "@/components/assistant/work-events";
import { ProjectOrb } from "@/components/project-orb";
import { SearchSelect } from "@/components/search-select";
import { Button } from "@/components/ui/button";
import type { AssistantMessage } from "@/lib/assistant-types";
import { MAX_ATTACHMENT_UPLOAD_MB } from "@/lib/attachment-upload-limits";
import { CODE_ATTACHMENTS_MAX } from "@/lib/code-agent/images";
import type { CodePendingMessage } from "@/lib/code-agent/pending-message";
import { isProjectSwitchShortcut } from "@/lib/keyboard/project-switch-shortcut";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { isVisibleOverlay } from "@/lib/visible-overlays";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CODE_COMPOSER_PILL_CLASS } from "./code-model-picker";

/** The column a code conversation's thread and composer share. */
export const CODE_COLUMN = "mx-auto w-full max-w-[calc(var(--content-width)+2rem)] px-4";

/**
 * What a code composer's file picker offers: any file, since the agent reads
 * it from its path, with the limits stated under "Add files".
 */
export function useCodeAttachProps(): { attachAccept: null; attachHint: string } {
  const t = useTranslations("CodeAgent");
  return {
    attachAccept: null,
    attachHint: t("attachLimits", { max: CODE_ATTACHMENTS_MAX, size: MAX_ATTACHMENT_UPLOAD_MB }),
  };
}

/** A message sent and not yet echoed by the CLI, as the chat shows it. */
export function pendingUserMessage(pending: CodePendingMessage, conversationId: string): AssistantMessage {
  return {
    id: `pending-${pending.at}`,
    conversation_id: conversationId,
    role: "user",
    content: pending.text,
    tool_calls: null,
    tool_call_id: null,
    tool_name: null,
    metadata: pending.attachments?.length ? { attachments: pending.attachments } : {},
    created_at: pending.at,
  };
}

/**
 * The thread of a conversation that is still starting: the message just
 * sent, and the agent thinking under it, as the chat shows them once the CLI
 * answers.
 */
export function CodePendingThread({ pending }: { pending: CodePendingMessage }) {
  const message = useMemo(() => pendingUserMessage(pending, "pending"), [pending]);
  return (
    <Conversation className="min-h-0 flex-1" anchor={`pending:${pending.at}`} aria-busy>
      <ConversationContent className={cn(CODE_COLUMN, "gap-6 py-4")}>
        <ChatMessage message={message} />
        <div className="flex flex-col gap-3">
          <WorkAccordion startedAt={pending.at} endedAt={null} active>
            <WorkEvents events={[{ key: "thinking", kind: "action", active: true, content: <ThinkingStep /> }]} />
          </WorkAccordion>
        </div>
      </ConversationContent>
    </Conversation>
  );
}

/** The row under a code composer: the project on the left, the agent on the right. */
export function CodeComposerBar({ project, agent }: { project: ReactNode; agent: ReactNode }) {
  return (
    // Inset from the pill-shaped composer's ends, so the pills sit under it.
    // `data-code-composer-bar`: it fades in under the composer when the assistant switches to Code (globals.css).
    <div data-code-composer-bar="" className="flex min-w-0 items-center justify-between gap-2 px-2">
      <div className="flex min-w-0 shrink items-center">{project}</div>
      <div className="flex min-w-0 shrink items-center justify-end">{agent}</div>
    </div>
  );
}

/**
 * The project a code conversation works in. A choice is offered only before
 * the conversation starts and among several projects; after that it says
 * where the agent works.
 */
export function CodeProjectChip({ project, projects, onChange }: {
  project: Project | null | undefined;
  /** The projects a new conversation can start in; omitted once it started. */
  projects?: readonly Project[];
  onChange?: (projectId: string) => void;
}) {
  if (!project) return null;
  const orb = (shown: Project) =>
    <ProjectOrb seed={projectOrbSeed(shown)} iconUrl={shown.icon_url} className="size-4 shrink-0" />;

  if (!onChange || !projects || projects.length < 2) {
    return (
      <span className={cn(CODE_COMPOSER_PILL_CLASS, "inline-flex items-center hover:bg-transparent")}>
        {orb(project)}
        <span className="min-w-0 truncate">{project.name}</span>
      </span>
    );
  }
  return <ProjectPicker project={project} projects={projects} onChange={onChange} orb={orb} />;
}

/**
 * The project of a new conversation, which ⌘⇧P opens while it shows, as in
 * the creation dialogs (`lib/keyboard/project-switch-shortcut.ts`). Another
 * dialog above the assistant keeps the shortcut.
 */
function ProjectPicker({ project, projects, onChange, orb }: {
  project: Project;
  projects: readonly Project[];
  onChange: (projectId: string) => void;
  orb: (shown: Project) => ReactNode;
}) {
  const t = useTranslations("CodeAgent");
  const tCreation = useTranslations("Creation");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const button = trigger.current;
      if (event.defaultPrevented || !isProjectSwitchShortcut(event) || !button || !isVisibleOverlay(button)) return;
      const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"]');
      if ([...dialogs].some((dialog) => !dialog.contains(button) && isVisibleOverlay(dialog))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen((wasOpen) => !wasOpen);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <SearchSelect
      open={open}
      onOpenChange={setOpen}
      value={project.id}
      onChange={(next) => {
        if (next) onChange(next);
      }}
      options={projects.map((option) => ({
        value: option.id, label: option.name, keywords: [option.key], icon: orb(option),
      }))}
      searchPlaceholder={tCreation("searchProject")}
      emptyText={tCreation("noProject")}
      align="start"
      trigger={
        <Button
          ref={trigger}
          type="button"
          variant="ghost"
          aria-label={t("projectPickerAria", { project: project.name })}
          className={CODE_COMPOSER_PILL_CLASS}
        >
          {orb(project)}
          <span className="min-w-0 truncate">{project.name}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      }
    />
  );
}
