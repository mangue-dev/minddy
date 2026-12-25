"use client";

import { answersAskUser } from "@/lib/assistant-turns";
import type { AssistantMessage } from "@/lib/assistant-types";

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
 * The answers given to a thread's questions: an answer rides in the
 * question's line, by the question's message id, not in a bubble of its own.
 */
export function askUserRepliesOf(messages: readonly AssistantMessage[]): {
  byMessageId: ReadonlyMap<string, string>;
  hiddenBubbleIds: ReadonlySet<string>;
} {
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
}
