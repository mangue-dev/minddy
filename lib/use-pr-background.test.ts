// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { PrBackgroundSync } from "./use-pr-background";
import { ApiError } from "./agent-api";
import { allPullRequestsQueryKey } from "./use-pull-request-queries";

vi.mock("./supabase", () => ({ getSupabase: () => ({ auth: {
  getSession: async () => ({ data: { session: { user: { id: "owner" } } }, error: null }),
} }) }));
const live = vi.hoisted(() => vi.fn());
vi.mock("./use-pr-live", () => ({ usePrLive: live }));
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); live.mockClear(); focusManager.setFocused(undefined); });

async function setup() {
  vi.useFakeTimers(); focusManager.setFocused(true);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let ids = Array.from({ length: 10 }, (_, i) => `pr-${i}`);
  const fetch = vi.fn<typeof globalThis.fetch>(async (url) => {
    if (String(url).startsWith("/api/pull-requests?")) return Response.json({ pullRequests: ids.map((prId) => ({ prId, pr_state: "open" })) });
    return Response.json({ pr: { headSha: String(url), state: "open" }, files: [] });
  });
  vi.stubGlobal("fetch", fetch);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  await act(async () => {
    root.render(createElement(QueryClientProvider, { client }, createElement(PrBackgroundSync)));
    await vi.advanceTimersByTimeAsync(10);
  });
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  return { client, fetch, setIds: (value: string[]) => { ids = value; },
    close: async () => { await act(() => root.unmount()); client.clear(); } };
}

it("maintains only five recent details and shares foreground/realtime reads", async () => {
  const view = await setup();
  try {
    expect(view.fetch.mock.calls.filter(([url]) => /^\/api\/pull-requests\/[^/?]+$/.test(String(url))).length).toBe(5);
    expect(new Set(live.mock.calls.map(([id]) => id))).toEqual(new Set(Array.from({ length: 5 }, (_, i) => `pr-${i}`)));
    await act(async () => { await view.client.invalidateQueries({ queryKey: ["pull-request", "pr-0"] }); await vi.advanceTimersByTimeAsync(10); });
    expect(view.fetch.mock.calls.filter(([url]) => String(url) === "/api/pull-requests/pr-0").length).toBe(1);
    expect(view.client.getQueryState(["pull-request", "pr-0"])?.isInvalidated).toBe(true);
    view.setIds(["new", "pr-0", "pr-1", "pr-2", "pr-3"]);
    await act(async () => { await view.client.invalidateQueries({ queryKey: allPullRequestsQueryKey() }); await vi.advanceTimersByTimeAsync(10); });
    const old = view.client.getQueryCache().find({ queryKey: ["pull-request", "pr-4"], exact: true });
    expect(old?.getObserversCount()).toBe(0);
    expect(view.client.getQueryCache().find({ queryKey: ["pull-request", "new"], exact: true })?.getObserversCount()).toBe(1);
    const start = view.fetch.mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(60_600); });
    expect(view.fetch.mock.calls.slice(start).some(([url]) => String(url) === "/api/pull-requests/pr-4")).toBe(false);
    expect(view.fetch.mock.calls.slice(start).some(([url]) => String(url) === "/api/pull-requests/new")).toBe(true);
  } finally { await view.close(); }
});

it("respects account Retry-After before any new background forge request", async () => {
  const view = await setup();
  // The list is a database read and keeps its one-minute poll (MIN-729).
  const forgeCalls = () => view.fetch.mock.calls.filter(([url]) => !String(url).startsWith("/api/pull-requests?")).length;
  try {
    const error = new ApiError("Quota exhausted"); error.status = 429; error.retryAt = Date.now() + 120_000;
    await view.client.fetchQuery({ queryKey: ["pr-comments", "other"], queryFn: async () => { throw error; } }).catch(() => {});
    const count = forgeCalls();
    await act(async () => { await vi.advanceTimersByTimeAsync(119_000); });
    expect(forgeCalls()).toBe(count);
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(forgeCalls()).toBeGreaterThan(count);
  } finally { await view.close(); }
});

it("keeps the existing live observers when one recent PR enters the cohort", async () => {
  const view = await setup();
  const removed: string[] = [];
  const stop = view.client.getQueryCache().subscribe((event) => {
    if (event.type === "observerRemoved" && event.query.queryKey[0] === "pull-request") removed.push(String(event.query.queryKey[1]));
  });
  try {
    view.setIds(["new", "pr-0", "pr-1", "pr-2", "pr-3"]);
    await act(async () => { await view.client.invalidateQueries({ queryKey: allPullRequestsQueryKey() }); await vi.advanceTimersByTimeAsync(10); });
    expect(removed).toEqual(["pr-4"]);
  } finally { stop(); await view.close(); }
});

it("keeps the list current through an account pause and prepares a newly arrived PR when it ends (MIN-729)", async () => {
  const view = await setup();
  try {
    view.setIds([]);
    await act(async () => { await view.client.invalidateQueries({ queryKey: allPullRequestsQueryKey() }); await vi.advanceTimersByTimeAsync(10); });
    const error = new ApiError("Quota exhausted"); error.status = 429; error.retryAt = Date.now() + 120_000;
    await view.client.fetchQuery({ queryKey: ["pr-comments", "other"], queryFn: async () => { throw error; } }).catch(() => {});
    // The badge already counts it: the list must show it too, pause or not.
    view.setIds(["new"]);
    await act(async () => { await view.client.invalidateQueries({ queryKey: allPullRequestsQueryKey() }); await vi.advanceTimersByTimeAsync(10); });
    expect(view.client.getQueryData<{ pullRequests: { prId: string }[] }>(allPullRequestsQueryKey())?.pullRequests.map((pr) => pr.prId)).toEqual(["new"]);
    expect(view.client.getQueryCache().find({ queryKey: ["pull-request", "new"], exact: true })?.getObserversCount()).toBe(1);
    expect(view.fetch.mock.calls.some(([url]) => String(url) === "/api/pull-requests/new")).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(121_000); });
    expect(view.fetch.mock.calls.some(([url]) => String(url) === "/api/pull-requests/new")).toBe(true);
  } finally { await view.close(); }
});
