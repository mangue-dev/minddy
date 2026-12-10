import { describe, expect, it } from "vitest";
import { z, type ZodType } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { NUMO_TOOL_NAMES } from "@/lib/server/assistant/tool-policy";
import { updateRoutineDescription } from "@/lib/server/routine-tool-schema";
import {
  MCP_DISCOVERY_INSTRUCTIONS,
  MCP_FULL_USAGE_GUIDE,
  MCP_IMAGES_IN_MARKDOWN,
  MCP_MENTIONS_IN_MARKDOWN,
} from "./instructions";
import { AGENT_SETUP_GUIDE, AGENT_SETUP_MEMORY_BLOCK } from "./setup-guide";
import { registerMinddyTools } from "./tools";

/**
 * Every tool an MCP text names must exist on the MCP surface. Several
 * descriptions are shared with Numo, whose tools carry other names: a shared
 * sentence that cites `list_routines` sends an MCP client to a tool it does
 * not have.
 */

const registered = new Map<string, string>();
registerMinddyTools(
  {
    registerTool(
      name: string,
      config: { title?: string; description?: string; inputSchema?: ZodType },
    ) {
      const schema = config.inputSchema ? z.toJSONSchema(config.inputSchema) : {};
      registered.set(
        name,
        JSON.stringify([config.title, config.description, schema]),
      );
    },
  } as unknown as McpServer,
  { descriptions: "full" },
);

const MCP_NAMES = new Set(registered.keys());

/** Tool names a text cites that the MCP surface does not register. */
function danglingToolNames(text: string): string[] {
  const minddy = (text.match(/minddy_[a-z_]+/g) ?? []).filter(
    (name) => !MCP_NAMES.has(name),
  );
  const numo = NUMO_TOOL_NAMES.filter((name) =>
    new RegExp(`(?<![\\w])${name}(?![\\w])`).test(text),
  );
  return [...new Set([...minddy, ...numo])];
}

describe("tool names cited on the MCP surface", () => {
  it("detects a Numo tool name in a shared description", () => {
    expect(danglingToolNames(updateRoutineDescription("list_routines"))).toEqual(["list_routines"]);
    expect(danglingToolNames("Call minddy_list_widgets first.")).toEqual([
      "minddy_list_widgets",
    ]);
  });

  it("cites only registered tools in tool titles, descriptions and input schemas", () => {
    expect(MCP_NAMES.size).toBeGreaterThan(0);
    for (const [name, text] of registered) {
      expect(danglingToolNames(text), name).toEqual([]);
    }
  });

  it("cites only registered tools in the server guidance and the setup guide", () => {
    const texts = {
      MCP_DISCOVERY_INSTRUCTIONS,
      MCP_FULL_USAGE_GUIDE,
      MCP_MENTIONS_IN_MARKDOWN,
      MCP_IMAGES_IN_MARKDOWN,
      AGENT_SETUP_GUIDE,
      AGENT_SETUP_MEMORY_BLOCK,
    };
    for (const [label, text] of Object.entries(texts)) {
      expect(danglingToolNames(text), label).toEqual([]);
    }
  });
});
