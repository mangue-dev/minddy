import { beforeEach, describe, expect, it, vi } from "vitest";

const trackEvent = vi.fn();
vi.mock("./analytics", () => ({ trackEvent: (...args: unknown[]) => trackEvent(...args) }));

const { actOnPullRequestApi, submitPullRequestReviewApi } = await import("./agent-api");

beforeEach(() => {
  trackEvent.mockClear();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, pr_state: "open" }), { status: 200 })));
});

describe("pull request analytics", () => {
  it.each([
    ["merge", "pr_merged"],
    ["close", "pr_closed"],
    ["reopen", "pr_reopened"],
  ] as const)("%s sends %s and never a review event", async (action, event) => {
    await actOnPullRequestApi("pr-1", action);
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith(event);
  });

  it("sends no event for a draft toggle", async () => {
    await actOnPullRequestApi("pr-1", "convert_to_draft");
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("sends pr_review_submitted for a review only", async () => {
    await submitPullRequestReviewApi("pr-1", { verdict: "approve", message: "" });
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith("pr_review_submitted", { verdict: "approve" });
  });
});
