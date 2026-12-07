"use client";

// WHO IS IN THE PROJECT RIGHT NOW (MIN-1089), and on which page (MIN-271).
//
// One Presence channel per project and per browser tab, shared by every
// surface that asks: the avatars beside "Share" in a project header, the
// member list of the share panel, and the page tree. The Supabase client hands
// back the same channel object for a topic it already joined, so two
// independent subscriptions to one topic cannot coexist; the connection is
// therefore owned here and counted by its users.
//
// The topic keeps the name page presence gave it (`page-presence:<project>`):
// its policies already admit project members only, and a client of the
// previous release, which tracks `{ userId, pageId }` while a page is open,
// stays readable.
//
// Kept apart from the React hooks so the channel lifecycle is testable
// (lib/project-presence.test.ts, lib/page-presence.test.ts).

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "./supabase";
import { resolveRealtimeTopic, watchRealtimeTopic } from "./realtime-topic";

/** Private topic authorized by `can_access_project`. */
export const projectPresenceTopic = (projectId: string) =>
  `page-presence:${projectId}`;

/** What one connection declares: who, the page it has open, and whether its tab is hidden. */
export interface ProjectPresenceState {
  userId: string;
  pageId?: string;
  away?: true;
}

/** Viewed pages, keyed by page ID, containing other present user IDs. */
export type PagePresenceMap = Map<string, string[]>;

/** The minimum Supabase client surface needed by this lifecycle. */
type PresenceClient = Pick<
  SupabaseClient,
  "channel" | "removeChannel" | "rpc"
> & {
  realtime: { setAuth: () => Promise<unknown> };
};

export interface ProjectPresenceHandle {
  /** Declare the page this surface shows, or none. */
  setPage: (pageId: string | null) => void;
  /** Stop using the channel. Every caller must invoke this during cleanup. */
  close: () => void;
}

interface PresenceUser {
  pageId: string | null;
  onPeople?: (people: readonly string[]) => void;
  onPages?: (pages: PagePresenceMap) => void;
}

interface Connection {
  join: (user: PresenceUser, lingerMs: number) => ProjectPresenceHandle;
}

/** Same pages with the same other accounts, whatever the order of connections. */
function samePages(a: PagePresenceMap, b: PagePresenceMap): boolean {
  if (a.size !== b.size) return false;
  for (const [pageId, people] of a) {
    const other = b.get(pageId);
    if (!other || other.length !== people.length || !people.every((id) => other.includes(id))) return false;
  }
  return true;
}

const connections = new WeakMap<object, Map<string, Connection>>();

function createConnection(
  supabase: PresenceClient,
  projectId: string,
  userId: string,
  forget: () => void,
): Connection {
  const topic = projectPresenceTopic(projectId);
  const users = new Set<PresenceUser>();
  let channel: RealtimeChannel | null = null;
  let closed = false;
  let connectVersion = 0;
  let resolved: string | null = null;
  // Consumers start empty. A sync after our own track, a rejoin or a
  // teammate's unrelated reconnect must not publish an identical value.
  let people: readonly string[] = [];
  let pages: PagePresenceMap = new Map();
  let away = typeof document !== "undefined" && document.hidden;
  let tracked: string | null = null;
  let linger = 0;
  let lingerTimer: ReturnType<typeof setTimeout> | null = null;

  const state = (): ProjectPresenceState => {
    let pageId: string | null = null;
    for (const user of users) if (user.pageId) pageId = user.pageId;
    return {
      userId,
      ...(pageId ? { pageId } : {}),
      ...(away ? { away: true as const } : {}),
    };
  };

  const track = (ch: RealtimeChannel) => {
    const next = state();
    tracked = JSON.stringify(next);
    void ch.track(next);
  };

  /** Declare the state again when a page or the tab's visibility changed it. */
  const retrack = () => {
    if (!channel || closed || JSON.stringify(state()) === tracked) return;
    track(channel);
  };

  const publish = (ch: RealtimeChannel) => {
    const present = new Set<string>();
    const nextPages: PagePresenceMap = new Map();
    for (const entries of Object.values(ch.presenceState<ProjectPresenceState>())) {
      for (const entry of entries) {
        // Exclude every connection owned by the current account.
        if (!entry?.userId || entry.userId === userId) continue;
        // A hidden tab keeps its page (its draft can still collide with
        // ours) but no longer counts as someone in the project.
        if (!entry.away) present.add(entry.userId);
        if (!entry.pageId) continue;
        const readers = nextPages.get(entry.pageId);
        // Multiple tabs from one account produce one avatar.
        if (readers) {
          if (!readers.includes(entry.userId)) readers.push(entry.userId);
        } else {
          nextPages.set(entry.pageId, [entry.userId]);
        }
      }
    }
    // Arrival order: a face keeps its place in the stack while others come and go.
    const nextPeople = [
      ...people.filter((id) => present.has(id)),
      ...[...present].filter((id) => !people.includes(id)),
    ];
    if (nextPeople.length !== people.length || nextPeople.some((id, index) => id !== people[index])) {
      people = nextPeople;
      for (const user of users) user.onPeople?.(people);
    }
    if (!samePages(nextPages, pages)) {
      pages = nextPages;
      for (const user of users) user.onPages?.(pages);
    }
  };

  const connect = () => {
    const version = ++connectVersion;
    void (async () => {
      try {
        // The token reaches the socket BEFORE the join: a private channel
        // joined with the anon token is refused, silently.
        await supabase.realtime.setAuth();
        const current = await resolveRealtimeTopic(supabase, topic);
        // Left while the token or topic was resolving: join nothing. This is
        // the case a quick unmount (open one page, open another) produces.
        if (closed || version !== connectVersion) return;
        // No `presence.key`: the default key is CONNECTION, so two tabs in the
        // same account are separate entries. Deduplication happens on reading.
        const ch = supabase.channel(current, {
          config: { private: true },
        });
        ch.on("presence", { event: "sync" }, () => publish(ch));
        ch.subscribe((status) => {
          if (status !== "SUBSCRIBED" || closed || version !== connectVersion)
            return;
          track(ch);
        });
        channel = ch;
        resolved = current;
      } catch {
        // The resolver denies a revoked member. Presence is advisory, so the
        // durable APIs remain the fallback without retrying a dead scope.
      }
    })();
  };

  const leave = () => {
    if (!channel) return;
    const previous = channel;
    channel = null;
    tracked = null;
    // Untrack first so other clients remove the avatar immediately instead
    // of waiting for the Presence session to expire.
    void previous.untrack();
    void supabase.removeChannel(previous);
  };

  const reconnect = () => {
    if (closed) return;
    connectVersion += 1;
    leave();
    connect();
  };

  const onVisibility = () => {
    away = document.hidden;
    retrack();
  };

  const destroy = () => {
    if (closed) return;
    closed = true;
    connectVersion += 1;
    lingerTimer = null;
    stopRekey();
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    forget();
    leave();
  };

  const stopRekey = watchRealtimeTopic(supabase, topic,
    () => ({ resolved, channel, version: connectVersion }), reconnect);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
  connect();

  return {
    join: (user, lingerMs) => {
      if (lingerTimer) {
        clearTimeout(lingerTimer);
        lingerTimer = null;
      }
      users.add(user);
      linger = Math.max(linger, lingerMs);
      retrack();
      // A surface that mounts later starts from what is already known.
      if (people.length > 0) user.onPeople?.(people);
      if (pages.size > 0) user.onPages?.(pages);
      return {
        setPage: (pageId) => {
          if (!users.has(user)) return;
          user.pageId = pageId;
          retrack();
        },
        close: () => {
          if (!users.delete(user)) return;
          if (users.size > 0) {
            retrack();
            return;
          }
          if (linger > 0) lingerTimer = setTimeout(destroy, linger);
          else destroy();
        },
      };
    },
  };
}

/**
 * Use the project's presence channel, joining it when this is its first user.
 *
 * `onPeople` receives the other accounts with a visible tab on the project;
 * `onPages` the other accounts per open page. Neither ever contains the
 * current account, including its other tabs, and both report one entry per
 * account whatever its number of tabs.
 *
 * `lingerMs` keeps the channel joined for that long after its last user left,
 * so moving between two project surfaces does not make the avatar blink on
 * everyone else's screen. Without it the channel is left at once.
 */
export function openProjectPresence({
  projectId,
  userId,
  pageId = null,
  onPeople,
  onPages,
  lingerMs = 0,
  client,
}: {
  projectId: string;
  userId: string;
  pageId?: string | null;
  onPeople?: (people: readonly string[]) => void;
  onPages?: (pages: PagePresenceMap) => void;
  lingerMs?: number;
  client?: PresenceClient;
}): ProjectPresenceHandle {
  const supabase = (client ?? getSupabase()) as PresenceClient;
  let byScope = connections.get(supabase);
  if (!byScope) {
    byScope = new Map();
    connections.set(supabase, byScope);
  }
  const scope = `${projectId}:${userId}`;
  let connection = byScope.get(scope);
  if (!connection) {
    const owner = byScope;
    connection = createConnection(supabase, projectId, userId, () => owner.delete(scope));
    owner.set(scope, connection);
  }
  return connection.join({ pageId, onPeople, onPages }, lingerMs);
}
