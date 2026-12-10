import { describe, expect, it } from "vitest";
import {
  InMemoryTransport,
  LATEST_PROTOCOL_VERSION,
  McpServer,
} from "@modelcontextprotocol/server";
import { MCP_DISCOVERY_INSTRUCTIONS, MCP_FULL_USAGE_GUIDE } from "./instructions";
import { AGENT_SETUP_GUIDE, AGENT_SETUP_MEMORY_BLOCK } from "./setup-guide";
import { registerMinddyTools, type RegisterMinddyToolsOptions } from "./tools";

/**
 * Freezes the public MCP contract as clients receive it: every tool's name,
 * title, description, input JSON schema and annotations from `tools/list`,
 * in the compact form served at initialization and in the full form behind
 * `/llms.txt`, `/llms-full.txt` and the server card, plus the guidance texts.
 * A change to any of them shows up as a reviewed snapshot diff.
 */

async function listTools(
  options: RegisterMinddyToolsOptions,
): Promise<{ instructions?: string; tools: unknown[] }> {
  const server = new McpServer(
    { name: "minddy-snapshot", version: "1.0.0" },
    { instructions: MCP_DISCOVERY_INSTRUCTIONS },
  );
  registerMinddyTools(server, options);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const pending = new Map<number, (result: unknown) => void>();
  clientTransport.onmessage = (message) => {
    if (!("id" in message) || !("result" in message)) return;
    pending.get(Number(message.id))?.(message.result);
  };
  await clientTransport.start();
  await server.connect(serverTransport);
  const request = async <T>(id: number, method: string, params: Record<string, unknown>): Promise<T> => {
    const response = new Promise((resolve) => pending.set(id, resolve));
    await clientTransport.send({ jsonrpc: "2.0", id, method, params });
    return (await response) as T;
  };
  try {
    const initialize = await request<{ instructions?: string }>(1, "initialize", {
      protocolVersion: LATEST_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "minddy-snapshot-test", version: "1.0.0" },
    });
    await clientTransport.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    const listing = await request<{ tools: unknown[] }>(2, "tools/list", {});
    return { instructions: initialize.instructions, tools: listing.tools };
  } finally {
    await server.close();
  }
}

const asJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

describe("public MCP contract snapshot", () => {
  it("freezes the compact catalog served at initialization", async () => {
    const { instructions, tools } = await listTools({});
    expect(instructions).toBe(MCP_DISCOVERY_INSTRUCTIONS);
    await expect(asJson(tools)).toMatchFileSnapshot(
      "./__snapshots__/mcp-tools.compact.json",
    );
  });

  it("freezes the full catalog behind the generated reference", async () => {
    const { tools } = await listTools({ descriptions: "full" });
    await expect(asJson(tools)).toMatchFileSnapshot(
      "./__snapshots__/mcp-tools.full.json",
    );
  });

  it("freezes the guidance texts", async () => {
    await expect(
      [
        "# MCP_DISCOVERY_INSTRUCTIONS",
        MCP_DISCOVERY_INSTRUCTIONS,
        "# MCP_FULL_USAGE_GUIDE",
        MCP_FULL_USAGE_GUIDE,
        "# AGENT_SETUP_GUIDE",
        AGENT_SETUP_GUIDE,
        "# AGENT_SETUP_MEMORY_BLOCK",
        AGENT_SETUP_MEMORY_BLOCK,
      ].join("\n\n").trimEnd() + "\n",
    ).toMatchFileSnapshot("./__snapshots__/mcp-guidance.txt");
  });
});
