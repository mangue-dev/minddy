import { beforeEach, describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import type { ToolExtra, ToolResult } from "./tool-helpers";

/**
 * What every MCP call goes through before and after its handler: one
 * analytics event with the call's outcome, mentions written without their
 * label, and the connected user as the actor of the call's writes.
 */

const h = vi.hoisted(() => ({
  capture: vi.fn(),
  readInbox: vi.fn(),
  buildInbox: vi.fn(),
}));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEvent: h.capture }));
vi.mock("@/lib/server/inbox", () => ({ readInboxNotifications: h.readInbox }));
vi.mock("@/lib/inbox-tool", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/inbox-tool")>(),
  buildInboxToolResult: h.buildInbox,
}));

const { registerMinddyTools } = await import("./tools");
const { currentEventActor } = await import("@/lib/server/supabase-fetch");

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

const signedIn = { http: { authInfo: { extra: { userId: "user-1" } } } } as unknown as ToolExtra;
const listInbox = (args: Record<string, unknown>, extra: ToolExtra) =>
  handlers.get("minddy_list_inbox")!(args, extra);

beforeEach(() => {
  vi.clearAllMocks();
  h.readInbox.mockResolvedValue({ notifications: [], error: null });
  h.buildInbox.mockReturnValue({ notifications: [] });
});

describe("MCP tool edge", () => {
  it("records one event per successful call, for the signed-in user", async () => {
    const result = await listInbox({}, signedIn);
    expect(result.isError).not.toBe(true);
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "mcp_tool_called",
      properties: {
        tool_name: "minddy_list_inbox",
        outcome: "ok",
        duration_bucket: "under_1s",
      },
    });
  });

  it("records a refused call as an error from an anonymous caller", async () => {
    const result = await listInbox({}, {} as ToolExtra);
    expect(result.isError).toBe(true);
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture.mock.calls[0][0]).toMatchObject({
      distinctId: "mcp:anonymous",
      properties: { outcome: "error" },
    });
  });

  it("records a thrown handler as an exception and rethrows it", async () => {
    h.readInbox.mockRejectedValue(new Error("boom"));
    await expect(listInbox({}, signedIn)).rejects.toThrow("boom");
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture.mock.calls[0][0]).toMatchObject({ properties: { outcome: "exception" } });
  });

  it("runs the handler as the signed-in user, with mention labels stripped", async () => {
    let actor: unknown;
    h.readInbox.mockImplementation(async () => {
      actor = currentEventActor();
      return { notifications: [], error: null };
    });
    await listInbox(
      { query: "see [@Old title](mention:issue/00000000-0000-4000-8000-000000000001)" },
      signedIn,
    );
    expect(actor).toEqual({ kind: "user", userId: "user-1" });
    const query = (h.buildInbox.mock.calls[0][1] as { query: string }).query;
    expect(query).not.toContain("Old title");
    expect(query).toContain("mention:issue/00000000-0000-4000-8000-000000000001");
  });
});
