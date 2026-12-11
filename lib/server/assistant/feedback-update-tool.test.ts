import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import { executeTool, type ToolContext } from "./execute-tool";
import { ASSISTANT_TOOLS } from "./tools";

const { getProjectAccess, getProjectFeedbackPost, updateFeedbackPostFields } = vi.hoisted(() => ({
  getProjectAccess: vi.fn(),
  getProjectFeedbackPost: vi.fn(),
  updateFeedbackPostFields: vi.fn(),
}));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(), getProjectAccess,
}));
vi.mock("@/lib/server/feedback/team-guard", async (original) => ({
  ...await original<typeof import("@/lib/server/feedback/team-guard")>(), getProjectFeedbackPost,
}));
vi.mock("@/lib/server/feedback/posts", async (original) => ({
  ...await original<typeof import("@/lib/server/feedback/posts")>(), updateFeedbackPostFields,
}));

function context(feedbackPostId?: string): ToolContext {
  return {
    mode: turnToolMode({}),
    projectId: "project-1",
    userId: "user-1",
    supabase: {} as SupabaseClient,
    service: {} as SupabaseClient,
    locale: "en",
    feedbackPostId,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getProjectAccess.mockResolvedValue({
    project: { id: "project-1", key: "MIN" }, isOwner: true, isMember: true, role: "owner", canWrite: true, canComment: true,
  });
  getProjectFeedbackPost.mockImplementation(async (_project: string, id: string) =>
    id === "missing" ? null : { id, title: `Post ${id}`, issue_id: id === "linked" ? "issue-1" : null });
  updateFeedbackPostFields.mockImplementation(async ({ postId, input }: { postId: string; input: Record<string, unknown> }) => ({
    ok: true,
    post: { id: postId, title: `Post ${postId}`, status: "open", is_public: true, review_state: "published", ...input },
  }));
});

describe("Numo update_feedback", () => {
  it("is offered with the fields the MCP tool takes", () => {
    const tool = ASSISTANT_TOOLS.find((candidate) => candidate.function.name === "update_feedback")!;
    expect(Object.keys(tool.function.parameters.properties)).toEqual(
      ["feedback_post_id", "feedback_post_ids", "status", "is_public", "review_state"],
    );
  });

  it("decides on a batch through the shared core, attributed to Numo, and reports refusals per post", async () => {
    const result = await executeTool("update_feedback", {
      project_id: "project-1",
      feedback_post_id: "a",
      feedback_post_ids: ["linked", "missing", "a"],
      status: "declined",
    }, context());
    expect(result.success).toBe(false);
    expect(result.result).toMatchObject({
      updated: [{ id: "a", status: "declined" }],
      failed: [
        { feedback_post_id: "linked", error: expect.stringMatching(/linked to an issue/) },
        { feedback_post_id: "missing", error: "Feedback post not found in this project." },
      ],
    });
    expect(updateFeedbackPostFields).toHaveBeenCalledTimes(1);
    expect(updateFeedbackPostFields).toHaveBeenCalledWith(
      expect.objectContaining({ postId: "a", actorId: "user-1", input: { status: "declined" }, viaAssistant: true }),
    );
  });

  it("targets the current post and lets a linked post change its visibility", async () => {
    const result = await executeTool("update_feedback", { project_id: "project-1", is_public: false }, context("linked"));
    expect(result).toMatchObject({ success: true, result: { updated: [{ id: "linked", is_public: false }], failed: [] } });
  });

  it("refuses a call that changes nothing", async () => {
    const result = await executeTool("update_feedback", { project_id: "project-1", feedback_post_id: "a" }, context());
    expect(result.success).toBe(false);
    expect(updateFeedbackPostFields).not.toHaveBeenCalled();
  });
});
