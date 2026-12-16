import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerMinddyTools } from "./tools";
import type { ToolExtra, ToolResult } from "./tool-helpers";

/**
 * MIN-1095: agents labelled issues with category names the project does not
 * have, the response only said which names failed, and Smart Fill then set
 * categories nobody asked for without the response saying so.
 */

const CATEGORIES = [
  { id: "cat-bug", project_id: "project-1", name: "Bug", position: 0 },
  { id: "cat-feature", project_id: "project-1", name: "Feature", position: 1 },
  { id: "cat-design", project_id: "project-1", name: "Design", position: 2 },
];

const { createIssueForProject, setIssueCategories, updateIssueFields } = vi.hoisted(() => ({
  createIssueForProject: vi.fn(),
  setIssueCategories: vi.fn(),
  updateIssueFields: vi.fn(),
}));

vi.mock("@/lib/server/category-store", () => ({
  categoryStore: () => {
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    const query = {
      select: () => query,
      eq: (column: string, value: unknown) => {
        filters.push((row) => row[column] === value);
        return query;
      },
      in: (column: string, values: unknown[]) => {
        filters.push((row) => values.includes(row[column]));
        return query;
      },
      order: () => query,
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({
          data: CATEGORIES.filter((row) => filters.every((keep) => keep(row))),
          error: null,
        }).then(resolve),
    };
    return query;
  },
}));
vi.mock("@/lib/server/issue-store", async (importOriginal) => {
  const query = {
    select: () => query,
    is: () => query,
    eq: () => query,
    not: () => query,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ count: 3, error: null }).then(resolve),
  };
  return {
    ...(await importOriginal<typeof import("@/lib/server/issue-store")>()),
    issueStore: () => query,
  };
});
vi.mock("@/lib/server/create-issue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/create-issue")>()),
  createIssueForProject,
}));
vi.mock("@/lib/server/set-issue-categories", () => ({ setIssueCategories }));
vi.mock("@/lib/server/update-issue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/update-issue")>()),
  updateIssueFields,
}));
vi.mock("@/lib/server/agent/issue-status-sync", () => ({ isDoneByCodeWork: vi.fn(async () => false) }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("./tool-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tool-helpers")>();
  const { withIssueScopeMocks } = await import("@/test/mcp-issue-scope-mocks");
  return withIssueScopeMocks({
    ...actual,
    requireProject: vi.fn(async () => ({
      userId: "user-1",
      keyId: "key-1",
      access: {
        role: "owner",
        project: { id: "project-1", key: "MIN", name: "minddy", created_at: "2026-01-01" },
      },
    })),
    resolveIssueRef: vi.fn(async (_access, ref: string) => {
      const number = /^(?:MIN-)?(\d+)$/.exec(ref)?.[1];
      return number
        ? { issue: { id: `issue-${number}`, identifier: `MIN-${number}` } }
        : { error: actual.fail("issue_not_found", `Issue '${ref}' not found`) };
    }),
  });
});

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

async function call(tool: string, args: Record<string, unknown>) {
  const result = await handlers.get(tool)!({ project_id: "project-1", ...args }, {});
  return JSON.parse(result.content[0].text);
}

/** The core as it behaves: Smart Fill labels an issue created without categories. */
function createdIssue(number: number, input: Record<string, unknown>) {
  const asked = Array.isArray(input.category_ids) ? (input.category_ids as string[]) : [];
  return asked.length
    ? { ok: true, issue: { id: `issue-${number}`, number, title: input.title, category_ids: asked }, smartFilled: [] }
    : {
        ok: true,
        issue: { id: `issue-${number}`, number, title: input.title, category_ids: ["cat-design", "cat-feature"] },
        smartFilled: ["priority", "category_ids"],
      };
}

beforeEach(() => {
  vi.clearAllMocks();
  let next = 100;
  createIssueForProject.mockImplementation(async ({ input }: { input: Record<string, unknown> }) =>
    createdIssue(next++, input),
  );
  setIssueCategories.mockResolvedValue({ ok: true });
  updateIssueFields.mockResolvedValue({ ok: true });
});

describe("minddy_create_issue categories", () => {
  it("accepts a project name in another case", async () => {
    const body = await call("minddy_create_issue", { title: "Crash", category_names: ["bug", " DESIGN "] });
    expect(createIssueForProject).toHaveBeenCalledWith(
      expect.objectContaining({ input: expect.objectContaining({ category_ids: ["cat-bug", "cat-design"] }) }),
    );
    expect(body).not.toHaveProperty("categories_unmatched");
    expect(body).not.toHaveProperty("categories_smart_filled");
  });

  it("returns the project's names, in display order, next to an unknown one", async () => {
    const body = await call("minddy_create_issue", { title: "Crash", category_names: ["Bug", "Git"] });
    expect(body.categories_unmatched).toEqual(["Git"]);
    expect(body.categories_available).toEqual(["Bug", "Feature", "Design"]);
    expect(body.issue.category_ids).toEqual(["cat-bug"]);
  });

  it("says which categories Smart Fill chose when no requested name matched", async () => {
    const body = await call("minddy_create_issue", {
      title: "Link a repository",
      category_names: ["Git", "Code review"],
      sub_issues: [{ title: "Wizard", category_names: ["DX"] }],
    });
    expect(body.categories_unmatched).toEqual(["Git", "Code review", "DX"]);
    expect(body.categories_smart_filled).toEqual([
      { issue: "MIN-100", categories: ["Feature", "Design"] },
      { issue: "MIN-101", categories: ["Feature", "Design"] },
    ]);
  });
});

describe("minddy_update_issues categories", () => {
  it("replaces the set when every name matches", async () => {
    const body = await call("minddy_update_issues", { issues: ["MIN-1"], fields: { category_names: ["design"] } });
    expect(setIssueCategories).toHaveBeenCalledWith(
      expect.objectContaining({ issueId: "issue-1", categoryIds: ["cat-design"] }),
    );
    expect(body).toEqual({ updated: ["MIN-1"], failed: [] });
  });

  it("leaves the issue's categories alone when a name matches nothing", async () => {
    const body = await call("minddy_update_issues", {
      issues: ["MIN-1"],
      fields: { priority: "high", category_names: ["Bug", "Git"] },
    });
    expect(setIssueCategories).not.toHaveBeenCalled();
    expect(updateIssueFields).toHaveBeenCalledWith(expect.objectContaining({ input: { priority: "high" } }));
    expect(body.categories_unmatched).toEqual(["Git"]);
    expect(body.categories_available).toEqual(["Bug", "Feature", "Design"]);
  });
});

describe("minddy_get_project categories", () => {
  it("lists the category names an agent may pass", async () => {
    const body = await call("minddy_get_project", {});
    expect(body.project.categories).toEqual(["Bug", "Feature", "Design"]);
  });
});
