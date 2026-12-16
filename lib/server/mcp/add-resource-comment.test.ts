import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerMinddyTools } from "./tools";
import type { ToolExtra, ToolResult } from "./tool-helpers";

/**
 * MIN-1106: a comment's attachments show under its author, so only the
 * author may add one. The MCP tool accepted any comment of the issue.
 */

const comment = vi.hoisted(() => ({ row: null as Record<string, unknown> | null }));

vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/comment-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/comment-store")>()),
  commentStore: () => {
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: comment.row }) };
    return query;
  },
}));
vi.mock("./tool-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tool-helpers")>();
  const { withIssueScopeMocks } = await import("@/test/mcp-issue-scope-mocks");
  return withIssueScopeMocks({
    ...actual,
    requireProject: vi.fn(async () => ({ userId: "user-1", keyId: null, access: { project: { id: "project-1", key: "MIN" } } })),
    resolveIssueRef: vi.fn(async (_access, ref: string) => ({ issue: { id: "issue-1", identifier: ref } })),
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
  comment.row = null;
});

describe("minddy_add_resource on a comment", () => {
  it("refuses a comment someone else wrote", async () => {
    comment.row = { id: "comment-1", issue_id: "issue-1", author_id: "user-2" };
    const result = await handlers.get("minddy_add_resource")!({
      project_id: "project-1", issue: "MIN-1", comment_id: "comment-1", url: "https://example.com",
    }, {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("forbidden");
  });
});
