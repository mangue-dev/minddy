// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPullRequestMerge, usePrMergeIntentStore } from "@/lib/pr-merge-intent";
import { PrCardMergeHost } from "./pr-card-merge-host";

const state = vi.hoisted(() => ({
  read: {} as Record<string, unknown>,
  act: vi.fn(() => Promise.resolve({ pr_state: "merged" })),
  toast: { error: vi.fn(), success: vi.fn() },
}));
// With AI, as these suites assume (MIN-851).
vi.mock("@/lib/use-ai-availability", async () =>
  (await import("@/test/ai-available-mock")).aiAvailableModule);

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/components/numo-icon", () => ({ NumoIcon: () => null }));
vi.mock("sonner", () => ({ toast: state.toast }));
vi.mock("@/lib/agent-api", () => ({ postPrAction: state.act }));
vi.mock("@/lib/use-pull-request-queries", () => ({
  usePullRequestQuery: () => state.read,
  usePrCommitsQuery: () => ({ commits: [] }),
}));

const ready = {
  pr: { draft: false, title: "Order history", body: "", number: 7, requestedReviewers: [] },
  provider: "github",
  viewer: { capability: "write" },
  mergePolicy: null,
  readiness: { state: "ready", blockers: [], passed: [], mergeAllowed: true, methods: ["rebase", "squash"], preferredMethod: "squash" },
  readState: "fresh",
};

let root: Root, host: HTMLDivElement;
const render = () => act(() => {
  root.render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(PrCardMergeHost)));
});
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((element) => element.textContent?.trim() === name);

beforeEach(() => {
  vi.clearAllMocks();
  // The dialog's tabs measure themselves; jsdom has no layout.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  sessionStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  usePrMergeIntentStore.setState({ prId: null });
});

describe("merging from a board card", () => {
  it("opens the merge dialog over the page and hands the merge to Numo", async () => {
    state.read = ready;
    requestPullRequestMerge("pr-1");
    await render();
    expect(document.body.textContent).toContain("confirmMergeTitle");
    await act(async () => button("mergeGenerateThenMerge")?.click());
    // The read's preferred method, and the marker the PR page restores its wait from.
    expect(state.act).toHaveBeenCalledWith("pr-1", { action: "merge_with_numo", method: "squash" });
    expect(JSON.parse(sessionStorage.getItem("minddy:numo-merge-pending") ?? "{}").prId).toBe("pr-1");
    expect(state.toast.success).toHaveBeenCalledWith("numoMergeStarted");
    expect(usePrMergeIntentStore.getState().prId).toBeNull();
  });

  it("closes with a message when the fresh read no longer allows the merge", async () => {
    state.read = { ...ready, readiness: { ...ready.readiness, mergeAllowed: false } };
    requestPullRequestMerge("pr-1");
    await render();
    expect(state.toast.error).toHaveBeenCalledWith("mergeNoLongerAllowed");
    expect(usePrMergeIntentStore.getState().prId).toBeNull();
    expect(state.act).not.toHaveBeenCalled();
  });

  it("waits for the fresh read before deciding", async () => {
    state.read = { ...ready, readState: "refreshing" };
    requestPullRequestMerge("pr-1");
    await render();
    expect(state.toast.error).not.toHaveBeenCalled();
    expect(usePrMergeIntentStore.getState().prId).toBe("pr-1");
    expect(button("mergeGenerateThenMerge")?.disabled).toBe(true);
  });
});
