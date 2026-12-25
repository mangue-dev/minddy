import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerMinddyTools } from "./tools";
import type { ToolExtra, ToolResult } from "./tool-helpers";

const { updateIssueFields, stored } = vi.hoisted(() => ({
  updateIssueFields: vi.fn(),
  stored: { plan: "- [ ] first\n- [ ] second\n", updated_at: "2026-12-01T10:00:00Z" },
}));
vi.mock("@/lib/server/update-issue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/update-issue")>()),
  updateIssueFields,
}));
vi.mock("@/lib/server/description-collaboration", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/description-collaboration")>()),
  materializePendingDescription: vi.fn(async () => "unchanged"),
}));
vi.mock("@/lib/server/issue-store", async (importOriginal) => {
  const query: Record<string, unknown> = {};
  query.select = () => query;
  query.is = () => query;
  query.eq = () => query;
  query.maybeSingle = async () => ({ data: { ...stored, description: "" }, error: null });
  return { ...(await importOriginal<typeof import("@/lib/server/issue-store")>()), issueStore: () => query };
});
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("./tool-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tool-helpers")>();
  const { withIssueScopeMocks } = await import("@/test/mcp-issue-scope-mocks");
  return withIssueScopeMocks({
    ...actual,
    requireProject: vi.fn(async () => ({ userId: "user-1", keyId: "key-1", access: { project: { id: "project-1", key: "MIN" } } })),
    resolveIssueRef: vi.fn(async () => ({ issue: { id: "issue-1", identifier: "MIN-1" } })),
  });
});

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

beforeEach(() => {
  vi.clearAllMocks();
  updateIssueFields.mockResolvedValue({ ok: true, issue: { plan: "- [x] first\n- [ ] second\n" } });
});

const flip = (extra: Record<string, unknown> = {}) =>
  handlers.get("minddy_update_plan_task")!(
    { issue: "MIN-1", tasks: [{ task_index: 0, state: "completed" }], ...extra }, {});

describe("minddy_update_plan_task expected_rev", () => {
  it("refuses a call whose revision is not the stored one", async () => {
    const result = await flip({ expected_rev: "2026-12-01T09:00:00Z" });
    expect(result.isError).toBe(true);
    expect(JSON.parse(result.content[0].text).error.code).toBe("conflict");
    expect(updateIssueFields).not.toHaveBeenCalled();
  });

  it("writes when the revision is current, and still writes when it is omitted", async () => {
    for (const extra of [{ expected_rev: stored.updated_at }, {}]) {
      const result = await flip(extra);
      expect(result.isError).not.toBe(true);
      expect(JSON.parse(result.content[0].text)).toMatchObject({ issue: "MIN-1", plan_progress: expect.anything() });
    }
    expect(updateIssueFields).toHaveBeenCalledTimes(2);
    expect(updateIssueFields).toHaveBeenCalledWith(expect.objectContaining({
      input: { plan: "- [x] first\n- [ ] second\n" }, expectedUpdatedAt: stored.updated_at,
    }));
  });
});

describe("what a plan write returns", () => {
  const long = `Rework ${"the reader ".repeat(20)}`.trim();
  const write = async (tool: string, args: Record<string, unknown>, plan: string) => {
    updateIssueFields.mockImplementationOnce(async ({ input }: { input: { plan: string } }) => ({
      ok: true, issue: { plan: input.plan, updated_at: "2026-12-01T10:05:00Z" },
    }));
    const before = stored.plan;
    stored.plan = plan;
    try {
      const result = await handlers.get(tool)!({ issue: "MIN-1", ...args }, {});
      expect(result.isError).not.toBe(true);
      return JSON.parse(result.content[0].text) as {
        plan_tasks: { task_index: number; state: string; text: string }[]; plan_progress: unknown; updated_at: string;
      };
    } finally {
      stored.plan = before;
    }
  };

  it("lists the flipped tasks only, one already in that state included, and the next revision", async () => {
    const result = await write("minddy_update_plan_task", {
      tasks: [{ task_index: 1, state: "completed" }, { task_index: 2, state: "completed" }],
    }, `- [ ] first\n- [ ] ${long}\n- [x] third`);
    expect(result.plan_tasks.map((task) => [task.task_index, task.state])).toEqual([[1, "completed"], [2, "completed"]]);
    expect(long.startsWith(result.plan_tasks[0].text.replace("…", ""))).toBe(true);
    expect(result.plan_tasks[0].text.length).toBeLessThan(long.length);
    expect(result.plan_progress).toEqual({ done: 2, total: 3 });
    expect(result.updated_at).toBe("2026-12-01T10:05:00Z");
  });

  it("lists an appended task and the question it moved", async () => {
    const result = await write("minddy_append_to_plan", { markdown: "- [ ] second" },
      "- [ ] first\n\n## Questions\n\n- [ ] why?");
    expect(result.plan_tasks).toEqual([
      { task_index: 1, state: "pending", text: "second" },
      { task_index: 2, state: "pending", text: "why?", question: true },
    ]);
  });

  it("lists the reworded task, and none for an edit of the prose", async () => {
    const plan = "Goal.\n\n- [ ] first\n- [ ] second";
    const edit = (old_string: string, new_string: string) =>
      write("minddy_edit_issue_text", { field: "plan", old_string, new_string }, plan);
    expect((await edit("second", "last")).plan_tasks).toEqual([{ task_index: 1, state: "pending", text: "last" }]);
    expect((await edit("Goal.", "New goal.")).plan_tasks).toEqual([]);
  });
});
