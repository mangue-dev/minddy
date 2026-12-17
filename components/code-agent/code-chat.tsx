"use client";

import { useCallback, useMemo, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ThinkingStep, ReasoningBlock } from "@/components/agent/reasoning-block";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { AskUserCard } from "@/components/assistant/ask-user-card";
import { ChatInput, type ChatInputHandle } from "@/components/assistant/chat-input";
import { ChatMessage } from "@/components/assistant/chat-message";
import { ToolCallPresenterProvider } from "@/components/assistant/tool-call-presenter";
import { WorkAccordion } from "@/components/assistant/work-accordion";
import { WorkEvents } from "@/components/assistant/work-events";
import { TextLinesSkeleton } from "@/components/loading-skeletons";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { MetaList } from "@/components/ui/meta-list";
import { matchAskUserAnswers } from "@/lib/ask-user";
import { assistantMessageReasoning } from "@/lib/assistant-reasoning";
import { answersAskUser, buildAssistantBlocks, copyableMessageIds } from "@/lib/assistant-turns";
import type { AssistantMessage } from "@/lib/assistant-types";
import { useAuthOptional } from "@/lib/auth-context";
import { CODE_AGENT_CLI_LABELS, codeModelLabel } from "@/lib/code-agent/capabilities";
import type { CodeEvent } from "@/lib/code-agent/events";
import { codeOpenCallIds, codeTurnsByUserMessage } from "@/lib/code-agent/session-state";
import {
  codeEventsToAssistantMessages, codeTurnSummaries, CODE_APPROVAL_TOOL,
  type CodeFileChange, type CodeSubagentView, type CodeTurnSummary,
} from "@/lib/code-agent/to-assistant-messages";
import { buildToolCallResultsFromMessages, toolCallItemsOf, type ToolCallResult } from "@/lib/tool-call-view";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { useCodeSession } from "@/lib/use-code-session";
import type { WorkEvent } from "@/lib/work-event-groups";
import { cn } from "@/lib/utils";
import { CodeApprovalCard } from "./code-approval-card";
import { CodeFileChanges } from "./code-file-changes";
import { CodeErrorMessage, isCodeError } from "./code-messages";
import { CodeSessionMeta } from "./code-session-meta";
import { CodeStartProblem } from "./code-start-problem";
import { CodeThreadProvider, type CodeThread } from "./code-thread-context";
import { useCodeToolPresenter } from "./code-tool-presenter";
import { CodeWorktreeMenu } from "./code-worktree-menu";

/** Every message of a thread, a sub-agent's own included. */
function allMessages(messages: readonly AssistantMessage[]): AssistantMessage[] {
  const out: AssistantMessage[] = [];
  const visit = (list: readonly AssistantMessage[]) => {
    for (const message of list) {
      out.push(message);
      const subagents = message.metadata?.subagents as Record<string, CodeSubagentView> | undefined;
      if (subagents) for (const view of Object.values(subagents)) visit(view.messages);
    }
  };
  visit(messages);
  return out;
}

/**
 * The outcome of every call, sub-agents' calls included. A call with no
 * result that is not still working (the CLI stopped, the turn was cut)
 * reads as finished rather than running forever.
 */
function codeThreadOf(messages: readonly AssistantMessage[], events: readonly CodeEvent[],
  open: ReadonlySet<string>): CodeThread {
  const every = allMessages(messages);
  const results = buildToolCallResultsFromMessages(every) as Map<string, ToolCallResult>;
  const subagents = new Map<string, CodeSubagentView>();
  for (const message of every) {
    for (const call of message.tool_calls ?? []) {
      if (!results.has(call.id) && !open.has(call.id)) {
        results.set(call.id, { status: "complete", result: undefined, success: true });
      }
    }
    const linked = message.metadata?.subagents as Record<string, CodeSubagentView> | undefined;
    if (linked) for (const [callId, view] of Object.entries(linked)) subagents.set(callId, view);
  }
  const subagentTimes = new Map<string, { startedAt: string; endedAt: string | null }>();
  for (const event of events) {
    if (event.type === "subagent_started" && !subagentTimes.has(event.subagentId)) {
      subagentTimes.set(event.subagentId, { startedAt: event.at, endedAt: null });
    } else if (event.type === "subagent_finished") {
      const times = subagentTimes.get(event.subagentId);
      if (times) times.endedAt = event.at;
    }
  }
  return { results, subagents, subagentTimes };
}

/** The files the turns of one exchange changed, the latest change of a path winning. */
function changedFiles(turns: readonly CodeTurnSummary[]): CodeFileChange[] {
  const files = new Map<string, CodeFileChange>();
  for (const turn of turns) {
    for (const change of turn.fileChanges) {
      files.delete(change.path);
      files.set(change.path, change);
    }
  }
  return [...files.values()];
}

/**
 * A code agent conversation (MIN-1132): Numo's chat over the events of a CLI
 * session. Turns fold into "Worked for" with their reasoning, text and tool
 * lines; a command unfolds its output, a sub-agent its own work; each
 * exchange ends with the files it changed and, when it differs from the one
 * before, says which model and reasoning ran it. A question or a permission
 * takes the composer's place. Its owner writes and stops it from the
 * computer that runs it; everyone else reads along.
 */
export function CodeChat({ sessionId, headerStart, className }: {
  sessionId: string;
  /** What leads back to where the conversation was opened from. */
  headerStart?: ReactNode;
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const userId = useAuthOptional()?.user?.id ?? null;
  const controller = useCodeSession(sessionId);
  const { session, events, activity, busy, agentLive, readOnly, capabilities, startProblem } = controller;
  const chatInputRef = useRef<ChatInputHandle>(null);

  const messages = useMemo(
    () => codeEventsToAssistantMessages(events, { conversationId: sessionId }),
    [events, sessionId],
  );
  const summaries = useMemo(() => codeTurnSummaries(events), [events]);
  const thread = useMemo(() => {
    const open = agentLive ? codeOpenCallIds(events) : new Set<string>();
    if (agentLive) for (const approval of activity.openApprovals) open.add(`approval:${approval.requestId}`);
    return codeThreadOf(messages, events, open);
  }, [messages, events, agentLive, activity.openApprovals]);
  const presenter = useCodeToolPresenter(thread);

  const canAnswer = readOnly === null && agentLive;
  const openQuestion = canAnswer ? activity.openQuestion : null;
  const openApproval = canAnswer ? activity.openApprovals[0] ?? null : null;
  const openQuestionMessageId = useMemo(() => {
    if (!openQuestion) return null;
    const callId = `question:${openQuestion.requestId}`;
    return messages.find((message) => message.tool_calls?.some((call) => call.id === callId))?.id ?? null;
  }, [messages, openQuestion]);

  // An answer to a question rides in the question's line, not in a bubble.
  const askUserReplies = useMemo(() => {
    const byMessageId = new Map<string, string>();
    const hiddenBubbleIds = new Set<string>();
    let previous: AssistantMessage | null = null;
    for (const message of messages) {
      if (message.role === "tool" || message.role === "system") continue;
      if (message.role === "user" && previous && answersAskUser(previous)) {
        if (message.content) byMessageId.set(previous.id, message.content);
        hiddenBubbleIds.add(message.id);
      }
      previous = message;
    }
    return { byMessageId, hiddenBubbleIds };
  }, [messages]);

  const blocks = useMemo(() => buildAssistantBlocks(messages, { active: busy }), [messages, busy]);
  const copyIds = useMemo(() => copyableMessageIds(blocks), [blocks]);
  const latestCopyId = useMemo(() => [...copyIds].at(-1), [copyIds]);
  const openers = useMemo(
    () => blocks.flatMap((block) => (block.kind === "message" && block.message.role === "user" ? [block.message] : [])),
    [blocks],
  );
  const turnsByExchange = useMemo(
    () => codeTurnsByUserMessage(summaries, openers.map((message) => message.created_at)),
    [summaries, openers],
  );

  const respondQuestion = useCallback((text: string | null) => {
    if (!openQuestion) return;
    const answers = text === null ? [] : matchAskUserAnswers(openQuestion.questions, text)
      .map((entry) => ({ question: entry.question, answer: entry.answer ?? "" }));
    void controller.respond(openQuestion.requestId, { kind: "question", answers });
  }, [controller, openQuestion]);

  const send = useCallback((text: string) => {
    void controller.send(text).then((sent) => {
      if (!sent) chatInputRef.current?.fill(text);
    });
  }, [controller]);

  if (controller.error && !session) {
    return (
      <div className={cn("flex flex-col items-start gap-3 p-4", className)}>
        {headerStart}
        <CodeErrorMessage text={t("loadFailed")} />
      </div>
    );
  }
  if (!session) {
    return (
      <div className={cn("flex flex-col gap-3 p-4", className)}>
        {headerStart}
        <TextLinesSkeleton lines={5} />
      </div>
    );
  }

  const cliName = CODE_AGENT_CLI_LABELS[session.cli];
  const userMessageCount = openers.length;

  const renderMessage = (message: AssistantMessage) => {
    if (askUserReplies.hiddenBubbleIds.has(message.id)) return null;
    if (message.role === "assistant" && isCodeError(message) && message.content) {
      const code = message.metadata?.codeErrorCode;
      const text = code === "resume_failed" ? t("errorResumeFailed", { cli: cliName })
        : code === "mcp_unavailable" ? t("errorMcpUnavailable", { cli: cliName })
        : message.content;
      return <CodeErrorMessage key={message.id} text={text} />;
    }
    return (
      <ChatMessage
        key={message.id}
        message={message}
        toolCallResults={thread.results}
        askUserHidden={message.id === openQuestionMessageId}
        askUserAnswer={askUserReplies.byMessageId.get(message.id)}
        showCopyButton={copyIds.has(message.id)}
        pinCopyButton={message.id === latestCopyId}
      />
    );
  };

  /**
   * Which model and reasoning ran an exchange, when they differ from the one
   * before. A conversation that never changed them says nothing: the header
   * already does.
   */
  const settingsKey = (turn: CodeTurnSummary) => `${turn.model ?? ""}\u0000${turn.effort ?? ""}`;
  const settingsChanged = new Set(summaries.filter((turn) => turn.model || turn.effort).map(settingsKey)).size > 1;
  let shownSettings: string | null = null;
  const exchangeHeader = (index: number): ReactNode => {
    const first = turnsByExchange.get(index)?.[0];
    if (!settingsChanged || !first || (!first.model && !first.effort)) return null;
    const key = settingsKey(first);
    if (key === shownSettings) return null;
    shownSettings = key;
    return (
      <AppTooltip key={`settings-${index}`} label={t("turnSettingsHint")}>
        <span className="w-fit">
          <MetaList
            className="text-xs text-muted-foreground"
            items={[
              first.model ? codeModelLabel(capabilities, first.model) : null,
              first.effort ? codeEffortLabel(first.effort, tAgent) : null,
            ]}
          />
        </span>
      </AppTooltip>
    );
  };
  const exchangeFooter = (index: number): ReactNode => {
    const files = changedFiles(turnsByExchange.get(index) ?? []);
    return files.length > 0 ? <CodeFileChanges key={`files-${index}`} changes={files} /> : null;
  };

  const renderTurn = (block: Extract<(typeof blocks)[number], { kind: "turn" }>) => {
    const work: WorkEvent<ReactNode>[] = [];
    const addReasoning = (key: string, message: AssistantMessage | null) => {
      const reasoning = assistantMessageReasoning(message);
      if (reasoning) {
        work.push({
          key,
          kind: "action",
          content: <ReasoningBlock key={key} active={false} durationMs={reasoning.durationMs} text={reasoning.text} />,
        });
      }
    };
    for (const message of block.work) {
      if (askUserReplies.hiddenBubbleIds.has(message.id)) continue;
      addReasoning(`${message.id}-reasoning`, message);
      if (message.content?.trim()) {
        work.push({
          key: `${message.id}-text`,
          kind: "text",
          content: renderMessage({ ...message, tool_calls: [] }),
        });
      }
      const calls = (message.tool_calls ?? []).filter((call) =>
        !(call.function.name === "ask_user" && message.id === openQuestionMessageId));
      if (calls.length > 0) {
        const toolCalls = toolCallItemsOf(calls, thread.results);
        work.push({
          key: `${message.id}-actions`,
          kind: "action",
          count: calls.length,
          active: toolCalls.some((call) => call.status === "running" && call.name !== CODE_APPROVAL_TOOL),
          toolCalls,
          content: renderMessage({ ...message, content: null, tool_calls: calls }),
        });
      }
    }
    addReasoning(`${block.summary?.id ?? block.key}-reasoning`, block.summary);
    if (block.active && work.length === 0 && !block.summary) {
      work.push({ key: "thinking", kind: "action", active: true, content: <ThinkingStep /> });
    }
    return (
      <div key={block.key} className="flex flex-col gap-3">
        {work.length > 0 ? (
          <WorkAccordion startedAt={block.startedAt} endedAt={block.endedAt} active={block.active}>
            <WorkEvents events={work} />
          </WorkAccordion>
        ) : null}
        {block.summary ? renderMessage(block.summary) : null}
      </div>
    );
  };

  const nodes: ReactNode[] = [exchangeHeader(-1)];
  let exchange = -1;
  for (const block of blocks) {
    if (block.kind === "message" && block.message.role === "user") {
      nodes.push(exchangeFooter(exchange));
      exchange += 1;
      nodes.push(renderMessage(block.message), exchangeHeader(exchange));
    } else if (block.kind === "message") {
      nodes.push(renderMessage(block.message));
    } else {
      nodes.push(renderTurn(block));
    }
  }
  nodes.push(exchangeFooter(exchange));

  const readOnlyNotice = readOnly === "other_member"
    ? t("readOnlyOtherMember", { name: session.owner.name })
    : readOnly === "other_device"
      ? t("readOnlyOtherDevice")
      : readOnly === "not_desktop"
        ? t("readOnlyNotDesktop")
        : null;

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="shrink-0 border-b border-border">
        <div className="mx-auto flex w-full max-w-[calc(var(--content-width)+2rem)] items-start gap-2 px-4 py-3">
          {headerStart}
          <div className="min-w-0 flex-1">
            <CodeSessionMeta
              session={session}
              capabilities={capabilities}
              ownerView={session.owner.id === userId}
              editable={readOnly === null && !busy}
              onModelChange={(model, effort) => void controller.changeModel(model, effort)}
            />
          </div>
          {readOnly === null ? <CodeWorktreeMenu sessionId={sessionId} busy={busy} /> : null}
        </div>
      </div>

      <CodeThreadProvider value={thread}>
        <ToolCallPresenterProvider value={presenter}>
          <Conversation
            className="min-h-0 flex-1"
            anchor={`${sessionId}:${userMessageCount}`}
            aria-busy={busy}
            aria-live={busy ? "off" : "polite"}
          >
            <ConversationContent className="mx-auto w-full max-w-[calc(var(--content-width)+2rem)] gap-6 p-4">
              {nodes}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
        </ToolCallPresenterProvider>
      </CodeThreadProvider>

      <div data-keyboard-dock className="mx-auto flex w-full max-w-[calc(var(--content-width)+2rem)] shrink-0 flex-col gap-2 px-4 pb-4">
        {readOnlyNotice ? (
          <p className="rounded-lg bg-surface-sunken px-3 py-2 text-sm text-muted-foreground">{readOnlyNotice}</p>
        ) : (
          <>
            {startProblem ? (
              <CodeStartProblem
                reason={startProblem.reason}
                message={startProblem.message}
                cli={session.cli}
                projectId={session.projectId}
                onFixed={controller.clearStartProblem}
              />
            ) : null}
            {openApproval ? (
              <CodeApprovalCard
                key={openApproval.requestId}
                approval={openApproval}
                onRespond={(decision) => controller.respond(openApproval.requestId, { kind: "approval", decision })}
              />
            ) : openQuestion ? (
              <AskUserCard
                key={openQuestion.requestId}
                questions={openQuestion.questions}
                onAnswer={(text) => respondQuestion(text)}
                onSkip={() => respondQuestion(null)}
              />
            ) : null}
            <div className={cn((openApproval || openQuestion) && "hidden")}>
              <ChatInput
                ref={chatInputRef}
                className="px-0 py-0 pb-0"
                placeholder={t("composerPlaceholder", { cli: cliName })}
                onSend={(text) => send(text)}
                onAbort={capabilities?.interrupt === false ? undefined : () => void controller.interrupt()}
                isStreaming={busy}
                beam={busy}
                hideAttach
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
