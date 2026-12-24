import type { AttachmentInput } from "@/lib/types";
import type { CodeEvent } from "./events";

/**
 * Messages a person queued in a code agent conversation (MIN-1132), sent one
 * by one as the agent's turns end. Kept for the page, not saved: closing the
 * conversation keeps them, reloading the app drops them. The keeper sends
 * them (`components/code-agent/code-session-keeper.tsx`), so they leave
 * whether or not the conversation is on screen.
 */

export interface QueuedCodeMessage {
  id: string;
  text: string;
  /** The files sent with it, already in the person's storage. */
  attachments?: AttachmentInput[];
}

/** Messages one conversation holds at most: beyond, they come from a loop rather than a person. */
export const CODE_QUEUE_MAX = 50;

const NONE: readonly QueuedCodeMessage[] = [];
const queues = new Map<string, readonly QueuedCodeMessage[]>();
const watchers = new Set<() => void>();
let counter = 0;

function set(sessionId: string, next: readonly QueuedCodeMessage[]): void {
  if (next.length) queues.set(sessionId, next);
  else queues.delete(sessionId);
  for (const watcher of watchers) watcher();
}

/** A conversation's queued messages, oldest first; the same array until it changes. */
export function queuedCodeMessages(sessionId: string): readonly QueuedCodeMessage[] {
  return queues.get(sessionId) ?? NONE;
}

export function subscribeCodeQueue(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
}

/** Queues a message after the others, or before them (`first`) for one that replaces the running turn. */
export function queueCodeMessage(sessionId: string, text: string,
  { first = false, attachments = [] }: { first?: boolean; attachments?: readonly AttachmentInput[] } = {}): void {
  counter += 1;
  const message: QueuedCodeMessage = { id: `queued-${counter}`, text, ...(attachments.length ? { attachments: [...attachments] } : {}) };
  const current = queuedCodeMessages(sessionId);
  set(sessionId, first ? [message, ...current] : [...current, message]);
}

export function unqueueCodeMessage(sessionId: string, id: string): void {
  set(sessionId, queuedCodeMessages(sessionId).filter((message) => message.id !== id));
}

/** Drops everything a conversation still had to send. */
export function clearCodeQueue(sessionId: string): void {
  if (queues.has(sessionId)) set(sessionId, []);
}

/** Takes the oldest queued message off the queue. */
export function takeQueuedCodeMessage(sessionId: string): QueuedCodeMessage | null {
  const [next, ...rest] = queuedCodeMessages(sessionId);
  if (!next) return null;
  set(sessionId, rest);
  return next;
}

/**
 * Whether these new events end the conversation's turn, so the next queued
 * message can go. A failed turn holds the queue: the person decides what
 * follows an error.
 */
export function endsCodeTurn(events: readonly CodeEvent[]): "sent" | "held" | null {
  let outcome: "sent" | "held" | null = null;
  for (const event of events) {
    if (event.type === "turn_started" && !event.parent) outcome = null;
    if (event.type === "turn_finished" && !event.parent) outcome = event.reason === "error" ? "held" : "sent";
  }
  return outcome;
}
