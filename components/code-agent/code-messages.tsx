"use client";

import { Fragment } from "react";
import { ReasoningBlock } from "@/components/agent/reasoning-block";
import { ChatMessage } from "@/components/assistant/chat-message";
import { GroupedActionsProvider } from "@/components/assistant/grouped-actions-context";
import { assistantMessageReasoning } from "@/lib/assistant-reasoning";
import type { AssistantMessage } from "@/lib/assistant-types";
import { useCodeThread } from "./code-thread-context";

/** An error the CLI reported, in its own words. */
export function CodeErrorMessage({ text }: { text: string }) {
  return (
    <div
      role="alert"
      className="content-selectable rounded-lg border border-destructive/20 bg-destructive-surface px-3 py-2 text-sm whitespace-pre-wrap text-destructive [overflow-wrap:anywhere]"
    >
      {text}
    </div>
  );
}

export function isCodeError(message: AssistantMessage): boolean {
  return message.metadata?.codeError === true;
}

/**
 * A sub-agent's own thread (MIN-1132): its reasoning, its text and its tool
 * lines, in order and unfolded, since the sub-agent's block is the fold.
 */
export function CodeMessageList({ messages }: { messages: readonly AssistantMessage[] }) {
  const { results } = useCodeThread();
  return (
    <GroupedActionsProvider value={false}>
      <div className="flex min-w-0 flex-col gap-2">
        {messages.map((message) => {
          if (message.role === "tool" || message.role === "system") return null;
          const reasoning = assistantMessageReasoning(message);
          return (
            <Fragment key={message.id}>
              {reasoning ? <ReasoningBlock active={false} durationMs={reasoning.durationMs} text={reasoning.text} /> : null}
              {message.content?.trim() ? (
                isCodeError(message) ? (
                  <CodeErrorMessage text={message.content} />
                ) : (
                  <ChatMessage message={{ ...message, tool_calls: [] }} showCopyButton={false} />
                )
              ) : null}
              {message.tool_calls?.length ? (
                <ChatMessage message={{ ...message, content: null }} toolCallResults={results} showCopyButton={false} />
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </GroupedActionsProvider>
  );
}
