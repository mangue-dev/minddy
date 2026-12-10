// @vitest-environment jsdom

import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToolCallList, toolCallMcpConnectionId } from "@/components/assistant/tool-call-display";
import type { ToolCallItem } from "@/lib/tool-call-view";
import messages from "@/messages/en.json";

vi.mock("@/components/assistant/seed-proposal-card", () => ({ SeedProposalCard: () => null }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "user-1" } }) }));

const connection = (id: string, url: string) => ({
  id,
  name: id,
  url,
  enabled: true,
  has_token: false,
  has_headers: false,
  transport: "http",
  auth_mode: "none",
  oauth_connected: false,
  created_at: "2026-11-01T00:00:00Z",
});

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
    connections: [
      connection("custom", "https://mcp.acme.io/mcp"),
      connection("linear", "https://mcp.linear.app/mcp"),
    ],
    callback_url: "",
  }))));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(children: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => root.render(createElement(QueryClientProvider, { client: queryClient },
    createElement(NextIntlClientProvider, { locale: "en", messages, timeZone: "UTC", children }))));
  // Let the connections query resolve.
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
}

const mcpCall = (connectionId: string | null): ToolCallItem => ({
  id: `call-${connectionId}`,
  name: "call_mcp_tool",
  arguments: JSON.stringify({ ...(connectionId ? { connection_id: connectionId } : {}), tool: "search", arguments: {} }),
  status: "complete",
  success: true,
});

describe("the figure of an MCP tool line", () => {
  it("reads the connection from the call's arguments", () => {
    expect(toolCallMcpConnectionId(mcpCall("custom"))).toBe("custom");
    expect(toolCallMcpConnectionId({ name: "list_mcp_tools", arguments: "{}" })).toBeNull();
    expect(toolCallMcpConnectionId({ name: "create_issue", arguments: JSON.stringify({ connection_id: "x" }) })).toBeNull();
  });

  it("shows a custom connection's site favicon", async () => {
    await render(createElement(ToolCallList, { items: [mcpCall("custom")] }));
    const image = container.querySelector("img");
    expect(image?.getAttribute("src")).toBe(
      "/api/markdown-link-icon?url=https%3A%2F%2Facme.io&fallback=none",
    );
  });

  it("shows a catalog service's own logo", async () => {
    await render(createElement(ToolCallList, { items: [mcpCall("linear")] }));
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/mcp-providers/linear.svg");
  });

  it("keeps the plug for an unknown connection or a call without one", async () => {
    await render(createElement(ToolCallList, { items: [mcpCall("gone")] }));
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    await render(createElement(ToolCallList, { items: [mcpCall(null)] }));
    expect(container.querySelector("img")).toBeNull();
  });

  it("falls back to the plug when the site has no favicon", async () => {
    await render(createElement(ToolCallList, { items: [mcpCall("custom")] }));
    await act(async () => { container.querySelector("img")!.dispatchEvent(new Event("error")); });
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
