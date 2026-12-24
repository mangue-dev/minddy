import type { QueryClient } from "@tanstack/react-query";
import { codeSessionQueryKey } from "@/lib/code-sessions-api";
import type { AssistantPageContext } from "@/lib/assistant-types";
import type { AttachmentInput } from "@/lib/types";
import type { CodeSession, CodeSessionDetail } from "./sessions";

/**
 * A message the person sent that the CLI has not echoed yet (MIN-1132). The
 * chat shows it at once, with the agent thinking under it, so nothing waits
 * on the CLI starting or the conversation loading. `at` keeps the turn's
 * timer running from the moment it was sent.
 */
export interface CodePendingMessage {
  text: string;
  /** ISO time it was sent. */
  at: string;
  /** The files sent with it. */
  attachments?: AttachmentInput[];
  /** What minddy attached to it (MIN-1290). */
  context?: AssistantPageContext;
}

export function codePendingMessage(text: string, at = new Date(),
  attachments: readonly AttachmentInput[] = [], context?: AssistantPageContext): CodePendingMessage {
  return {
    text: text.trim(), at: at.toISOString(), ...(attachments.length ? { attachments: [...attachments] } : {}),
    ...(context ? { context } : {}),
  };
}

/**
 * Hands a conversation that was just created to the chat: it opens on what
 * is known instead of loading, and reads the rest from there.
 */
export function seedCodeSession(client: QueryClient, session: CodeSession): void {
  client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(session.id), (held) => held ?? { session, events: [] });
}
