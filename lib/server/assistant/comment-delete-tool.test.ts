import { beforeEach, describe, expect, it, vi } from "vitest";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import type { SupabaseClient } from "@supabase/supabase-js";
import { executeTool, type ToolContext } from "./execute-tool";
import { NUMO_TOOL_POLICY } from "./tool-policy";
import { ASSISTANT_TOOLS } from "./tools";

/**
 * MIN-1049 — Numo deletes a comment through the same core as the MCP
 * (`lib/server/delete-comment.ts`, tested against a fake database in its own
 * suite). Here the core is mocked, to pin what Numo's surface adds: the issue
 * scope, the capability gate and the refusals Numo relays.
 */

const h = vi.hoisted(() => ({
  getProjectAccess: vi.fn(),
  assertIssueInProject: vi.fn(),
  deleteIssueComment: vi.fn(),
}));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: h.getProjectAccess,
}));
vi.mock("@/lib/server/issue-reads", async (original) => ({
  ...await original<typeof import("@/lib/server/issue-reads")>(),
  assertIssueInProject: h.assertIssueInProject,
}));
vi.mock("@/lib/server/delete-comment", () => ({ deleteIssueComment: h.deleteIssueComment }));

function context(): ToolContext {
  return {
    mode: turnToolMode({}),
    projectId: "project-1",
    userId: "user-1",
    supabase: {} as SupabaseClient,
    service: {} as SupabaseClient,
    locale: "en",
  };
}

const access = (canComment: boolean) => ({
  project: { id: "project-1", key: "MIN" },
  isOwner: false,
  isMember: true,
  role: canComment ? "member" : "reader",
  canWrite: canComment,
  canComment,
});

const args = { project_id: "project-1", issue_id: "issue-1", comment_id: "comment-1" };

beforeEach(() => {
  vi.clearAllMocks();
  h.getProjectAccess.mockResolvedValue(access(true));
  h.assertIssueInProject.mockResolvedValue({ ok: true });
  h.deleteIssueComment.mockResolvedValue({
    ok: true, commentId: "comment-1", issueId: "issue-1", isThreadRoot: true,
  });
});

describe("Numo delete_comment", () => {
  it("is a permanent, comment-level write a background turn needs leave for", () => {
    const schema = ASSISTANT_TOOLS.find((tool) => tool.function.name === "delete_comment")!;
    expect(schema.function.parameters.required).toEqual(["issue_id", "comment_id"]);
    expect(NUMO_TOOL_POLICY.delete_comment).toMatchObject({ capability: "comment", sensitive: "delete" });
  });

  it("deletes the user's comment through the shared core", async () => {
    const result = await executeTool("delete_comment", args, context());
    expect(result).toEqual({
      result: { deleted: true, comment_id: "comment-1", was_thread_root: true },
      success: true,
    });
    expect(h.deleteIssueComment).toHaveBeenCalledWith({
      commentId: "comment-1", actorId: "user-1", projectId: "project-1", issueId: "issue-1",
    });
  });

  it("relays the author rule and a missing comment as readable refusals", async () => {
    h.deleteIssueComment.mockResolvedValueOnce({ ok: false, error: "notAuthor" });
    const refused = await executeTool("delete_comment", args, context());
    expect(refused.success).toBe(false);
    expect(JSON.stringify(refused.result)).toContain("Only the comment's author");

    h.deleteIssueComment.mockResolvedValueOnce({ ok: false, error: "notFound" });
    const missing = await executeTool("delete_comment", args, context());
    expect(JSON.stringify(missing.result)).toContain("already be deleted");
  });

  it("stops at the issue scope and the comment capability", async () => {
    h.assertIssueInProject.mockResolvedValueOnce({ ok: false, error: "Issue not found in this project." });
    expect((await executeTool("delete_comment", args, context())).success).toBe(false);

    h.getProjectAccess.mockResolvedValue(access(false));
    expect((await executeTool("delete_comment", args, context())).success).toBe(false);
    expect(h.deleteIssueComment).not.toHaveBeenCalled();
  });
});
