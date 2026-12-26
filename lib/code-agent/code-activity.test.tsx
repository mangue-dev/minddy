// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CODE_ACTIVITY_KEY, MY_CODE_SESSIONS_KEY } from "../query-keys";
import {
  useCodeActivitySignals, useSeeCodeSession, useSeenCodeSessions, useSideChatsAtWork, useUnreadSideChat, type CodeActivitySignals,
} from "./code-activity";
import type { CodeSession, CodeSessionActivity } from "./sessions";

const h = vi.hoisted(() => ({ activity: [] as object[], read: vi.fn(), user: { id: "me" } as { id: string } | null }));
vi.mock("../auth-context", () => ({ useAuthOptional: () => ({ user: h.user }) }));
vi.mock("../code-sessions-api", () => ({ fetchCodeActivity: async () => h.activity, markCodeSessionReadApi: h.read }));

let signals: CodeActivitySignals;
let listed: CodeSession[] | undefined;
let unreadSideChat: CodeSessionActivity | null;
let atWork: ReadonlySet<string>;
const mine = [{ id: "s1", unread: true }, { id: "s2", unread: true }] as CodeSession[];
function Probe() {
  signals = useCodeActivitySignals();
  listed = useSeenCodeSessions(mine);
  atWork = useSideChatsAtWork();
  unreadSideChat = useUnreadSideChat("s1");
  return null;
}
function Chat({ id }: { id: string }) {
  useSeeCodeSession(id);
  return null;
}

let root: ReturnType<typeof createRoot>;
let client: QueryClient;
let visibility: DocumentVisibilityState;
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
const render = async (chat: string | null = null) => {
  await act(async () => root.render(
    <QueryClientProvider client={client}><Probe />{chat ? <Chat id={chat} /> : null}</QueryClientProvider>,
  ));
  await settle();
};
const session = (id: string, status: CodeSessionActivity["status"], unread = false, sideChatOf: string | null = null) =>
  ({ id, status, unread, unreadSince: unread ? "2026-12-17T10:00:00.000Z" : null, sideChatOf });
/** What the realtime bridge does once a session's row changed. */
const change = async (...sessions: CodeSessionActivity[]) => {
  h.activity = sessions;
  await act(async () => client.invalidateQueries({ queryKey: CODE_ACTIVITY_KEY }));
  await settle();
};
const show = async (state: DocumentVisibilityState) => {
  visibility = state;
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  await settle();
};

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  h.activity = [];
  h.user = { id: "me" };
  h.read.mockReset().mockResolvedValue(undefined);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("code activity signals", () => {
  it("works while a turn runs, then points to the conversation unread for the longest", async () => {
    await render();
    expect(signals).toEqual({ busy: false, unreadSessionId: null, awaitsAnswer: false });
    await change(session("s1", "running"));
    expect(signals).toEqual({ busy: true, unreadSessionId: null, awaitsAnswer: false });
    await change(session("s1", "idle", true), session("s2", "waiting_input", true), session("s3", "running"));
    expect(signals).toEqual({ busy: true, unreadSessionId: "s1", awaitsAnswer: false });
    await change(session("s2", "waiting_input", true));
    expect(signals).toEqual({ busy: false, unreadSessionId: "s2", awaitsAnswer: true });
  });

  it("asks nothing for a visitor who is not signed in", async () => {
    h.user = null;
    h.activity = [session("s1", "running")];
    await render();
    expect(signals.busy).toBe(false);
  });
});

describe("a conversation on screen", () => {
  it("is read when it opens, and its next endings as they happen", async () => {
    client.setQueryData(MY_CODE_SESSIONS_KEY, mine);
    h.activity = [session("s1", "idle", true), session("s2", "error", true)];
    await render("s1");
    expect(h.read.mock.calls).toEqual([["s1"]]);
    expect(signals.unreadSessionId).toBe("s2");
    // The lists follow without waiting for the server.
    expect(client.getQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY)?.map(({ unread }) => unread)).toEqual([false, true]);

    await change(session("s1", "running"));
    await change(session("s1", "idle", true));
    expect(h.read).toHaveBeenCalledTimes(2);
    expect(signals.unreadSessionId).toBeNull();
    expect(listed?.map(({ unread }) => unread)).toEqual([false, true]);

    await render(null);
    await change(session("s1", "idle", true));
    expect(signals.unreadSessionId).toBe("s1");
    expect(h.read).toHaveBeenCalledTimes(2);
  });

  it("carries the ending of its side chat, which shows in no list, until that one is read (MIN-1279)", async () => {
    await render("s1");
    await change(session("side", "waiting_input", true, "s1"));
    expect(listed?.map(({ unread }) => unread)).toEqual([true, true]);
    expect(unreadSideChat?.id).toBe("side");
    expect([...atWork]).toEqual(["s1"]);
    await render("side");
    expect(unreadSideChat).toBeNull();
  });

  it("stays unread while the window is hidden, and is read when it is back", async () => {
    await render("s1");
    await show("hidden");
    await change(session("s1", "idle", true));
    expect(signals.unreadSessionId).toBe("s1");
    expect(h.read).not.toHaveBeenCalled();
    await show("visible");
    expect(h.read.mock.calls).toEqual([["s1"]]);
    expect(signals.unreadSessionId).toBeNull();
  });
});
