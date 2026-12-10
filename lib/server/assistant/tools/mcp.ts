import "server-only";
import { executeMcpTool } from "@/lib/server/mcp-client";
import { executeMcpSetupTool } from "@/lib/server/mcp-setup";
import { MCP_CLIENT_TOOLS, MCP_SETUP_TOOLS } from "@/lib/mcp-client-tools";
import type { AssistantToolDef } from "../tool-registry";
import { defineNumoTool } from "../tool-registry";

/** The shared MCP client tools, under the names the policy gives them. */
const MCP_TOOLS = [...MCP_CLIENT_TOOLS, ...MCP_SETUP_TOOLS] as AssistantToolDef<
  "list_mcp_tools" | "call_mcp_tool" | "list_mcp_presets" | "configure_mcp_connection"
>[];
function mcpToolDefinition<Name extends (typeof MCP_TOOLS)[number]["function"]["name"]>(name: Name) {
  return MCP_TOOLS.find((tool) => tool.function.name === name) as AssistantToolDef<Name>;
}

export const MCP_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_mcp_tools",
    definition: mcpToolDefinition("list_mcp_tools"),
    execute: async (args, ctx) => executeMcpTool(ctx.userId, "list_mcp_tools", args),
  }),
  defineNumoTool({
    name: "call_mcp_tool",
    definition: mcpToolDefinition("call_mcp_tool"),
    execute: async (args, ctx) => executeMcpTool(ctx.userId, "call_mcp_tool", args),
  }),
  defineNumoTool({
    name: "list_mcp_presets",
    definition: mcpToolDefinition("list_mcp_presets"),
    execute: async (args, ctx) => executeMcpSetupTool(ctx.userId, "list_mcp_presets", args),
  }),
  defineNumoTool({
    name: "configure_mcp_connection",
    definition: mcpToolDefinition("configure_mcp_connection"),
    execute: async (args, ctx) => executeMcpSetupTool(ctx.userId, "configure_mcp_connection", args),
  }),
];
