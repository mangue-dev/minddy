"use client";

import { useSyncExternalStore } from "react";
import type { CodeSessionStatus } from "./sessions";

/**
 * Which code agent conversations of this computer work, and which ended a
 * turn nobody saw (MIN-1132): the signals Numo's launcher and the assistant's
 * Chat and Code tabs show, as they do for Numo's own conversations. The
 * keeper reports each session's status as its events arrive; a chat on
 * screen marks its conversation seen. Kept for the page only.
 */

export interface CodeActivitySignals {
  /** A conversation's turn runs. */
  busy: boolean;
  /** The oldest conversation whose ending nobody saw yet. */
  unreadSessionId: string | null;
  /** That conversation waits on an answer (a question or a permission), rather than having finished. */
  awaitsAnswer: boolean;
}

const NONE: CodeActivitySignals = { busy: false, unreadSessionId: null, awaitsAnswer: false };

const statuses = new Map<string, CodeSessionStatus>();
const unread = new Map<string, { awaitsAnswer: boolean }>();
const seen = new Map<string, number>();
const watchers = new Set<() => void>();
let snapshot: CodeActivitySignals = NONE;

function publish(): void {
  const busy = [...statuses.values()].some((status) => status === "running");
  const [first] = unread;
  const next: CodeActivitySignals = first
    ? { busy, unreadSessionId: first[0], awaitsAnswer: first[1].awaitsAnswer }
    : { busy, unreadSessionId: null, awaitsAnswer: false };
  if (next.busy === snapshot.busy && next.unreadSessionId === snapshot.unreadSessionId
    && next.awaitsAnswer === snapshot.awaitsAnswer) return;
  snapshot = next;
  for (const watcher of watchers) watcher();
}

/**
 * A session's status after new events. A turn that stops, or that starts
 * waiting on the person, while its chat is not on screen leaves its
 * conversation unread; a new turn clears it.
 */
export function reportCodeStatus(sessionId: string, status: CodeSessionStatus): void {
  const previous = statuses.get(sessionId);
  statuses.set(sessionId, status);
  if (status === "running") unread.delete(sessionId);
  else if (previous !== status && previous !== undefined && previous !== "idle" && previous !== "error"
    && !seen.get(sessionId)) {
    unread.delete(sessionId);
    unread.set(sessionId, { awaitsAnswer: status === "waiting_input" });
  }
  publish();
}

/** A chat shows the conversation: its ending is seen, now and until it leaves the screen. */
export function showCodeSession(sessionId: string): () => void {
  seen.set(sessionId, (seen.get(sessionId) ?? 0) + 1);
  unread.delete(sessionId);
  publish();
  return () => {
    const count = (seen.get(sessionId) ?? 1) - 1;
    if (count > 0) seen.set(sessionId, count);
    else seen.delete(sessionId);
  };
}

function subscribe(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
}

export function useCodeActivitySignals(): CodeActivitySignals {
  return useSyncExternalStore(subscribe, () => snapshot, () => NONE);
}

/** For tests: forgets every session. */
export function resetCodeActivity(): void {
  statuses.clear();
  unread.clear();
  seen.clear();
  snapshot = NONE;
  for (const watcher of watchers) watcher();
}
