import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));

const api = await import("./agent-api");

const fetchMock = vi.fn();
const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, method: init.method, headers: init.headers, body: JSON.parse(String(init.body)) };
};

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true, pr_state: "closed" }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

/**
 * One request body per action of POST /api/pull-requests/[prId]. The route is
 * public, so these bodies are the contract.
 */
describe("pull request action wire", () => {
  it("posts a state change as { action } alone", async () => {
    await api.postPrAction("pr-1", { action: "close" });
    expect(lastCall()).toEqual({
      url: "/api/pull-requests/pr-1", method: "POST",
      headers: { "Content-Type": "application/json" }, body: { action: "close" },
    });
    await api.postPrAction("pr-1", { action: "convert_to_draft" });
    expect(lastCall().body).toEqual({ action: "convert_to_draft" });
  });

  it("posts a merge with its method and commit message", async () => {
    await api.postPrAction("pr-1", { action: "merge", method: "squash", commitTitle: "Title", commitMessage: "Body" });
    expect(lastCall().body).toEqual({ action: "merge", method: "squash", commitTitle: "Title", commitMessage: "Body" });
  });

  it("posts merge_with_numo with a null method when none is chosen", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true, started: true }), { status: 200 }));
    await expect(api.postPrAction("pr-1", { action: "merge_with_numo", method: null })).resolves.toEqual({ ok: true, started: true });
    expect(lastCall().body).toEqual({ action: "merge_with_numo", method: null });
  });

  it("posts each maintenance action with only its own fields", async () => {
    await api.postPrAction("pr-1", { action: "update_branch" });
    expect(lastCall().body).toEqual({ action: "update_branch" });
    await api.postPrAction("pr-1", { action: "update_title", title: "New" });
    expect(lastCall().body).toEqual({ action: "update_title", title: "New" });
    await api.postPrAction("pr-1", { action: "update_body", body: "Text" });
    expect(lastCall().body).toEqual({ action: "update_body", body: "Text" });
    await api.postPrAction("pr-1", { action: "rerun_check", rerunRef: { kind: "github_check_suite", id: 9 } });
    expect(lastCall().body).toEqual({ action: "rerun_check", rerunRef: { kind: "github_check_suite", id: 9 } });
    await api.postPrAction("pr-1", { action: "enable_auto_merge" });
    expect(lastCall().body).toEqual({ action: "enable_auto_merge" });
  });

  it("posts a review, an issue link and an unlink", async () => {
    await api.postPrAction("pr-1", { action: "review", verdict: "approve", message: "ok" });
    expect(lastCall().body).toEqual({ action: "review", verdict: "approve", message: "ok" });
    await api.postPrAction("pr-1", { action: "link_issue", issueId: "i-1" });
    expect(lastCall().body).toEqual({ action: "link_issue", issueId: "i-1" });
    await api.postPrAction("pr-1", { action: "unlink_issue", issueId: "i-1" });
    expect(lastCall().body).toEqual({ action: "unlink_issue", issueId: "i-1" });
  });

  it("raises the route's error message and code on a refusal", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ error: "Branch protected", code: "protected" }), { status: 409 }));
    await expect(api.postPrAction("pr-1", { action: "close" })).rejects.toMatchObject({ message: "Branch protected", code: "protected", status: 409 });
  });
});
