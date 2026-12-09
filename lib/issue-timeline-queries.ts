import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { fetchCommentsApi, fetchEventsApi } from "./comments-api";
import { applyCommentEdits } from "./optimistic/comment-edits";
import { reconcileCommentRead } from "./comment-delivery";
import type { Comment, IssueEvent } from "./types";

export const commentsKey = (issueId: string) => ["comments", issueId] as const;

/* ── Reads started on the mouse-down that opens an issue ─────────────────── */

/**
 * How long a read started on the mouse-down waits for the panel that takes
 * it. A click lands well within it; a mouse-down that started a drag instead
 * leaves an answer too old to stand in for the opening's own read.
 */
const OPENING_READ_TTL_MS = 2_000;

type OpeningRead<T> = { at: number; read: Promise<T> };
const openingComments = new Map<string, OpeningRead<Comment[]>>();
const openingEvents = new Map<string, OpeningRead<IssueEvent[]>>();

function startOpeningRead<T>(reads: Map<string, OpeningRead<T>>, issueId: string, fetch: () => Promise<T>): void {
  const current = reads.get(issueId);
  if (current && Date.now() - current.at < OPENING_READ_TTL_MS) return;
  const read = fetch();
  read.catch(() => {
    if (reads.get(issueId)?.read === read) reads.delete(issueId);
  });
  reads.set(issueId, { at: Date.now(), read });
}

/** The mouse-down's read when it is recent, used once; otherwise `fetch`. */
async function takeOpeningRead<T>(reads: Map<string, OpeningRead<T>>, issueId: string, fetch: () => Promise<T>): Promise<{ at: number; rows: T }> {
  const current = reads.get(issueId);
  reads.delete(issueId);
  if (current && Date.now() - current.at < OPENING_READ_TTL_MS) {
    try {
      return { at: current.at, rows: await current.read };
    } catch {
      // A failed early read leaves the opening to read for itself.
    }
  }
  const at = Date.now();
  return { at, rows: await fetch() };
}

/**
 * Start reading an issue's comments and activity on the mouse-down that
 * precedes the click opening it, beside its description snapshot. The
 * timeline that mounts next takes these reads instead of sending its own, so
 * an opening still costs one read of each.
 */
export function prefetchIssueTimeline(issueId: string): void {
  startOpeningRead(openingComments, issueId, () => fetchCommentsApi(issueId));
  startOpeningRead(openingEvents, issueId, () => fetchEventsApi(issueId));
}

/** Reconcile on every timeline activation, including React Activity effect resume. */
export function issueCommentsOptions(client: QueryClient, issueId: string | null, active = true) {
  return queryOptions({
    queryKey: commentsKey(issueId ?? ""),
    queryFn: async ({ signal }) => {
      // The read's start orders it against local edits: an early read started
      // on the mouse-down counts from then.
      const { at: startedAt, rows } = await takeOpeningRead(openingComments, issueId as string,
        () => fetchCommentsApi(issueId as string, signal));
      return applyCommentEdits(client, issueId as string, reconcileCommentRead(
        rows, client.getQueryData<Comment[]>(commentsKey(issueId ?? "")),
      ), startedAt);
    },
    enabled: !!issueId && active,
    // A retained observer can be enabled again without mounting. Reopening must read.
    staleTime: 0,
    refetchOnMount: "always",
    // Streaming state transitions still poll if a realtime message is missed.
    refetchInterval: (query) => query.state.data?.some((comment) => comment.assistant_status === "working") ? 1500 : false,
  });
}

export function issueEventsOptions(issueId: string | null, active = true) {
  return queryOptions({
    queryKey: ["events", issueId ?? ""],
    queryFn: async ({ signal }) => (await takeOpeningRead(openingEvents, issueId as string,
      () => fetchEventsApi(issueId as string, signal))).rows,
    enabled: !!issueId && active,
    staleTime: 0,
    refetchOnMount: "always",
  });
}
