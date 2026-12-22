import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { executeTool, type ToolContext } from "./execute-tool";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";

/**
 * MIN-1106 — a review asked from the forge runs on the project owner's
 * account for someone else, so its turn reads the project it was asked in and
 * nothing else. The refusal comes before any tool runs.
 */

const PINNED = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const REFUSAL = "This review can only read the project it was asked in";

const h = vi.hoisted(() => ({ getProjectAccess: vi.fn() }));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: h.getProjectAccess,
}));

function context(): ToolContext {
  return {
    projectId: PINNED,
    mode: turnToolMode({ triggerSource: "mention", readOnlyProject: true, projectId: PINNED }),
    userId: "owner",
    supabase: {} as SupabaseClient,
    service: {} as SupabaseClient,
    locale: "en",
  };
}

const errorOf = (execution: { result: unknown }) =>
  String((execution.result as { error?: unknown }).error ?? "");

beforeEach(() => {
  vi.clearAllMocks();
  h.getProjectAccess.mockResolvedValue(null);
});

describe("a turn pinned to one project", () => {
  it("refuses writes, even in that project", async () => {
    const result = await executeTool("create_issue", { project_id: PINNED, title: "x" }, context());
    expect(errorOf(result)).toContain(REFUSAL);
    expect(h.getProjectAccess).not.toHaveBeenCalled();
  });

  it("refuses the account's personal reads", async () => {
    expect(errorOf(await executeTool("list_projects", {}, context()))).toContain(REFUSAL);
  });

  it("refuses reads of another project", async () => {
    const result = await executeTool("list_issues", { project_id: OTHER }, context());
    expect(errorOf(result)).toContain(REFUSAL);
    expect(h.getProjectAccess).not.toHaveBeenCalled();
  });

  it("refuses the members' agent conversations, even in that project (MIN-1253)", async () => {
    for (const tool of ["list_agent_conversations", "read_agent_conversation"]) {
      const result = await executeTool(tool, { project_id: PINNED, conversation_id: OTHER }, context());
      expect(errorOf(result)).toContain("only the project's members see");
    }
    expect(h.getProjectAccess).not.toHaveBeenCalled();
  });

  it("lets a read of its own project through, aimed at it", async () => {
    const result = await executeTool("list_issues", {}, context());
    expect(errorOf(result)).not.toContain(REFUSAL);
  });
});

describe("a mention on a pull request from the app (MIN-1253)", () => {
  it("refuses the members' agent conversations: its reply is posted on the forge", async () => {
    const mention: ToolContext = {
      ...context(),
      mode: turnToolMode({ triggerSource: "mention", repliesOnForge: true, projectId: PINNED }),
    };
    for (const tool of ["list_agent_conversations", "read_agent_conversation"]) {
      const result = await executeTool(tool, { project_id: PINNED, conversation_id: OTHER }, mention);
      expect(errorOf(result)).toContain("only the project's members see");
    }
    expect(h.getProjectAccess).not.toHaveBeenCalled();
  });
});

describe("a routine occurrence (MIN-1106)", () => {
  const routine = (): ToolContext => ({ ...context(), mode: turnToolMode({ routineId: "routine-1", projectId: PINNED }) });

  it("never administers, acts on the forge, replies publicly or sets up a connection", async () => {
    for (const [tool, args] of [
      ["invite_member", { project_id: PINNED, email: "a@example.com" }],
      ["update_member_role", { project_id: PINNED, user_id: "u", role: "member" }],
      ["create_routine", { project_id: PINNED }],
      ["merge_pull_request", { project_id: PINNED, pull_request_id: "pr" }],
      ["respond_to_feedback", { project_id: PINNED, feedback_post_id: "f", body: "x" }],
      ["configure_mcp_connection", { preset_id: "p" }],
      ["update_account_settings", {}],
      ["cancel_invitation", { project_id: PINNED, invitation_id: "i" }],
    ] as const) {
      expect(errorOf(await executeTool(tool, { ...args }, routine()))).toContain("A routine cannot do this");
    }
    expect(h.getProjectAccess).not.toHaveBeenCalled();
  });

  it("calls the owner's connections only when the owner started it (MIN-1172)", async () => {
    const triggered: ToolContext = {
      ...context(),
      mode: turnToolMode({ routineId: "routine-1", projectId: PINNED, routineOrigin: "event" }),
    };
    for (const tool of ["call_mcp_tool", "list_mcp_tools"]) {
      expect(errorOf(await executeTool(tool, { connection_id: "c", tool: "t" }, triggered)))
        .toContain("triggered by an event");
    }
  });

  it("keeps organizing work", async () => {
    const result = await executeTool("list_issues", { project_id: PINNED }, routine());
    expect(errorOf(result)).not.toContain("A routine cannot do this");
  });
});
