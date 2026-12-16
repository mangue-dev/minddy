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
  builds: [] as Promise<unknown>[],
  agent: vi.fn(),
  readInbox: vi.fn(),
  buildInbox: vi.fn(),
}));

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
// The event is built after the response; the tests wait for the builds.
vi.mock("@/lib/server/posthog", () => ({
  captureServerEvent: vi.fn(),
  captureServerEventAfter: (build: () => Promise<unknown>) => {
    h.builds.push(build().then((event) => h.capture(event)));
  },
}));
vi.mock("@/lib/server/api-key-usage", () => ({ analyticsAgentForKey: h.agent }));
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
const built = () => Promise.all(h.builds.splice(0));

beforeEach(() => {
  vi.clearAllMocks();
  h.readInbox.mockResolvedValue({ notifications: [], error: null });
  h.buildInbox.mockReturnValue({ notifications: [] });
  h.agent.mockResolvedValue("claude");
});

describe("MCP tool edge", () => {
  it("records one event per successful call, for the signed-in user", async () => {
    const result = await listInbox({}, signedIn);
    expect(result.isError).not.toBe(true);
    await built();
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "mcp_tool_called",
      properties: {
        tool_name: "minddy_list_inbox",
        outcome: "ok",
        duration_bucket: "under_1s",
        source: "mcp",
        agent: "other",
      },
    });
    expect(h.agent).not.toHaveBeenCalled();
  });

  it("names the agent behind the key and the project the call names (MIN-1189)", async () => {
    const withKey = { http: { authInfo: { extra: { userId: "user-1", keyId: "key-1" } } } } as unknown as ToolExtra;
    const projectId = "0b5d9a4e-2f1c-4c8e-9a3b-7d6e5f4a3b2c";
    await listInbox({ project_id: projectId, title: "Never sent" }, withKey);
    await built();
    expect(h.agent).toHaveBeenCalledWith("key-1");
    const event = h.capture.mock.calls[0][0];
    expect(event.properties).toMatchObject({ source: "mcp", agent: "claude", project_id: projectId });
    expect(event.groups).toEqual({ project: projectId });
    expect(JSON.stringify(event)).not.toContain("Never sent");
  });

  it("records a refused call as an error from an anonymous caller", async () => {
    const result = await listInbox({}, {} as ToolExtra);
    expect(result.isError).toBe(true);
    await built();
    expect(h.capture).toHaveBeenCalledTimes(1);
    expect(h.capture.mock.calls[0][0]).toMatchObject({
      distinctId: "mcp:anonymous",
      properties: { outcome: "error" },
    });
  });

  it("records a thrown handler as an exception and rethrows it", async () => {
    h.readInbox.mockRejectedValue(new Error("boom"));
    await expect(listInbox({}, signedIn)).rejects.toThrow("boom");
    await built();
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
