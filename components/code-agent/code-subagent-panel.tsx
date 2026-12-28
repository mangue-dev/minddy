"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { ThinkingStep } from "@/components/agent/reasoning-block";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { ChatInput } from "@/components/assistant/chat-input";
import { ChatMessage } from "@/components/assistant/chat-message";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { MetaList } from "@/components/ui/meta-list";
import { SidePanel, SidePanelContent, SidePanelDescription, SidePanelHeader, SidePanelTitle } from "@/components/ui/side-panel";
import { TruncatedText } from "@/components/ui/truncated-text";
import { buildAssistantBlocks } from "@/lib/assistant-turns";
import type { AssistantMessage } from "@/lib/assistant-types";
import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import { codeModelLabel } from "@/lib/code-agent/model-options";
import type { CodeSubagentView } from "@/lib/code-agent/to-assistant-messages";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";
import { CODE_COLUMN, CODE_THREAD_SPACING } from "./code-column";
import { CodeComposerBar } from "./code-composer";
import { askUserRepliesOf, CodeErrorMessage, isCodeError } from "./code-messages";
import { SUBAGENT_STATUS_KEYS, shownSubagentStatus } from "./code-subagent";
import { useCodeThread } from "./code-thread-context";
import { CodeTurn } from "./code-turn";

/** The calls whose sub-agents are open, the one on screen last: a sub-agent can launch its own. */
export function useSubagentPanel() {
  const [path, setPath] = useState<readonly string[]>([]);
  const open = useCallback((callId: string) =>
    setPath((held) => (held.at(-1) === callId ? held : [...held, callId])), []);
  const back = useCallback(() => setPath((held) => held.slice(0, -1)), []);
  const close = useCallback(() => setPath([]), []);
  return { path, open, back, close };
}

/**
 * A sub-agent's conversation next to the one that launched it (MIN-1324):
 * what it was asked, its work and its answer, drawn like any code
 * conversation. No CLI lets the person write to a sub-agent, so the composer
 * is there but unavailable, over the model and thinking level it runs with.
 */
export function CodeSubagentPanel({ panel, capabilities, waitsForPerson }: {
  panel: ReturnType<typeof useSubagentPanel>;
  capabilities: CodeAgentCapabilities | null;
  waitsForPerson: boolean;
}) {
  const { results, subagents } = useCodeThread();
  const callId = panel.path.at(-1);
  const view = callId === undefined ? undefined : subagents.get(callId);
  const running = callId !== undefined && (results.get(callId)?.status ?? "running") === "running";
  return (
    <SidePanel open={view !== undefined} onOpenChange={(open) => { if (!open) panel.close(); }}>
      <SidePanelContent className="w-[min(640px,calc(100vw-2rem))]">
        {view ? (
          <SubagentConversation key={view.id} view={view} running={running} capabilities={capabilities}
            waitsForPerson={waitsForPerson} onBack={panel.path.length > 1 ? panel.back : undefined} />
        ) : null}
      </SidePanelContent>
    </SidePanel>
  );
}

/** What a sub-agent returned, when its last message does not say it already. */
function outcomeOf(view: CodeSubagentView): string | null {
  const summary = view.summary?.trim();
  if (!summary) return null;
  const last = view.messages.findLast((message) => message.role === "assistant");
  const text = last?.content?.trim();
  if (!text) return summary;
  return view.status === "error" && text !== summary ? summary : null;
}

function SubagentConversation({ view, running, capabilities, waitsForPerson, onBack }: {
  view: CodeSubagentView;
  running: boolean;
  capabilities: CodeAgentCapabilities | null;
  waitsForPerson: boolean;
  onBack?: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const tc = useTranslations("Common");
  const { results } = useCodeThread();
  const blocks = useMemo(() => buildAssistantBlocks(view.messages, { active: running, keepLastTurn: true }),
    [view.messages, running]);
  const replies = useMemo(() => askUserRepliesOf(view.messages), [view.messages]);
  const outcome = running ? null : outcomeOf(view);
  const started = blocks.some((block) => block.kind === "turn");

  const renderMessage = (message: AssistantMessage) => {
    if (replies.hiddenBubbleIds.has(message.id)) return null;
    if (isCodeError(message) && message.content) return <CodeErrorMessage key={message.id} text={message.content} />;
    return (
      <ChatMessage key={message.id} message={message} toolCallResults={message.tool_calls?.length ? results : undefined}
        askUserAnswer={replies.byMessageId.get(message.id)} showCopyButton={false} />
    );
  };

  return (
    <>
      <SidePanelHeader className="items-center py-4">
        <div className="flex min-w-0 items-center gap-2">
          {onBack ? (
            <Button type="button" variant="ghost" size="icon-sm" className="-ml-2 shrink-0" aria-label={tc("back")} onClick={onBack}>
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
            </Button>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1">
            <SidePanelTitle className="min-w-0">
              <TruncatedText text={view.description || t("subagentTitle")} className="block truncate" />
            </SidePanelTitle>
            <SidePanelDescription>{t(SUBAGENT_STATUS_KEYS[shownSubagentStatus(view, running)])}</SidePanelDescription>
          </div>
        </div>
      </SidePanelHeader>
      <Conversation className="min-h-0 flex-1" conversationId={view.id}
        sentCount={view.messages.filter((message) => message.role === "user").length - replies.hiddenBubbleIds.size}
        aria-busy={running} aria-live="off">
        <ConversationContent className={cn(CODE_COLUMN, CODE_THREAD_SPACING)}>
          {blocks.map((block) => block.kind === "turn" ? (
            <CodeTurn key={block.key} block={block} renderMessage={renderMessage}
              hiddenMessageIds={replies.hiddenBubbleIds} waitsForPerson={waitsForPerson} />
          ) : renderMessage(block.message))}
          {running && !started ? <ThinkingStep /> : null}
          {outcome ? view.status === "error" ? <CodeErrorMessage text={outcome} />
            : <Markdown className="content-selectable text-sm leading-relaxed">{outcome}</Markdown> : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className={cn(CODE_COLUMN, "flex shrink-0 flex-col gap-2 pb-4 max-[479px]:pb-[max(1rem,var(--mobile-sheet-safe-bottom,env(safe-area-inset-bottom)))]")}>
        <ChatInput className="px-0 py-0 pb-0" placeholder={t("subagentReadOnly")} disabled autoFocus={false} onSend={() => false} />
        <CodeComposerBar
          project={view.agentType ? <span className="truncate text-xs text-muted-foreground">{view.agentType}</span> : null}
          agent={(
            <MetaList className="text-xs text-muted-foreground" items={[
              view.model ? <span key="model" className="font-medium text-foreground/80">{codeModelLabel(capabilities, view.model)}</span> : null,
              view.effort ? codeEffortLabel(view.effort, tAgent) : null,
            ]} />
          )}
        />
      </div>
    </>
  );
}
