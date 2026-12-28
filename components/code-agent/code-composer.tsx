"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ThinkingStep } from "@/components/agent/reasoning-block";
import { Conversation, ConversationContent } from "@/components/ai-elements/conversation";
import { ChatMessage } from "@/components/assistant/chat-message";
import { WorkAccordion } from "@/components/assistant/work-accordion";
import { WorkEvents } from "@/components/assistant/work-events";
import { ProjectOrb } from "@/components/project-orb";
import type { AssistantMessage } from "@/lib/assistant-types";
import { MAX_ATTACHMENT_UPLOAD_MB } from "@/lib/attachment-upload-limits";
import { CODE_ATTACHMENTS_MAX } from "@/lib/code-agent/images";
import type { CodePendingMessage } from "@/lib/code-agent/pending-message";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CodeCloningStep } from "./code-cloning-step";
import { CODE_COLUMN, CODE_THREAD_SPACING } from "./code-column";
import { CODE_COMPOSER_PILL_CLASS } from "./code-model-picker";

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
    ...(pending.context ? { context: pending.context } : {}),
    created_at: pending.at,
  };
}

/**
 * The thread of a conversation that is still starting: the message just
 * sent, and the agent thinking under it, as the chat shows them once the CLI
 * answers, or the repository being cloned before that (MIN-1344).
 */
export function CodePendingThread({ pending }: { pending: CodePendingMessage }) {
  const message = useMemo(() => pendingUserMessage(pending, "pending"), [pending]);
  return (
    <Conversation data-above-dock className="min-h-0 flex-1" conversationId={null} sentCount={1} aria-busy>
      <ConversationContent className={cn(CODE_COLUMN, CODE_THREAD_SPACING)}>
        <ChatMessage message={message} />
        <div className="flex flex-col gap-3">
          <WorkAccordion startedAt={pending.at} endedAt={null} active>
            <WorkEvents active events={[{
              key: "thinking", kind: "action", active: true, content: pending.cloning ? <CodeCloningStep /> : <ThinkingStep />,
            }]} />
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
 * The project a conversation works in, by name: what someone who does not own
 * the conversation's computer sees under its composer.
 */
export function CodeProjectChip({ project }: { project: Project | null | undefined }) {
  if (!project) return null;
  return (
    <span className={cn(CODE_COMPOSER_PILL_CLASS, "inline-flex items-center hover:bg-transparent")}>
      <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{project.name}</span>
    </span>
  );
}
