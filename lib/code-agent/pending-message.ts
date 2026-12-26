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
  /** The computer clones the project's repository before its CLI can start (MIN-1344). */
  cloning?: boolean;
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

/**
 * The first message of each conversation being started from this page, until
 * the CLI echoes it (MIN-1316). The lists show a conversation as soon as it
 * is created, seconds before its CLI runs: opened from there, it shows its
 * message and the agent thinking, like the composer that sent it.
 */
const starts = new Map<string, CodePendingMessage>();
const watchers = new Set<() => void>();

function setStart(sessionId: string, message: CodePendingMessage | null): void {
  if (message) starts.set(sessionId, message);
  else if (!starts.delete(sessionId)) return;
  for (const watcher of watchers) watcher();
}

export function rememberCodeStart(sessionId: string, message: CodePendingMessage): void {
  setStart(sessionId, message);
}

/** Its CLI echoed the message, or never got it. */
export function forgetCodeStart(sessionId: string): void {
  setStart(sessionId, null);
}

/** The same object until it changes, for `useSyncExternalStore`. */
export function codeStartMessage(sessionId: string): CodePendingMessage | null {
  return starts.get(sessionId) ?? null;
}

export function subscribeCodeStarts(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
}
