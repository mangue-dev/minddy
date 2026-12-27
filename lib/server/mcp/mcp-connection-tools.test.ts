import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import type { ToolExtra, ToolResult } from "./tool-helpers";

const h = vi.hoisted(() => ({ execute: vi.fn() }));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: vi.fn() }));
vi.mock("@/lib/server/mcp-client", () => ({ executeMcpTool: h.execute }));

const { registerMinddyTools } = await import("./tools");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

const CONNECTION = "11111111-1111-4111-8111-111111111111";
const OWN_COMPUTER = { userId: "owner", machineId: "laptop", projectId: null };

const call = (name: string, args: Record<string, unknown>, extra: Record<string, unknown> = OWN_COMPUTER) =>
  handlers.get(name)!(args, { http: { authInfo: { extra } } } as unknown as ToolExtra);
const errorCode = (result: ToolResult) => JSON.parse(result.content[0].text).error.code;

beforeEach(() => vi.clearAllMocks());

describe("the person's MCP connections for a code agent", () => {
  it("lists the caller's own connections", async () => {
    h.execute.mockResolvedValue({ success: true, result: { connections: [{ id: CONNECTION, name: "Sentry" }] } });
    const result = await call("minddy_list_mcp_tools", {});
    expect(JSON.parse(result.content[0].text)).toEqual({ connections: [{ id: CONNECTION, name: "Sentry" }] });
    expect(h.execute).toHaveBeenCalledExactlyOnceWith("owner", "list_mcp_tools", {});
  });

  it.each([
    ["a client minddy did not start, or a teammate's agent on a shared runner", { userId: "owner", machineId: null, projectId: null }, "not_started_by_minddy"],
    ["a computer that was shared, whose token reaches one project", { userId: "owner", machineId: "laptop", projectId: "project" }, "forbidden"],
    ["a call without an account", {}, "unauthorized"],
  ])("refuses %s before reaching any service", async (_who, extra, code) => {
    for (const name of ["minddy_list_mcp_tools", "minddy_call_mcp_tool"]) {
      const result = await call(name, { connection_id: CONNECTION, tool: "search" }, extra);
      expect(result.isError).toBe(true);
      expect(errorCode(result)).toBe(code);
    }
    expect(h.execute).not.toHaveBeenCalled();
  });

  it("returns the service's own blocks, images included", async () => {
    const content = [{ type: "text", text: "2 errors" }, { type: "image", data: "aGk=", mimeType: "image/png" }];
    h.execute.mockResolvedValue({ success: true, result: { content, structuredContent: { count: 2 } } });
    expect(await call("minddy_call_mcp_tool", { connection_id: CONNECTION, tool: "search" })).toEqual({ content });
    expect(h.execute).toHaveBeenCalledExactlyOnceWith("owner", "call_mcp_tool",
      { connection_id: CONNECTION, tool: "search", arguments: {} }, 512_000);
  });

  it("falls back to the structured data of an answer without blocks", async () => {
    h.execute.mockResolvedValue({ success: true, result: { content: [], structuredContent: { count: 2 } } });
    const result = await call("minddy_call_mcp_tool", { connection_id: CONNECTION, tool: "count", arguments: { q: "a" } });
    expect(JSON.parse(result.content[0].text)).toEqual({ count: 2 });
  });

  it("tells the service's refusal from a request that failed", async () => {
    h.execute.mockResolvedValue({ success: false, result: { isError: true, content: [{ type: "text", text: "No such issue" }] } });
    expect(await call("minddy_call_mcp_tool", { connection_id: CONNECTION, tool: "get" }))
      .toEqual({ isError: true, content: [{ type: "text", text: "No such issue" }] });

    h.execute.mockResolvedValue({ success: false, result: { error: "MCP request failed." } });
    const failed = await call("minddy_call_mcp_tool", { connection_id: CONNECTION, tool: "get" });
    expect(JSON.parse(failed.content[0].text)).toEqual({ error: { code: "mcp_connection_failed", message: "MCP request failed." } });
  });
});
