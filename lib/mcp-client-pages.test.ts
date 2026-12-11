import { describe, expect, it } from "vitest";
import { MCP_AGENTS } from "./mcp-agents";
import { MCP_CLIENT_PAGES, mcpClientPageByAgent, mcpClientPageBySlug } from "./mcp-client-pages";
import { routeByKey } from "./public-routes";
import { COMPARISONS } from "./comparisons";
import { IMPORT_GUIDES } from "./import-guides";

describe("MCP client pages", () => {
  it("gives every registered agent exactly one page under /mcp", () => {
    expect(MCP_CLIENT_PAGES.map((page) => page.agent).sort()).toEqual(MCP_AGENTS.map((agent) => agent.id).sort());
    expect(new Set(MCP_CLIENT_PAGES.map((page) => page.slug)).size).toBe(MCP_CLIENT_PAGES.length);
    for (const page of MCP_CLIENT_PAGES) {
      const route = routeByKey(page.routeKey);
      expect(route.en).toBe(`/mcp/${page.slug}`);
      expect(route.namespace).toBe(page.namespace);
      expect(mcpClientPageBySlug(page.slug)?.client.id).toBe(page.agent);
      expect(mcpClientPageByAgent(page.agent)?.slug).toBe(page.slug);
    }
    expect(mcpClientPageBySlug("claude")).toBeNull();
  });
});

describe("comparison import guides", () => {
  it("points only at guides with an official export page", () => {
    const guided = COMPARISONS.filter((comparison) => "importGuide" in comparison);
    expect(guided.map((comparison) => comparison.slug).sort()).toEqual(["github-issues", "jira", "linear", "notion"]);
    for (const comparison of guided) {
      const guide = IMPORT_GUIDES.find((item) => item.id === (comparison as { importGuide: string }).importGuide);
      expect(guide?.docUrl, comparison.slug).toMatch(/^https:\/\//);
    }
  });
});
