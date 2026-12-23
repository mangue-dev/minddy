import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { runWithProjectLimit } from "./tool-capabilities";
import type { ToolExtra, ToolResult } from "./tool-helpers";

const h = vi.hoisted(() => ({ list: vi.fn(), read: vi.fn() }));

vi.mock("@/lib/server/code-sessions/agent-conversations", () => ({
  AGENT_CONVERSATION_LIST_DEFAULT: 20,
  AGENT_CONVERSATION_LIST_MAX: 50,
  listAgentConversations: h.list,
  readAgentConversation: h.read,
}));
vi.mock("./tool-helpers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./tool-helpers")>()),
  requireUser: () => ({ userId: "member", keyId: null }),
  requireProject: async () => ({ userId: "member", keyId: null, access: { project: { id: "project" } } }),
  requireIssueScope: async () => ({
    userId: "member", keyId: null, access: { project: { id: "issue-project" } }, issue: { id: "issue-id" },
  }),
}));

const { registerAgentConversationTools } = await import("./agent-conversation-tools");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerAgentConversationTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

const call = async (name: string, args: Record<string, unknown>) => {
  const result = await handlers.get(name)!(args, {} as ToolExtra);
  return { isError: result.isError === true, body: JSON.parse(result.content[0].text) };
};

const SESSION = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.clearAllMocks();
  h.list.mockResolvedValue({ conversations: [], has_more: false });
});

describe("MCP agent conversation tools", () => {
  it("lists a project's conversations, or an issue's in the issue's own project", async () => {
    await call("minddy_list_agent_conversations", { project_id: "project", mine: true });
    expect(h.list).toHaveBeenLastCalledWith("member",
      expect.objectContaining({ projectId: "project", issueId: null, mine: true }));
    await call("minddy_list_agent_conversations", { issue: "MIN-7" });
    expect(h.list).toHaveBeenLastCalledWith("member",
      expect.objectContaining({ projectId: "issue-project", issueId: "issue-id" }));
  });

  it("answers not found when there is nothing to read for this person", async () => {
    h.read.mockResolvedValue(null);
    const { isError, body } = await call("minddy_get_agent_conversation", { conversation_id: SESSION });
    expect(isError).toBe(true);
    expect(body.error.code).toBe("conversation_not_found");
  });

  it("keeps a connection limited to one project inside it, and off personal conversations", async () => {
    h.read.mockResolvedValue({ conversation: { id: SESSION }, entries: [], next_before: null });
    await call("minddy_get_agent_conversation", { conversation_id: SESSION });
    expect(h.read.mock.lastCall![1]).toMatchObject({ projectId: undefined, sharedOnly: false });
    await runWithProjectLimit("project", () =>
      call("minddy_get_agent_conversation", { conversation_id: SESSION, before: 12, include_work: true }));
    expect(h.read).toHaveBeenLastCalledWith("member",
      { conversationId: SESSION, projectId: "project", sharedOnly: true, before: 12, includeWork: true });
    await runWithProjectLimit("project", () =>
      call("minddy_list_agent_conversations", { project_id: "project", mine: true }));
    expect(h.list).toHaveBeenLastCalledWith("member", expect.objectContaining({ mine: true, sharedOnly: true }));
  });
});
