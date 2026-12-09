import { describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { mcpToolCatalog } from "./catalog";
import {
  AGENT_SETUP_GUIDE,
  AGENT_SETUP_MARKER_END,
  AGENT_SETUP_MARKER_START,
  AGENT_SETUP_MEMORY_BLOCK,
  AGENT_SETUP_PROJECTS_PLACEHOLDER,
  AGENT_SETUP_VERSION,
} from "./setup-guide";
import { MCP_FULL_USAGE_GUIDE } from "./instructions";
import { registerMinddyTools } from "./tools";
import type { ToolExtra, ToolResult } from "./tool-helpers";

vi.mock("@/lib/server/posthog", () => ({ captureServerEvent: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));

type Handler = (args: Record<string, unknown>, extra: ToolExtra) => Promise<ToolResult>;
const handlers = new Map<string, Handler>();
registerMinddyTools({
  registerTool(name: string, _config: unknown, handler: Handler) {
    handlers.set(name, handler);
  },
} as unknown as McpServer);

const signedIn = { http: { authInfo: { extra: { userId: "user-1" } } } } as unknown as ToolExtra;

function citedTools(text: string): string[] {
  return [...new Set(text.match(/minddy_[a-z_]+/g) ?? [])];
}

describe("agent setup guide (MIN-1101)", () => {
  it("fences the memory block with versioned markers an agent can find again", () => {
    const lines = AGENT_SETUP_MEMORY_BLOCK.split("\n");
    expect(lines[0]).toBe(AGENT_SETUP_MARKER_START);
    expect(lines.at(-1)).toBe(AGENT_SETUP_MARKER_END);
    expect(AGENT_SETUP_MARKER_START).toContain(`v${AGENT_SETUP_VERSION}`);
    // The guide finds an older block by its prefix, whatever its version.
    expect(AGENT_SETUP_MARKER_START.startsWith("<!-- minddy-setup v")).toBe(true);
    expect(AGENT_SETUP_GUIDE).toContain("<!-- minddy-setup v");
    expect(AGENT_SETUP_GUIDE).toContain(AGENT_SETUP_MARKER_END);
  });

  it("keeps the filled memory block small enough for a custom-instruction box", () => {
    const filled = AGENT_SETUP_MEMORY_BLOCK.replace(
      AGENT_SETUP_PROJECTS_PLACEHOLDER,
      "Website (id 3f2a9c81-0000-4000-8000-000000000000) for ~/code/website",
    );
    expect(filled).not.toBe(AGENT_SETUP_MEMORY_BLOCK);
    expect(filled.length).toBeLessThanOrEqual(1_500);
  });

  it("only cites tools the server registers", () => {
    const registered = new Set(mcpToolCatalog().map((tool) => tool.name));
    const cited = citedTools(`${AGENT_SETUP_GUIDE}\n${AGENT_SETUP_MEMORY_BLOCK}`);
    expect(cited.length).toBeGreaterThan(0);
    for (const name of cited) expect(registered, name).toContain(name);
  });

  it("is named in the full usage guide", () => {
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_get_setup_guide");
  });

  it("returns the guide and the block to a signed-in agent", async () => {
    const result = await handlers.get("minddy_get_setup_guide")!({}, signedIn);
    expect(result.isError).not.toBe(true);
    const text = result.content.find((part) => part.type === "text");
    const body = JSON.parse((text as { text: string }).text);
    expect(body).toEqual({
      version: AGENT_SETUP_VERSION,
      guide: AGENT_SETUP_GUIDE,
      memory_block: AGENT_SETUP_MEMORY_BLOCK,
    });
  });

  it("refuses a call without a signed-in user", async () => {
    const result = await handlers.get("minddy_get_setup_guide")!({}, {} as ToolExtra);
    expect(result.isError).toBe(true);
  });
});
