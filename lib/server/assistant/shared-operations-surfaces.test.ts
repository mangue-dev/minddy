import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import type { ToolExtra, ToolResult } from "@/lib/server/mcp/tool-helpers";

/**
 * MIN-1116: the agent operations written once for Numo and the MCP server.
 * Each tool runs through both real surfaces against the same fake database
 * and the output of each surface is frozen in a committed file, so a change
 * to one surface's result shows up in review. The shared cores
 * (`lib/server/agent/*-operations.ts`) must leave every line unchanged.
 */

const PROJECT = "11111111-1111-4111-8111-111111111111";
const OBJECTIVE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_PROJECT_OBJECTIVE = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PAGE = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const ISSUE = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const COMMENT = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const ROUTINE = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const USER = "99999999-9999-4999-8999-999999999999";

type Row = Record<string, unknown>;

const h = vi.hoisted(() => ({
  access: vi.fn(),
  addCommentToObjective: vi.fn(),
  deleteIssueComment: vi.fn(),
  insertAttachments: vi.fn(),
  resolveLinkResource: vi.fn(),
  createRoutine: vi.fn(),
  updateRoutine: vi.fn(),
  deleteRoutine: vi.fn(),
  listRoutinesForUser: vi.fn(),
  tables: {} as Record<string, Row[]>,
  scratchpad: null as Row | null,
}));

function database(): SupabaseClient {
  return {
    from(table: string) {
      if (table === "user_scratchpad") return scratchpadQuery();
      const filters: Array<(row: Row) => boolean> = [];
      const rows = () => (h.tables[table] ?? []).filter((row) => filters.every((f) => f(row)));
      const query = {
        select: () => query,
        eq(column: string, value: unknown) {
          filters.push((row) => row[column] === value);
          return query;
        },
        is(column: string, value: unknown) {
          filters.push((row) => (row[column] ?? null) === value);
          return query;
        },
        not(column: string, _operator: string, value: unknown) {
          filters.push((row) => (row[column] ?? null) !== value);
          return query;
        },
        in(column: string, values: unknown[]) {
          filters.push((row) => values.includes(row[column]));
          return query;
        },
        order: () => query,
        maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
        then(resolve: (value: unknown) => unknown) {
          return Promise.resolve({ data: rows(), error: null }).then(resolve);
        },
      };
      return query;
    },
    rpc: async () => ({ data: [], error: null }),
  } as unknown as SupabaseClient;
}

/** The one-row `user_scratchpad` table with its compare-and-swap on `rev`. */
function scratchpadQuery() {
  let op: "select" | "update" | "insert" = "select";
  let payload: Row = {};
  const eqs: Record<string, unknown> = {};
  const query = {
    select: () => query,
    update(values: Row) { op = "update"; payload = values; return query; },
    insert(values: Row) { op = "insert"; payload = values; return query; },
    eq(column: string, value: unknown) { eqs[column] = value; return query; },
    maybeSingle: async () => {
      if (op === "select") return { data: h.scratchpad, error: null };
      if (op === "update") {
        if (!h.scratchpad || h.scratchpad.rev !== eqs.rev) return { data: null, error: null };
        h.scratchpad = { ...h.scratchpad, ...payload, updated_at: "2026-01-01T00:00:00Z" };
        return { data: h.scratchpad, error: null };
      }
      h.scratchpad = { ...payload, updated_at: "2026-01-01T00:00:00Z" };
      return { data: h.scratchpad, error: null };
    },
  };
  return query;
}

vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => database() }));
vi.mock("@/lib/server/project-access", async (original) => ({
  ...await original<typeof import("@/lib/server/project-access")>(),
  getProjectAccess: h.access,
}));
vi.mock("@/lib/server/issue-reads", async (original) => ({
  ...await original<typeof import("@/lib/server/issue-reads")>(),
  resolveIssueRef: async (_client: unknown, _project: unknown, ref: string) => ({
    issue: { id: ISSUE, identifier: ref },
  }),
}));
vi.mock("@/lib/server/add-comment", async (original) => ({
  ...await original<typeof import("@/lib/server/add-comment")>(),
  addCommentToObjective: h.addCommentToObjective,
}));
vi.mock("@/lib/server/delete-comment", () => ({ deleteIssueComment: h.deleteIssueComment }));
vi.mock("@/lib/server/attachments", async (original) => ({
  ...await original<typeof import("@/lib/server/attachments")>(),
  insertAttachments: h.insertAttachments,
}));
vi.mock("@/lib/server/link-resource", () => ({ resolveLinkResource: h.resolveLinkResource }));
vi.mock("@/lib/server/routines", async (original) => ({
  ...await original<typeof import("@/lib/server/routines")>(),
  createRoutine: h.createRoutine,
  updateRoutine: h.updateRoutine,
  deleteRoutine: h.deleteRoutine,
  listRoutinesForUser: h.listRoutinesForUser,
}));

const { executeTool } = await import("./execute-tool");
const { registerMinddyTools } = await import("@/lib/server/mcp/tools");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) { handlers.set(name, handler); },
} as unknown as McpServer);

async function mcp(name: string, args: Record<string, unknown>) {
  const extra = { http: { authInfo: { extra: { userId: USER } } } } as unknown as ToolExtra;
  const result = await handlers.get(`minddy_${name}`)!(args, extra);
  return { isError: result.isError === true, body: JSON.parse(result.content[0].text) as unknown };
}

async function numo(name: string, args: Record<string, unknown>) {
  const db = database();
  const { result, success } = await executeTool(name, args, {
    mode: turnToolMode({}),
    projectId: null,
    userId: USER,
    supabase: db,
    service: db,
    locale: "en",
  });
  return { success, result };
}

function resetScratchpad() {
  h.scratchpad = { user_id: USER, content: "## Today\n- [ ] first\n- [x] second\n", rev: 3, updated_at: "2026-01-01T00:00:00Z" };
}

const surfaces: Record<string, Record<string, unknown>> = {};

async function both(
  label: string,
  tool: string,
  args: Record<string, unknown>,
  mcpArgs: Record<string, unknown> = args,
  mcpTool = tool,
) {
  // Each surface starts from the same note.
  resetScratchpad();
  const numoOut = await numo(tool, args);
  resetScratchpad();
  const mcpOut = await mcp(mcpTool, mcpArgs);
  (surfaces[label] ??= {}).numo = numoOut;
  surfaces[label].mcp = mcpOut;
  return { numo: numoOut, mcp: mcpOut };
}

beforeEach(() => {
  vi.clearAllMocks();
  h.access.mockResolvedValue({
    project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: USER },
    isOwner: true, isMember: true, role: "owner", canWrite: true, canComment: true,
  });
  h.tables = {
    objectives: [
      { id: OBJECTIVE, project_id: PROJECT, name: "Release", description: "Ship it", status: "planned",
        lead_user_id: null, target_date: null, color: "blue", created_at: "1" },
      { id: OTHER_PROJECT_OBJECTIVE, project_id: "other", name: "Elsewhere", description: null, status: "planned",
        lead_user_id: null, target_date: null, color: "red", created_at: "2" },
    ],
    attachments: [
      { id: "att-1", project_id: PROJECT, objective_id: OBJECTIVE, comment_id: null, kind: "link",
        url: "https://example.com", page_id: null, file_name: "Spec", mime_type: null, size_bytes: null, page: null },
    ],
    pages: [
      { id: PAGE, project_id: PROJECT, title: "Roadmap page", encrypted_content: null, encryption_version: 0, deleted_at: null },
    ],
    issues: [{ id: ISSUE, project_id: PROJECT, deleted_at: null }],
    comments: [
      { id: COMMENT, issue_id: ISSUE, objective_id: null, author_id: USER },
    ],
    integrations: [
      { id: "integration-1", project_id: PROJECT, name: "App", kind: "issues", objective_id: null,
        key_prefix: "mk_abc", created_at: "2026-01-01", last_used_at: null, revoked_at: null,
        webhook_url: "https://example.com/hook", webhook_events: ["issue.created"], webhook_scope: "all",
        webhook_last_status: "ok", webhook_last_at: "2026-01-02" },
      { id: "integration-0", project_id: PROJECT, name: "Plain", kind: "feedback", objective_id: null,
        key_prefix: "mk_def", created_at: "2026-01-03", last_used_at: null, revoked_at: "2026-01-04",
        webhook_url: null, webhook_events: null, webhook_scope: null, webhook_last_status: null, webhook_last_at: null },
    ],
  };
  h.addCommentToObjective.mockResolvedValue({ ok: true, comment: { id: "comment-9", body: "Hello" } });
  h.deleteIssueComment.mockResolvedValue({ ok: true, commentId: COMMENT, issueId: ISSUE, isThreadRoot: true });
  h.insertAttachments.mockImplementation(async (_db: unknown, input: { resources: Row[]; commentId: string | null }) =>
    input.resources.map((resource) => ({
      id: "resource-1", kind: resource.kind, page_id: resource.page_id ?? null, url: resource.url ?? null,
      file_name: resource.file_name ?? "Link title", comment_id: input.commentId,
    })));
  h.resolveLinkResource.mockResolvedValue({ kind: "link", url: "https://example.com/a", file_name: "Example" });
});

describe("agent operations on both surfaces", () => {
  it("add_objective_comment", async () => {
    const ok = await both("add_objective_comment: success", "add_objective_comment",
      { project_id: PROJECT, objective_id: OBJECTIVE, body: "Hello" });
    expect(ok.numo.success).toBe(true);
    expect(ok.mcp.isError).toBe(false);
    const missing = await both("add_objective_comment: other project's objective", "add_objective_comment",
      { project_id: PROJECT, objective_id: OTHER_PROJECT_OBJECTIVE, body: "Hello" });
    expect(missing.numo.success).toBe(false);
    expect(missing.mcp.isError).toBe(true);
    h.addCommentToObjective.mockResolvedValueOnce({ ok: false, status: 400, errorKey: "bodyRequired" });
    h.addCommentToObjective.mockResolvedValueOnce({ ok: false, status: 400, errorKey: "bodyRequired" });
    await both("add_objective_comment: core refusal", "add_objective_comment",
      { project_id: PROJECT, objective_id: OBJECTIVE, body: "Hello" });
    h.access.mockResolvedValue({
      project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: "owner" },
      isOwner: false, isMember: true, role: "reader", canWrite: false, canComment: false,
    });
    await both("add_objective_comment: reader without comment access", "add_objective_comment",
      { project_id: PROJECT, objective_id: OBJECTIVE, body: "Hello" });
  });

  it("list_objectives", async () => {
    const result = await both("list_objectives: with resources", "list_objectives", { project_id: PROJECT });
    expect(result.numo.success).toBe(true);
    expect(result.mcp.isError).toBe(false);
  });

  it("list_integrations", async () => {
    const result = await both("list_integrations: owner", "list_integrations", { project_id: PROJECT });
    expect(result.numo.success).toBe(true);
    h.access.mockResolvedValue({
      project: { id: PROJECT, key: "MIN", name: "minddy", owner_id: "owner" },
      isOwner: false, isMember: true, role: "reader", canWrite: false, canComment: true,
    });
    await both("list_integrations: reader", "list_integrations", { project_id: PROJECT });
  });

  it("add_resource", async () => {
    await both("add_resource: page on an issue", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, page_id: PAGE },
      { project_id: PROJECT, issue: "MIN-1", page_id: PAGE });
    // Numo only: an objective parent.
    surfaces["add_resource: objective parent (Numo only)"] = {
      numo: await numo("add_resource", { project_id: PROJECT, objective_id: OBJECTIVE, page_id: PAGE }),
    };
    await both("add_resource: link on an issue comment", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, url: "https://example.com/a", comment_id: COMMENT },
      { project_id: PROJECT, issue: "MIN-1", url: "https://example.com/a", comment_id: COMMENT });
    await both("add_resource: unknown page", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, page_id: "99999999-9999-4999-8999-999999999999" },
      { project_id: PROJECT, issue: "MIN-1", page_id: "99999999-9999-4999-8999-999999999999" });
    const { FaviconError } = await import("@/lib/server/favicon");
    h.resolveLinkResource.mockRejectedValue(new FaviconError("notFound"));
    await both("add_resource: unreachable link", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, url: "https://nowhere.test" },
      { project_id: PROJECT, issue: "MIN-1", url: "https://nowhere.test" });
    await both("add_resource: comment of someone else", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, page_id: PAGE, comment_id: "99999999-9999-4999-8999-999999999998" },
      { project_id: PROJECT, issue: "MIN-1", page_id: PAGE, comment_id: "99999999-9999-4999-8999-999999999998" });
    h.insertAttachments.mockRejectedValue(new Error("insert failed"));
    await both("add_resource: insert fails", "add_resource",
      { project_id: PROJECT, issue_id: ISSUE, page_id: PAGE },
      { project_id: PROJECT, issue: "MIN-1", page_id: PAGE });
  });

  it("delete_comment", async () => {
    await both("delete_comment: success", "delete_comment",
      { project_id: PROJECT, issue_id: ISSUE, comment_id: COMMENT },
      { project_id: PROJECT, issue: "MIN-1", comment_id: COMMENT });
    for (const error of ["notFound", "notIssueComment", "notAuthor", "notAllowed", "databaseError"]) {
      h.deleteIssueComment.mockResolvedValue({ ok: false, error });
      await both(`delete_comment: ${error}`, "delete_comment",
        { project_id: PROJECT, issue_id: ISSUE, comment_id: COMMENT },
        { project_id: PROJECT, issue: "MIN-1", comment_id: COMMENT });
    }
  });

  it("scratchpad tools", async () => {
    await both("set_scratchpad: with expected_rev", "set_scratchpad",
      { content: "## New\n- [ ] one\n", expected_rev: 3 });
    await both("set_scratchpad: stale expected_rev", "set_scratchpad",
      { content: "## New\n", expected_rev: 1 });
    await both("set_scratchpad: unconditional", "set_scratchpad", { content: "- [ ] only\n" });
    await both("add_scratchpad_tasks: end of the note", "add_scratchpad_tasks",
      { tasks: [{ text: "third" }, { text: "child", state: "in_progress", depth: 1 }] });
    await both("add_scratchpad_tasks: under a section", "add_scratchpad_tasks",
      { tasks: [{ text: "under today" }], section: "Today" });
    await both("add_scratchpad_tasks: unknown section", "add_scratchpad_tasks",
      { tasks: [{ text: "lost" }], section: "Nowhere" });
    await both("update_scratchpad_tasks: flip states", "update_scratchpad_tasks",
      { tasks: [{ task_index: 0, state: "completed" }], expected_rev: 3 },
      { tasks: [{ task_index: 0, state: "completed" }], expected_rev: 3 }, "update_scratchpad_task");
    await both("update_scratchpad_tasks: stale rev", "update_scratchpad_tasks",
      { tasks: [{ task_index: 0, state: "completed" }], expected_rev: 1 },
      { tasks: [{ task_index: 0, state: "completed" }], expected_rev: 1 }, "update_scratchpad_task");
    await both("update_scratchpad_tasks: out of range", "update_scratchpad_tasks",
      { tasks: [{ task_index: 9, state: "completed" }] },
      { tasks: [{ task_index: 9, state: "completed" }] }, "update_scratchpad_task");
    await both("edit_scratchpad_text: reword", "edit_scratchpad_text",
      { old_string: "first", new_string: "primary" });
    await both("edit_scratchpad_text: no match", "edit_scratchpad_text",
      { old_string: "absent", new_string: "x" });
  });

  it("routines", async () => {
    const routine = {
      id: ROUTINE, project_id: PROJECT, title: "Review", prompt: "Review the board", trigger: { type: "schedule" },
      timezone: "Europe/Paris", frequency: "daily", hour: 8, minute: 0, weekdays: [], days_of_month: [],
      max_spend_percent: 15, enabled: true, next_run_at: "2026-01-02T07:00:00Z", last_run_at: null, last_error: null,
    };
    h.createRoutine.mockResolvedValue({ ok: true, routine });
    h.updateRoutine.mockResolvedValue({ ok: true, routine });
    h.listRoutinesForUser.mockResolvedValue([routine, { ...routine, id: "other", project_id: "other" }]);
    h.deleteRoutine.mockResolvedValue({ ok: true });
    await both("list_routines", "list_routines", { project_id: PROJECT });
    await both("create_routine: success", "create_routine",
      { project_id: PROJECT, prompt: "Review the board", frequency: "daily", hour: 8, timezone: "Europe/Paris" });
    await both("update_routine: success", "update_routine",
      { project_id: PROJECT, routine_id: ROUTINE, enabled: false });
    for (const errorKey of ["ownerOnly", "routineNotFound", "unknownTimezone", "invalidSchedule", "databaseError"]) {
      h.createRoutine.mockResolvedValue({ ok: false, errorKey });
      h.updateRoutine.mockResolvedValue({ ok: false, errorKey });
      await both(`create_routine: ${errorKey}`, "create_routine",
        { project_id: PROJECT, prompt: "x", timezone: "Europe/Paris" });
      await both(`update_routine: ${errorKey}`, "update_routine",
        { project_id: PROJECT, routine_id: ROUTINE, prompt: "x" });
    }
    // Numo has no delete tool: a routine is trashed through trash_item.
    surfaces["delete_routine: success (MCP only)"] = {
      mcp: await mcp("delete_routine", { project_id: PROJECT, routine_id: ROUTINE }),
    };
    h.deleteRoutine.mockResolvedValue({ ok: false, errorKey: "routineNotFound" });
    surfaces["delete_routine: not found (MCP only)"] = {
      mcp: await mcp("delete_routine", { project_id: PROJECT, routine_id: ROUTINE }),
    };
  });

  it("freezes every result", async () => {
    // Runs last: the file holds what the cases above recorded.
    const sorted = Object.fromEntries(Object.entries(surfaces).sort(([a], [b]) => a.localeCompare(b)));
    await expect(`${JSON.stringify(sorted, null, 2)}\n`)
      .toMatchFileSnapshot("./__snapshots__/shared-operations-surfaces.json");
  });
});
