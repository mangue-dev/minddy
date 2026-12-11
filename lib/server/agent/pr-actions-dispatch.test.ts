import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PR_ACTIONS } from "@/lib/pull-request-contract";

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  state: vi.fn(),
  maintenance: vi.fn(),
  review: vi.fn(),
  aiMerge: vi.fn(),
  link: vi.fn(),
  unlink: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./pr-access", () => ({ authorizePrRequest: mocks.authorize }));
vi.mock("./pr-state-actions", () => ({ prStateActionResponse: mocks.state, prAiMergeResponse: mocks.aiMerge }));
vi.mock("./pr-maintenance", () => ({ prMaintenanceActionResponse: mocks.maintenance }));
vi.mock("./pr-reviews", () => ({ prReviewResponse: mocks.review }));
vi.mock("./pr-linking", () => ({ prLinkIssueResponse: mocks.link, prUnlinkIssueResponse: mocks.unlink }));

const { prActionResponse } = await import("./pr-actions");

const scope = { pr: { id: "pr-1" } };
const supabase = { from: vi.fn() };
const post = (body: unknown) =>
  new NextRequest("http://localhost/api/pull-requests/pr-1", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({ ok: true, scope, supabase, userId: "user-1" });
  for (const handler of [mocks.state, mocks.maintenance, mocks.review, mocks.aiMerge, mocks.link, mocks.unlink]) {
    handler.mockImplementation(async () => NextResponse.json({ ok: true, handled: true }));
  }
});

describe("POST /api/pull-requests/[prId] dispatch", () => {
  it("dispatches every public action to its domain handler with the raw body, after a write authorization", async () => {
    const calls: Record<string, () => unknown[]> = {
      state: () => mocks.state.mock.calls.at(-1)!,
      maintenance: () => mocks.maintenance.mock.calls.at(-1)!,
    };
    const stateActions = ["merge", "close", "reopen", "ready_for_review", "convert_to_draft"];
    const maintenanceActions = ["update_branch", "rerun_check", "update_title", "update_body", "enable_auto_merge", "disable_auto_merge"];
    for (const action of PR_ACTIONS) {
      const body = { action, method: "squash", title: "T", issueId: "i-1" };
      const response = await prActionResponse(post(body), "pr-1");
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, handled: true });
      expect(mocks.authorize).toHaveBeenLastCalledWith(expect.anything(), "pr-1", "write");
      if (stateActions.includes(action)) expect(calls.state()).toEqual([scope, action, body, "user-1"]);
      else if (maintenanceActions.includes(action)) expect(calls.maintenance()).toEqual([scope, action, body]);
      else if (action === "review") expect(mocks.review).toHaveBeenLastCalledWith(scope, body, "user-1");
      else if (action === "merge_with_numo") expect(mocks.aiMerge).toHaveBeenLastCalledWith(scope, body, "user-1");
      else if (action === "link_issue") expect(mocks.link).toHaveBeenLastCalledWith(scope, supabase, body, "user-1");
      else expect(mocks.unlink).toHaveBeenLastCalledWith(scope, supabase, body, "user-1");
    }
  });

  it("refuses a malformed or unknown body before any authorization", async () => {
    for (const [body, error] of [["not json", "Invalid JSON"], ["null", "Invalid JSON"], [{ action: "explode" }, "Invalid action"], [{}, "Invalid action"]] as const) {
      const response = await prActionResponse(post(body), "pr-1");
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error });
    }
    expect(mocks.authorize).not.toHaveBeenCalled();
  });

  it("returns the authorization refusal untouched", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) });
    const response = await prActionResponse(post({ action: "close" }), "pr-1");
    expect(response.status).toBe(403);
    expect(mocks.state).not.toHaveBeenCalled();
  });
});
