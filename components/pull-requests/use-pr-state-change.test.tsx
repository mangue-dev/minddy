// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePrStateChange } from "./use-pr-state-change";

const state = vi.hoisted(() => ({ post: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", () => ({ toast: state.toast }));
vi.mock("@/lib/agent-api", () => ({ postPrAction: state.post }));

const optimistic = vi.fn();
const rollback = vi.fn();
const confirmed = vi.fn();
const refetchList = vi.fn();
let hook: ReturnType<typeof usePrStateChange>;
let root: Root;
let host: HTMLDivElement;

function Probe() {
  hook = usePrStateChange({
    onOptimisticStateChange: (...args) => { optimistic(...args); return rollback; },
    onStateChange: confirmed,
    onRefetchList: refetchList,
  });
  return null;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  state.post.mockImplementation(async (_prId: string, request: { action: string }) => ({ ok: true, pr_state: request.action === "close" ? "closed" : "open" }));
  host = document.createElement("div");
  root = createRoot(host);
  act(() => root.render(createElement(Probe)));
});
afterEach(() => { act(() => root.unmount()); vi.unstubAllGlobals(); });

describe("usePrStateChange", () => {
  it.each([
    [["close"], "closed", "closedToast"],
    [["ready_for_review"], "open", "readyForReviewToast"],
    [["convert_to_draft"], "draft", "convertedToDraftToast"],
    [["reopen"], "open", "reopenedToast"],
  ] as const)("runs %j: optimistic %s then the %s toast", async (actions, optimisticState, toastKey) => {
    await act(async () => hook.change({ prId: "pr-1", actions: [...actions], draft: false }));
    expect(optimistic).toHaveBeenCalledWith("pr-1", optimisticState);
    expect(state.toast.success).toHaveBeenCalledWith(toastKey);
    expect(confirmed).toHaveBeenCalledOnce();
    expect(rollback).not.toHaveBeenCalled();
    expect(refetchList).toHaveBeenCalledOnce();
    expect(hook.acting).toBeNull();
  });

  it("shows a merge as merged only once the forge confirms it", async () => {
    let answer!: (value: { ok: true; pr_state: "merged" }) => void;
    state.post.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
    let running!: Promise<void>;
    act(() => { running = hook.change({ prId: "pr-1", actions: ["merge"], draft: false }); });
    expect(hook.acting).toBe("merge");
    expect(optimistic).not.toHaveBeenCalled();
    await act(async () => { answer({ ok: true, pr_state: "merged" }); await running; });
    expect(optimistic).toHaveBeenCalledWith("pr-1", "merged");
    expect(confirmed).toHaveBeenCalledWith("pr-1", "merged");
    expect(state.toast.success).toHaveBeenCalledWith("mergedToast");
    expect(hook.acting).toBeNull();
  });

  it("leaves the state untouched when the forge refuses a merge", async () => {
    state.post.mockRejectedValue(new Error("Branch protected"));
    await act(async () => hook.change({ prId: "pr-1", actions: ["merge"], draft: false }));
    expect(optimistic).not.toHaveBeenCalled();
    expect(confirmed).not.toHaveBeenCalled();
    expect(state.toast.error).toHaveBeenCalledWith("Branch protected");
  });

  it("a reopen keeps the draft flag in the optimistic state", async () => {
    await act(async () => hook.change({ prId: "pr-1", actions: ["reopen"], draft: true }));
    expect(optimistic).toHaveBeenCalledWith("pr-1", "draft");
  });

  it("chains the following actions and reports the last answer", async () => {
    state.post.mockImplementation(async (_prId: string, request: { action: string }) => ({ ok: true, pr_state: request.action === "reopen" ? "closed" : "open" }));
    await act(async () => hook.change({ prId: "pr-1", actions: ["reopen", "ready_for_review"], draft: true }));
    expect(state.post.mock.calls).toEqual([["pr-1", { action: "reopen" }], ["pr-1", { action: "ready_for_review" }]]);
    expect(optimistic).toHaveBeenCalledWith("pr-1", "open");
    expect(confirmed).toHaveBeenCalledWith("pr-1", "open");
    expect(state.toast.success).toHaveBeenCalledWith("readyForReviewToast");
  });

  it("sends the commit choices with a merge only", async () => {
    await act(async () => hook.change({ prId: "pr-1", actions: ["merge"], draft: false, merge: { method: "squash", commitTitle: "T", commitMessage: "B" } }));
    expect(state.post).toHaveBeenCalledWith("pr-1", { action: "merge", method: "squash", commitTitle: "T", commitMessage: "B" });
  });

  it("rolls back, shows the error and still refetches when the forge refuses", async () => {
    state.post.mockRejectedValue(new Error("Branch protected"));
    const afterSettled = vi.fn(async () => {});
    await act(async () => hook.change({ prId: "pr-1", actions: ["close"], draft: false }, afterSettled));
    expect(rollback).toHaveBeenCalledOnce();
    expect(confirmed).not.toHaveBeenCalled();
    expect(state.toast.error).toHaveBeenCalledWith("Branch protected");
    expect(state.toast.success).not.toHaveBeenCalled();
    expect(refetchList).toHaveBeenCalledOnce();
    expect(afterSettled).toHaveBeenCalledOnce();
    expect(hook.acting).toBeNull();
  });

  it("refuses a second change while one is running", async () => {
    let finish!: (value: unknown) => void;
    state.post.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    let first!: Promise<void>;
    await act(async () => { first = hook.change({ prId: "pr-1", actions: ["close"], draft: false }); });
    expect(hook.acting).toBe("close");
    await act(async () => hook.change({ prId: "pr-2", actions: ["close"], draft: false }));
    expect(state.post).toHaveBeenCalledOnce();
    await act(async () => { finish({ ok: true, pr_state: "closed" }); await first; });
    expect(hook.acting).toBeNull();
  });
});
