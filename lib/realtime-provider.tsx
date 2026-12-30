"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import { BACKEND_REQUEST_TIMEOUT_MS } from "./backend-availability";
import { withClientRequestDeadline } from "./client-request-deadline";
import { useAuth } from "./auth-context";
import { projectIdFromPath } from "./project-id-from-path";
import { projectTopicIds } from "./realtime-topics";
import { adoptRemoteRow, remoteEchoOf } from "./optimistic/remote-echo";
import {
  applyProjectCounterBump,
  isOwnEcho,
  keysForProjectEvent,
  projectCounterBump,
  keysForUserEvent,
  userCatchUpKeysForTable,
  ownEchoCheck,
  projectScopeKeys,
  USER_SCOPE_KEYS,
  type BroadcastChange,
  type Invalidation,
} from "./realtime-keys";
import {
  createWindowAwayTracker,
  shouldCatchUpOnResume,
  wakeRealtime,
} from "./realtime-resume";
import {
  createCatchUpQueue,
  createInitialCatchUp,
  changedTopicTables,
  refreshChangedQueries,
  refreshMissedQueries,
  type CatchUpQueue,
  type ChangedTopicsCheck,
  type InitialCatchUp,
} from "./realtime-catch-up";
import { refreshBoardIssues, refreshProjectIssues } from "./global-issues-api";
import { trace } from "./desktop/trace";
import { openRealtimeCoverage } from "./realtime-coverage";
import { getDesktopBridge } from "./desktop/bridge";
import type { Project } from "./types";
import {
  resolveRealtimeTopic,
  signalRealtimeRekey,
  signalRealtimeRevalidate,
  watchRealtimeTopic,
} from "./realtime-topic";
import { emitDocumentHead } from "./document-collaboration-signals";
import { emitCodeLive } from "./code-agent/live-signals";
import { CODE_LIVE_EVENT } from "./code-agent/live-text";
import { receiveInboxSeen } from "./push/inbox-seen";
import { INBOX_SEEN_BROADCAST } from "./push/inbox-seen-contract";
import { emitPageHead } from "./page-collaboration-signals";
import { refreshMentionsOfChange } from "./mention-live";
import { PROJECTS_KEY } from "./query-keys";

/**
 * Single realtime bridge for the whole app. The DB broadcasts every relevant
 * write (triggers → realtime.broadcast_changes, see the realtime_broadcast
 * migration) on two private topics, and this provider is the only subscriber:
 *
 * user:{userId} — notifications, my project list, my invitations
 * project:{projectId} — content of a project I'm a member of
 *
 * An event does TWO things, in that order. The broadcast line is written
 * to the ticket caches right away (lib/optimistic/remote-issue-echo.ts)
 * — the payload carries the entire line, there is nothing to ask the server
 * to display it; then the caches are invalidated, which reconciles behind
 * what the line doesn't say. Without the first time, a ticket created by Numo
 * only appeared when the refetch returned, i.e. several seconds on `/all`
 * (`/api/me/board` is an aggregate route). Grouping by key absorbs
 * bursts of writes (Numo/MCP) in a single refresh. postgres_changes
 * bridges silently died).
 *
 * Project topics are opened for ALL my projects, not just the one in the URL
 * (MIN-89). The cross-project surfaces — the dashboard, /all, /inbox, the
 * palette index, the project cards' counters — read caches that no single
 * project topic feeds, so scoping the subscription to the URL left every one of
 * them frozen until its staleTime expired. The set is bounded (see
 * MAX_PROJECT_CHANNELS) and reconciled, never torn down wholesale.
 *
 * The bridge also carries the RESUME after absence (hidden tab, standby): see
 * the effect of resumption at the bottom of the file and lib/realtime-resume.ts. A dead socket
 * takes tens of seconds to learn; catching up with caches,
 * he leaves immediately.
 *
 * WHAT IS NO LONGER HERE: the switching table “which event refreshes
 * what” lives in lib/realtime-keys.ts, pure and tested (MIN-346). This file does not
 * only keeps the lifecycle of the channels — which vites cannot mount.
 */

// broadcast_changes names its events after TG_OP; no wildcard, so bind all three.
const BROADCAST_EVENTS = ["INSERT", "UPDATE", "DELETE"] as const;

const INVALIDATE_COALESCE_MS = 200;

/**
 * The topics among `topics` that received a data change in the last
 * `windowMs`, with the tables that changed (MIN-875, MIN-910).
 */
const checkChangedTopics: ChangedTopicsCheck = async (topics, windowMs) => {
  const { data, error } = await withClientRequestDeadline(
    async (signal) => await getSupabase().rpc("realtime_topic_tables_changed_since", { p_topics: topics, p_window_ms: windowMs }).abortSignal(signal),
    BACKEND_REQUEST_TIMEOUT_MS,
  );
  return error ? null : changedTopicTables(data);
};

/**
 * What a project event writes to the caches BEFORE any invalidation.
 *
 * A broadcast carries the line: write it right away, it's the only way
 * that a ticket created by Numo (or by the MCP, or by a teammate) will appear
 * *right now* rather than when the refetch returns — and for `/all` this refetch is
 * `/api/me/board`, several seconds. The following invalidation remains: it
 * reconciles what the line does not say (related categories, attachments, derived views
 * calculated in SQL). See lib/optimistic/remote-echo.ts.
 */
function applyProjectEvent(
  queryClient: QueryClient,
  change: BroadcastChange,
  projectId: string
): void {
  // Live page sessions read their missing steps when a stream head moves
  // (MIN-688), our own echoes included: an acknowledgement and a broadcast
  // can race, and the session sorts them out by revision.
  if (change.table === "page_collaboration_heads") emitPageHead(change.record);
  // Live descriptions (MIN-728): the same content-free wake-up.
  if (change.table === "rich_document_heads") {
    emitDocumentHead(change.record);
    return;
  }
  // Pills and hover cards citing this row, on any surface.
  refreshMentionsOfChange(queryClient, change);
  if (isOwnEcho(change)) return;
  adoptRemoteRow(queryClient, projectId, remoteEchoOf(change));
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  // Stable primitive — the session/user objects change identity on every token
  // refresh and would tear the channels down for nothing.
  const userId = user?.id ?? null;
  const pathname = usePathname();
  const activeProjectId = projectIdFromPath(pathname ?? "");
  const displaysAllProjects = pathname === "/all";
  const queryClient = useQueryClient();

  // The project list drives which topics to join. ProjectsProvider owns that
  // fetch and sits BELOW this provider, so its context isn't reachable here —
  // and mounting a second `useQuery` on ["projects"] would register an observer
  // whose options (queryFn included) fight the real one for the shared query.
  // So: read the cache and subscribe to it, without ever becoming an observer.
  const [projects, setProjects] = useState<Project[] | undefined>(undefined);
  useEffect(() => {
    const read = () => setProjects(queryClient.getQueryData<Project[]>(PROJECTS_KEY));
    read();
    return queryClient.getQueryCache().subscribe((event) => {
      // The EXACT key, not its prefix. It's `["projects"]` that we reread, and a
      // second key starting with “projects” (react-query sets one at the
      // MOUNTING its observer, therefore while rendering another component)
      // then raised a `setState` here — React refuses it out loud:
      // « Cannot update a component while rendering a different component ».
      const key = event.query.queryKey;
      if (key.length === 1 && key[0] === "projects") read();
    });
  }, [queryClient]);

  // Identity-stable while the ids don't change, so the reconciliation effect
  // below doesn't re-run on every refetch of the project list.
  const topicKey = projectTopicIds(
    projects,
    activeProjectId,
    displaysAllProjects
  ).join(",");
  const topicIds = useMemo(
    () => (topicKey ? topicKey.split(",") : []),
    [topicKey]
  );

  // Trailing per-key coalescing: the first event schedules the invalidation,
  // followers within the window ride along.
  // `echoes` is null as soon as one coalesced event is not a possible own echo.
  // `issueIds` is null as soon as one coalesced ticket-list event names no ticket.
  const timers = useRef(new Map<string, {
    timer: ReturnType<typeof setTimeout>;
    echoes: ((client: QueryClient) => boolean)[] | null;
    issueIds: Set<string> | null;
  }>());
  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const t of map.values()) clearTimeout(t.timer);
      map.clear();
    };
  }, []);
  const invalidateCoalesced = useCallback(
    ({ key, refetch, issueId }: Invalidation, ownEcho?: (client: QueryClient) => boolean) => {
      // The mode is part of the coalescing identity: a "none" event must never
      // swallow a pending "active" one for the same key.
      const k = `${refetch}:${JSON.stringify(key)}`;
      const pending = timers.current.get(k);
      if (pending) {
        if (pending.echoes) {
          if (ownEcho) pending.echoes.push(ownEcho);
          else pending.echoes = null;
        }
        if (pending.issueIds) {
          if (issueId) pending.issueIds.add(issueId);
          else pending.issueIds = null;
        }
        return;
      }
      const entry = {
        echoes: ownEcho ? [ownEcho] : null,
        issueIds: issueId ? new Set([issueId]) : null,
        timer: setTimeout(() => {
          timers.current.delete(k);
          // Every coalesced event must echo an accepted own write; one remote
          // change in the window keeps the refetch.
          if (entry.echoes?.every((echo) => echo(queryClient))) return;
          // Remote ticket changes only: read those tickets, not the whole list.
          if (entry.issueIds) {
            const ids = [...entry.issueIds];
            if (key[0] === "issues" && typeof key[1] === "string") {
              void refreshProjectIssues(queryClient, key[1], ids);
            } else {
              void refreshBoardIssues(queryClient, ids);
            }
            return;
          }
          void refreshChangedQueries(queryClient, key, refetch);
        }, INVALIDATE_COALESCE_MS),
      };
      timers.current.set(k, entry);
    },
    [queryClient]
  );

  /**
 * Catch-up: everything that is mounted in these perimeters returns to the server.
 *
 * Only one search of the cache, not one per key: the details of why are in
 * lib/realtime-catch-up.ts. The coverage is identical to the loop it
 * replaces—same prefixes, including inactive queries—what changes is
 * the number of scans (MIN-300), and the fact that the volley of rejoins that
 * follows a cut only triggers one for everyone (MIN-305).
 */
  const catchUpQueue = useRef<CatchUpQueue | null>(null);
  const initialCatchUp = useRef<InitialCatchUp | null>(null);
  if (catchUpQueue.current === null) {
    catchUpQueue.current = createCatchUpQueue((matches, since) => {
      void refreshMissedQueries(queryClient, matches, since);
    });
  }
  if (initialCatchUp.current === null) {
    initialCatchUp.current = createInitialCatchUp({
      check: checkChangedTopics,
      elapsedMs: () => performance.now(),
      refresh: (matches, since) => {
        void refreshMissedQueries(queryClient, matches, since);
      },
    });
  }
  useEffect(() => {
    const queue = catchUpQueue.current;
    const initial = initialCatchUp.current;
    return () => {
      queue?.cancel();
      initial?.cancel();
    };
  }, []);
  /**
   * `initialTopic`: the scope's first join, whose gap the server can rule out.
   * `keysForTable`: what one changed table feeds, to narrow that first re-read.
   */
  const catchUp = useCallback(
    (keys: QueryKey[], initialTopic?: string, keysForTable?: (table: string) => readonly QueryKey[]) => {
      // Trace call point (MIN-307): a `catchUp` line followed by a
      // `longtask` is THE signature of the invalidation wave, and `cache` says
      // how many queries have been searched. No-op trace off.
      trace("catchUp", {
        keys: keys.length,
        cache: queryClient.getQueryCache().getAll().length,
      });
      // No separate all-issue snapshot here: a board covered by the catch-up
      // is refetched by it whenever it is observed, and reading every issue
      // twice doubled the server work of each resume.
      if (keys.length === 0) return;
      if (initialTopic) initialCatchUp.current?.push(initialTopic, keys, keysForTable);
      else catchUpQueue.current?.push(keys);
    },
    [queryClient]
  );

  const openScope = useCallback(
    (
      topic: string,
      keysFor: (change: BroadcastChange) => Invalidation[],
      scopeKeys: QueryKey[],
      /** Immediate write to caches, played before invalidation. */
      apply?: (change: BroadcastChange) => void,
      /** The keys one changed table feeds, when the table alone tells. */
      keysForTable?: (table: string) => readonly QueryKey[]
    ) => {
      const supabase = getSupabase();
      let cancelled = false;
      let channel: RealtimeChannel | null = null;
      // The first join closes the snapshot→subscription gap too. Without this,
      // a write committed between the initial GET and SUBSCRIBED is never seen.
      let needsCatchUp = true;
      let hasSubscribed = false;
      // Reveal freshness trusts a cache only while this scope is joined.
      const coverage = openRealtimeCoverage();
      let authRetry: ReturnType<typeof setTimeout> | null = null;
      let authAttempts = 0;
      let connectVersion = 0;
      let accessDenied = false;
      let authorization: AbortController | null = null;
      let resolved: string | null = null;

      // Deterministically push the session token to the socket before joining:
      // supabase-js only re-sends it on SIGNED_IN/TOKEN_REFRESHED, never on
      // INITIAL_SESSION, and a join carrying the anon token is refused on
      // private channels.
      const connect = () => {
        const version = ++connectVersion;
        const controller = new AbortController();
        authorization = controller;
        void (async () => {
          try {
            // SDK session locks can stall before either operation reaches a
            // network request. Bound the complete authorization attempt too.
            const resolvedTopic = await withClientRequestDeadline(async (signal) => {
              await supabase.realtime.setAuth();
              signal.throwIfAborted();
              const resolved = await resolveRealtimeTopic(supabase, topic);
              signal.throwIfAborted();
              return resolved;
            }, BACKEND_REQUEST_TIMEOUT_MS, controller.signal);
            if (cancelled || version !== connectVersion) return;
            accessDenied = false;
            authAttempts = 0;
            resolved = resolvedTopic;
            const next = supabase.channel(resolvedTopic, {
              config: { private: true },
            });
            for (const event of BROADCAST_EVENTS) {
              next.on("broadcast", { event }, ({ payload }) => {
                // Socket callbacks may already be queued when a channel is
                // removed. Only the current connection may affect live caches.
                if (cancelled || version !== connectVersion) return;
                const change = payload as BroadcastChange;
                // The line first (it's in the payload, that's what
                // the user sees), the refresh then.
                apply?.(change);
                for (const invalidation of keysFor(change)) {
                  invalidateCoalesced(invalidation, ownEchoCheck(change, invalidation));
                }
              });
            }
            // The text a code agent is writing on another of this person's
            // machines (MIN-1213): sealed, for the chat that follows it.
            if (topic.startsWith("user:")) {
              next.on("broadcast", { event: CODE_LIVE_EVENT }, ({ payload }) => {
                if (!cancelled && version === connectVersion) emitCodeLive(payload);
              });
              // The inbox was opened on another of their devices (MIN-1424).
              next.on("broadcast", { event: INBOX_SEEN_BROADCAST }, ({ payload }) => {
                if (!cancelled && version === connectVersion) receiveInboxSeen(payload);
              });
            }
            next.on("broadcast", { event: "rekey" }, () => {
              if (!cancelled && version === connectVersion) signalRealtimeRekey();
            });
            next.subscribe((status) => {
              if (cancelled || version !== connectVersion) return;
              if (status === "SUBSCRIBED") {
                const initialSubscription = !hasSubscribed;
                hasSubscribed = true;
                if (needsCatchUp) {
                  needsCatchUp = false;
                  catchUp(scopeKeys, initialSubscription ? resolvedTopic : undefined, keysForTable);
                }
                coverage.joined();
              } else if (
                status === "CHANNEL_ERROR" ||
                status === "TIMED_OUT" ||
                status === "CLOSED"
              ) {
                needsCatchUp = true;
                coverage.dropped();
              }
            });
            channel = next;
          } catch (error) {
            if (cancelled || version !== connectVersion) return;
            needsCatchUp = true;
            coverage.dropped();
            catchUp(scopeKeys);
            if (error && typeof error === "object" && "code" in error &&
                error.code === "42501") {
              // A revoked or inaccessible scope cannot recover on a timer.
              // Retry only when credentials, membership, or foreground state change.
              accessDenied = true;
              return;
            }
            authAttempts += 1;
            const delay = Math.min(1_000 * 2 ** (authAttempts - 1), 10_000);
            authRetry = setTimeout(connect, delay);
          } finally {
            if (authorization === controller) authorization = null;
          }
        })();
      };

      const reconnect = () => {
        if (cancelled) return;
        accessDenied = false;
        needsCatchUp = true;
        coverage.dropped();
        connectVersion += 1;
        authorization?.abort();
        if (authRetry) {
          clearTimeout(authRetry);
          authRetry = null;
        }
        if (channel) {
          const previous = channel;
          channel = null;
          void supabase.removeChannel(previous);
        }
        connect();
      };
      // Routine token refreshes only wake denied scopes, preserving live channels.
      const { data: { subscription: authSubscription } } =
        supabase.auth.onAuthStateChange((event) => {
          if (accessDenied && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED")) {
            queueMicrotask(reconnect);
          }
        });
      // After an absence, a channel still joined on the current generation
      // missed nothing the resume catch-up does not already cover, so it stays.
      // Leaving it would force a second catch-up wave once rejoined.
      const stopWatching = watchRealtimeTopic(supabase, topic,
        () => ({ resolved, channel, version: connectVersion }), reconnect);
      connect();

      return () => {
        cancelled = true;
        connectVersion += 1;
        coverage.close();
        authorization?.abort();
        stopWatching();
        authSubscription.unsubscribe();
        if (authRetry) clearTimeout(authRetry);
        if (channel) void getSupabase().removeChannel(channel);
      };
    },
    [catchUp, invalidateCoalesced]
  );

  useEffect(() => {
    if (!userId) return;
    return openScope(`user:${userId}`, keysForUserEvent, USER_SCOPE_KEYS, (change) => {
      // A counter-only project UPDATE has no invalidation; refetch the list
      // only when the row it names is not in it.
      if (projectCounterBump(change) && !applyProjectCounterBump(queryClient, change)) {
        void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      }
    }, userCatchUpKeysForTable);
  }, [userId, openScope, queryClient]);

  // One channel per project, reconciled in place: joining a new project or
  // leaving one only opens/closes that channel, so navigating between projects
  // never re-joins the topics that were already live (and never drops the
  // events that arrive during a re-join).
  const projectChannels = useRef(new Map<string, () => void>());

  useEffect(() => {
    const channels = projectChannels.current;
    const wanted = userId ? new Set(topicIds) : new Set<string>();

    for (const [id, close] of channels) {
      if (wanted.has(id)) continue;
      close();
      channels.delete(id);
    }
    for (const id of wanted) {
      if (channels.has(id)) continue;
      channels.set(
        id,
        openScope(
          `project:${id}`,
          (change) => keysForProjectEvent(change, id),
          projectScopeKeys(id),
          (change) => applyProjectEvent(queryClient, change, id)
        )
      );
    }
  }, [userId, topicIds, openScope, queryClient]);

  /**
 * Resume after an absence — the tab returns to the foreground, the machine
 * wakes up.
 *
 * This brings healthy caches up to date after an absence: focus only retries
 * failed reads, and the `online` event that `refetchOnReconnect`
 * is watching for does not start from a day before. There remained the socket, which is precisely what has just
 * died and which takes tens of seconds to notice - the details
 * are in lib/realtime-resume.ts. We therefore catch the caches WITHOUT waiting for it
 * (this is what the user sees), and we wake it up in parallel.
 */
  useEffect(() => {
    if (!userId) return;
    const initiallyAway =
      document.visibilityState === "hidden" || !document.hasFocus();
    const away = createWindowAwayTracker(initiallyAway ? Date.now() : null);
    let probe: ReturnType<typeof setTimeout> | null = null;

    const resume = (hiddenForMs: number) => {
      // Include failures outside realtime scopes (notably usage). Short focus
      // switches must recover errors too, without refreshing healthy boards.
      void queryClient.refetchQueries({
        type: "active",
        predicate: (query) => query.state.status === "error" && query.state.fetchStatus === "idle",
      });
      if (!shouldCatchUpOnResume({ hiddenForMs })) return;
      const realtime = getSupabase().realtime;
      catchUp([...USER_SCOPE_KEYS, ...topicIds.flatMap(projectScopeKeys)]);
      // Re-resolve versioned topics in case a rekey broadcast was missed while
      // this client was suspended or offline; only changed or broken channels
      // reconnect (and catch up again once joined).
      signalRealtimeRevalidate();
      if (probe) clearTimeout(probe);
      probe = wakeRealtime(realtime);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        away.mark(Date.now());
        return;
      }
      if (!document.hasFocus()) return;
      const awayForMs = away.consume(Date.now());
      if (awayForMs !== null) resume(awayForMs);
    };

    const onBlur = () => away.mark(Date.now());
    const onFocus = () => {
      if (document.visibilityState === "hidden") return;
      const awayForMs = away.consume(Date.now());
      if (awayForMs !== null) resume(awayForMs);
    };

    // Return via the browser round-trip cache (Safari especially): the page
    // reappears as is, dead sockets included, without necessarily ironing
    // by `visibilitychange`. A bfcache return is by nature an absence.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resume(Number.POSITIVE_INFINITY);
    };
    const onTransportWake = () => resume(Number.POSITIVE_INFINITY);
    const stopDesktopWake =
      getDesktopBridge()?.onNotificationTransportWake?.(onTransportWake);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("online", onTransportWake);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", onTransportWake);
      stopDesktopWake?.();
      if (probe) clearTimeout(probe);
    };
  }, [userId, topicIds, catchUp]);

  // Close everything on unmount (sign-out unmounts the whole app shell).
  useEffect(() => {
    const channels = projectChannels.current;
    return () => {
      for (const close of channels.values()) close();
      channels.clear();
    };
  }, []);

  return <>{children}</>;
}
