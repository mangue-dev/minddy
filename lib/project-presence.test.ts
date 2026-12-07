import { afterEach, describe, expect, it, vi } from "vitest";

import { openProjectPresence, projectPresenceTopic, type PagePresenceMap, type ProjectPresenceState } from "./project-presence";

/**
 * MIN-1089: one channel per project, shared by every surface that shows who
 * is there. The fake client keeps the callbacks given to `on` and `subscribe`
 * so a Presence sync can be replayed without a socket.
 */
function fakeSupabase() {
  const calls = { channels: [] as string[], tracked: [] as ProjectPresenceState[], untracked: 0, removed: 0 };
  let syncHandler: (() => void) | null = null;
  let state: Record<string, ProjectPresenceState[]> = {};
  const channel = {
    on(_type: string, _filter: unknown, handler: () => void) {
      syncHandler = handler;
      return channel;
    },
    subscribe(cb?: (status: string) => void) {
      cb?.("SUBSCRIBED");
      return channel;
    },
    presenceState: () => state,
    track: async (payload: ProjectPresenceState) => {
      calls.tracked.push(payload);
      return "ok";
    },
    untrack: async () => {
      calls.untracked += 1;
      return "ok";
    },
  };
  const client = {
    realtime: { setAuth: async () => undefined },
    rpc: async (_name: string, args: { p_topic: string }) => ({ data: `${args.p_topic}:v:7`, error: null }),
    channel: (topic: string) => {
      calls.channels.push(topic);
      return channel as never;
    },
    removeChannel: async () => {
      calls.removed += 1;
      return "ok" as never;
    },
  };
  return {
    client: client as never,
    calls,
    emit(next: Record<string, ProjectPresenceState[]>) {
      state = next;
      syncHandler?.();
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("openProjectPresence", () => {
  it("declares the account without a page on the project's presence topic", async () => {
    const supabase = fakeSupabase();
    const handle = openProjectPresence({ projectId: "proj", userId: "me", client: supabase.client });
    await vi.waitFor(() => expect(supabase.calls.tracked).toHaveLength(1));

    expect(supabase.calls.channels).toEqual([`${projectPresenceTopic("proj")}:v:7`]);
    expect(supabase.calls.tracked).toEqual([{ userId: "me" }]);
    handle.close();
  });

  it("reports each other account once, never the current one", async () => {
    const supabase = fakeSupabase();
    let people: readonly string[] = [];
    const handle = openProjectPresence({
      projectId: "proj",
      userId: "me",
      onPeople: (next) => {
        people = next;
      },
      client: supabase.client,
    });
    await vi.waitFor(() => expect(supabase.calls.channels).toHaveLength(1));

    supabase.emit({
      a: [{ userId: "me" }],
      // Two tabs of one account, one of them on a page: a single person.
      b: [{ userId: "ana" }],
      c: [{ userId: "ana", pageId: "page-1" }],
      d: [{ userId: "ben" }],
    });

    expect(people).toEqual(["ana", "ben"]);
    handle.close();
  });

  it("stops counting an account whose every tab is hidden, but keeps its page", async () => {
    const supabase = fakeSupabase();
    let people: readonly string[] = [];
    let pages: PagePresenceMap = new Map();
    const handle = openProjectPresence({
      projectId: "proj",
      userId: "me",
      onPeople: (next) => {
        people = next;
      },
      onPages: (next) => {
        pages = next;
      },
      client: supabase.client,
    });
    await vi.waitFor(() => expect(supabase.calls.channels).toHaveLength(1));

    supabase.emit({
      a: [{ userId: "ana", pageId: "page-1", away: true }],
      b: [{ userId: "ben", away: true }],
      c: [{ userId: "ben" }],
    });

    expect(people).toEqual(["ben"]);
    expect(pages.get("page-1")).toEqual(["ana"]);
    handle.close();
  });

  it("keeps a face at its place while others come and go", async () => {
    const supabase = fakeSupabase();
    const seen: (readonly string[])[] = [];
    const handle = openProjectPresence({
      projectId: "proj",
      userId: "me",
      onPeople: (next) => seen.push(next),
      client: supabase.client,
    });
    await vi.waitFor(() => expect(supabase.calls.channels).toHaveLength(1));

    supabase.emit({ a: [{ userId: "ana" }] });
    supabase.emit({ b: [{ userId: "ben" }], a: [{ userId: "ana" }] });
    // A reordered sync with the same people publishes nothing.
    supabase.emit({ a: [{ userId: "ana" }], b: [{ userId: "ben" }] });
    supabase.emit({ b: [{ userId: "ben" }] });

    expect(seen).toEqual([["ana"], ["ana", "ben"], ["ben"]]);
    handle.close();
  });

  it("shares one channel between surfaces and leaves it with the last one", async () => {
    const supabase = fakeSupabase();
    let late: readonly string[] = [];
    const header = openProjectPresence({ projectId: "proj", userId: "me", client: supabase.client });
    await vi.waitFor(() => expect(supabase.calls.tracked).toHaveLength(1));
    supabase.emit({ a: [{ userId: "ana" }] });

    const page = openProjectPresence({
      projectId: "proj",
      userId: "me",
      pageId: "page-1",
      onPeople: (next) => {
        late = next;
      },
      client: supabase.client,
    });

    expect(supabase.calls.channels).toHaveLength(1);
    // The second surface starts from what the channel already knows.
    expect(late).toEqual(["ana"]);
    expect(supabase.calls.tracked.at(-1)).toEqual({ userId: "me", pageId: "page-1" });

    page.close();
    expect(supabase.calls.removed).toBe(0);
    expect(supabase.calls.tracked.at(-1)).toEqual({ userId: "me" });

    header.close();
    expect(supabase.calls.untracked).toBe(1);
    expect(supabase.calls.removed).toBe(1);
  });

  it("stays joined across a move between two surfaces when asked to linger", async () => {
    const supabase = fakeSupabase();
    const board = openProjectPresence({ projectId: "proj", userId: "me", lingerMs: 2_000, client: supabase.client });
    await vi.waitFor(() => expect(supabase.calls.tracked).toHaveLength(1));
    vi.useFakeTimers();

    board.close();
    vi.advanceTimersByTime(500);
    const triage = openProjectPresence({ projectId: "proj", userId: "me", lingerMs: 2_000, client: supabase.client });
    vi.advanceTimersByTime(5_000);
    expect(supabase.calls.channels).toHaveLength(1);
    expect(supabase.calls.removed).toBe(0);

    triage.close();
    vi.advanceTimersByTime(1_999);
    expect(supabase.calls.removed).toBe(0);
    vi.advanceTimersByTime(1);
    expect(supabase.calls.untracked).toBe(1);
    expect(supabase.calls.removed).toBe(1);
  });
});
