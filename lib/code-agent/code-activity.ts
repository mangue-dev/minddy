"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "../auth-context";
import { fetchCodeActivity, markCodeSessionReadApi } from "../code-sessions-api";
import { CODE_ACTIVITY_KEY, CODE_SESSION_LISTS_KEY } from "../query-keys";
import type { CodeSession, CodeSessionActivity } from "./sessions";

/**
 * Which of the person's code conversations work, and which ended a turn they
 * have not seen (MIN-1132, MIN-1300): what the rail, the Agents tab, Numo's
 * launcher and the assistant's Code tab show, as they do for Numo's own
 * conversations. The server holds it, so it covers every computer and runner,
 * survives a reload and clears on every device at once. A chat on screen marks
 * its conversation read.
 */

export interface CodeActivitySignals {
  /** A conversation's turn runs. */
  busy: boolean;
  /** The conversation unread for the longest. */
  unreadSessionId: string | null;
  /** That conversation waits on an answer (a question or a permission), rather than having finished. */
  awaitsAnswer: boolean;
}

/** A computer that goes silent says nothing: a working session is read again this often. */
const WHILE_WORKING_POLL_MS = 60_000;

/**
 * How often a list of conversations is read again: while one works, since the
 * heartbeat that keeps it shown as working is not broadcast. Read once, a turn
 * longer than `CODE_AGENT_FRESH_MS` ended up among the inactive ones.
 */
export function workingSessionsPoll(sessions: readonly Pick<CodeSessionActivity, "status">[] | undefined): number | false {
  return sessions?.some(({ status }) => status === "running" || status === "waiting_input") ? WHILE_WORKING_POLL_MS : false;
}

/** The conversations a chat shows now, with how many chats show each. */
let onScreen: ReadonlyMap<string, number> = new Map();
const NONE_ON_SCREEN: ReadonlyMap<string, number> = new Map();
const watchers = new Set<() => void>();

function count(sessionId: string, change: 1 | -1): void {
  const next = new Map(onScreen);
  const chats = (next.get(sessionId) ?? 0) + change;
  if (chats > 0) next.set(sessionId, chats);
  else next.delete(sessionId);
  onScreen = next;
  for (const watcher of watchers) watcher();
}

function subscribe(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
}

/** Whether a chat of this window shows the conversation. */
export function isCodeSessionOnScreen(sessionId: string): boolean {
  return onScreen.has(sessionId);
}

/** The conversations the chats of this window show, now and at each change. */
export function watchCodeSessionsOnScreen(watcher: (sessionIds: Iterable<string>) => void): () => void {
  const tell = () => watcher(onScreen.keys());
  tell();
  return subscribe(tell);
}

function useOnScreen(): ReadonlyMap<string, number> {
  return useSyncExternalStore(subscribe, () => onScreen, () => NONE_ON_SCREEN);
}

function subscribeVisibility(watcher: () => void): () => void {
  document.addEventListener("visibilitychange", watcher);
  return () => document.removeEventListener("visibilitychange", watcher);
}

export function useCodeActivity(): readonly CodeSessionActivity[] | undefined {
  const userId = useAuthOptional()?.user?.id ?? null;
  return useQuery({
    queryKey: CODE_ACTIVITY_KEY,
    queryFn: fetchCodeActivity,
    enabled: userId !== null,
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
  }).data;
}

export function useCodeActivitySignals(): CodeActivitySignals {
  const sessions = useCodeActivity();
  const shown = useOnScreen();
  const unread = sessions?.find((session) => session.unread && !shown.has(session.id));
  return {
    busy: sessions?.some((session) => session.status === "running") ?? false,
    unreadSessionId: unread?.id ?? null,
    awaitsAnswer: unread?.status === "waiting_input",
  };
}

/**
 * The same conversations, the ones a chat shows read: their ending is seen
 * before the server knows. One whose side chat is unread counts as unread.
 */
export function useSeenCodeSessions(sessions: CodeSession[] | undefined): CodeSession[] | undefined {
  const activity = useCodeActivity();
  const shown = useOnScreen();
  return useMemo(() => {
    const beside = new Set(activity?.flatMap((item) => (item.unread && item.sideChatOf && !shown.has(item.id) ? [item.sideChatOf] : [])));
    const seen = (session: CodeSession) => (session.unread && !shown.has(session.id)) || beside.has(session.id);
    return sessions?.some((session) => session.unread !== seen(session))
      ? sessions.map((session) => (session.unread === seen(session) ? session : { ...session, unread: seen(session) }))
      : sessions;
  }, [sessions, activity, shown]);
}

/** The side chat of a conversation that ended or asks something unseen, for the menu that opens it. */
export function useUnreadSideChat(mainId: string | null): CodeSessionActivity | null {
  const activity = useCodeActivity();
  const shown = useOnScreen();
  return activity?.find((item) => item.unread && item.sideChatOf !== null && item.sideChatOf === mainId && !shown.has(item.id)) ?? null;
}

/** The conversations with a side chat at work, which cannot be deleted under it. */
export function useSideChatsAtWork(): ReadonlySet<string> {
  const activity = useCodeActivity();
  return useMemo(() => new Set(activity?.flatMap(({ status, sideChatOf }) =>
    (sideChatOf && (status === "running" || status === "waiting_input") ? [sideChatOf] : []))), [activity]);
}

/** Every list that holds the conversation says it is read, without waiting for the server. */
function showRead(client: QueryClient, sessionId: string): void {
  client.setQueriesData<readonly { id?: string; unread?: boolean }[]>({ queryKey: CODE_SESSION_LISTS_KEY }, (held) =>
    (held?.some((item) => item.id === sessionId && item.unread)
      ? held.map((item) => (item.id === sessionId ? { ...item, unread: false } : item))
      : held));
}

/**
 * A chat shows the conversation: its endings are seen as they happen, until it
 * leaves the screen or the window is hidden. An ending that came meanwhile is
 * read when it is back.
 */
export function useSeeCodeSession(sessionId: string): void {
  const client = useQueryClient();
  const visible = useSyncExternalStore(subscribeVisibility, () => document.visibilityState === "visible", () => false);
  const unread = useCodeActivity()?.some((session) => session.id === sessionId && session.unread) ?? false;
  useEffect(() => {
    if (!visible) return;
    count(sessionId, 1);
    return () => count(sessionId, -1);
  }, [sessionId, visible]);
  useEffect(() => {
    if (!visible || !unread) return;
    showRead(client, sessionId);
    // Not saved: the next read of the lists brings it back, and this tries again.
    void markCodeSessionReadApi(sessionId).catch(() => {});
  }, [client, sessionId, visible, unread]);
}
