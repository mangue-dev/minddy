import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerMinddyTools } from "./tools";
import type { ToolExtra, ToolResult } from "./tool-helpers";

const { getIssue, getUserById, listPullRequestsForIssues, readIssueEvents } = vi.hoisted(() => ({
  getUserById: vi.fn(),
  getIssue: vi.fn(),
  listPullRequestsForIssues: vi.fn(),
  readIssueEvents: vi.fn(),
}));
vi.mock("@/lib/server/issue-reads", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/issue-reads")>()),
  getIssue,
}));
vi.mock("@/lib/server/agent/pull-requests", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/agent/pull-requests")>()),
  listPullRequestsForIssues,
}));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({
  auth: { admin: { getUserById } },
  from: () => ({ select: () => ({ in: async () => ({ data: [] }) }) }),
}) }));
vi.mock("@/lib/server/issue-event-store", () => ({ readIssueEvents }));
vi.mock("@/lib/server/auth-users", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/auth-users")>()),
  fetchAuthUsersById: vi.fn(async () => new Map()),
}));
vi.mock("@/lib/server/api-key-actors", () => ({ resolveApiKeyActors: vi.fn(async () => new Map()) }));
vi.mock("./tool-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tool-helpers")>();
  const { withIssueScopeMocks } = await import("@/test/mcp-issue-scope-mocks");
  return withIssueScopeMocks({
    ...actual,
    requireProject: vi.fn(async () => ({
      userId: "user-1",
      keyId: null,
      access: { project: { id: "project-1", key: "MIN" } },
    })),
    resolveIssueRef: vi.fn(async () => ({ issue: { id: "issue-1", identifier: "MIN-42" } })),
  });
});

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

const issue = {
  id: "issue-1",
  project_id: "project-1",
  number: 42,
  title: "Keyboard navigation",
  status: "todo",
  plan: "- [x] a\n- [ ] b",
};

async function read(args: Record<string, unknown> = {}) {
  const result = await handlers.get("minddy_get_issue")!(
    { project_id: "project-1", issue: "MIN-42", ...args },
    {},
  );
  expect(result.isError).not.toBe(true);
  const text = result.content.find((part) => part.type === "text");
  return JSON.parse((text as { text: string }).text) as Record<string, unknown>;
}

beforeEach(() => {
  vi.clearAllMocks();
  getIssue.mockResolvedValue({ issue, comments: [], sub_issues: [], relations: [] });
  getUserById.mockResolvedValue({ data: { user: { user_metadata: {} } }, error: null });
  listPullRequestsForIssues.mockResolvedValue(new Map());
  readIssueEvents.mockResolvedValue({ data: [], error: null });
});

describe("minddy_get_issue brief", () => {
  it("returns no brief unless one is asked for", async () => {
    const result = await read();
    expect(result).not.toHaveProperty("brief");
    expect(listPullRequestsForIssues).not.toHaveBeenCalled();
  });

  it("puts the procedure first, ahead of the issue it applies to", async () => {
    const result = await read({ brief: "implement" });
    expect(Object.keys(result)[0]).toBe("brief");
    expect(result.brief).toContain("Implement this minddy issue.");
    expect(result.brief).toContain("(1/2 tasks done): it is the `plan` field of this result.");
    expect(result.brief).toContain("`min-42-keyboard-navigation` is only a suggested branch name");
    expect(result.issue).toMatchObject({ number: 42 });
  });

  it("continues the open pull request the issue already has", async () => {
    listPullRequestsForIssues.mockResolvedValue(new Map([["issue-1", [{
      number: 12, state: "open", url: "https://example.test/pull/12",
      head_branch: "feature/keys", base_branch: "main",
    }]]]));
    expect((await read({ brief: "implement" })).brief).toContain("continue on its branch");
  });

  it("asks for the pull request when the caller turned it on", async () => {
    const sentence = "opening its pull request yourself";
    expect((await read({ brief: "implement" })).brief).not.toContain(sentence);
    getUserById.mockResolvedValue({ data: { user: { user_metadata: { code_auto_open_pr: true } } }, error: null });
    expect((await read({ brief: "implement" })).brief).toContain(sentence);
    expect(getUserById).toHaveBeenLastCalledWith("user-1");
    expect((await read({ brief: "verify" })).brief).not.toContain(sentence);
  });

  it("still returns the brief when the preference cannot be read", async () => {
    getUserById.mockRejectedValue(new Error("down"));
    expect((await read({ brief: "implement" })).brief).not.toContain("opening its pull request yourself");
  });

  it("reports unknown pull requests instead of failing the read", async () => {
    listPullRequestsForIssues.mockRejectedValue(new Error("down"));
    const result = await read({ brief: "verify" });
    expect(result.brief).toContain("Linked pull request information could not be loaded");
    expect(result.issue).toMatchObject({ number: 42 });
  });
});

describe("minddy_get_issue size", () => {
  const task = `Rework ${"the reader ".repeat(15)}and its callers`;
  const detailed = { ...issue, description: "Why", plan: `Goal.\n\n- [x] ${task}\n- [ ] b` };

  beforeEach(() => {
    getIssue.mockResolvedValue({
      issue: detailed, comments: [{ id: "c1", body: "Hi" }], sub_issues: [], relations: [], code_work: { commit_count: 1 },
    });
    readIssueEvents.mockResolvedValue({
      data: [{ type: "plan_task_completed", field: "plan", from_value: "pending", to_value: task.slice(0, 200) }], error: null,
    });
  });

  it("carries a task's full text once, in the plan", async () => {
    const result = await read();
    expect(JSON.stringify(result).split(task)).toHaveLength(2);
    expect(result.issue).toMatchObject({ plan: detailed.plan, description: "Why" });
    const [first] = result.plan_tasks as { task_index: number; text: string }[];
    expect(first.task_index).toBe(0);
    expect(task.startsWith(first.text.replace("…", ""))).toBe(true);
    expect((result.activity as { to_value: string }[])[0].to_value).toBe(first.text);
    expect(result).not.toHaveProperty("omitted");
  });

  it("returns only the parts asked for, and names the others", async () => {
    const result = await read({ include: ["comments"] });
    expect(result).toMatchObject({
      issue: { number: 42, status: "todo" }, comments: [{ id: "c1" }], plan_progress: { done: 1, total: 2 },
    });
    expect(result.omitted).toEqual(
      ["description", "plan", "plan_tasks", "activity", "sub_issues", "relations", "feedback", "code_work"]);
    for (const key of ["plan_tasks", "activity", "sub_issues", "relations", "code_work"]) {
      expect(result).not.toHaveProperty(key);
    }
    expect(result.issue).not.toHaveProperty("plan");
    expect(result.issue).not.toHaveProperty("description");
    expect(readIssueEvents).not.toHaveBeenCalled();
  });

  it("summarizes sub-issues and the duplicate target, without their texts", async () => {
    const linked = { ...detailed, id: "issue-2", identifier: "MIN-43" };
    getIssue.mockResolvedValue({ issue, comments: [], sub_issues: [linked], relations: [], duplicate_of: linked });
    const summary = {
      id: "issue-2", identifier: "MIN-43", number: 42, title: issue.title, status: "todo", plan_progress: { done: 1, total: 2 },
    };
    const result = await read();
    expect(result.sub_issues).toEqual([summary]);
    expect(result.duplicate_of).toEqual(summary);
  });
});
