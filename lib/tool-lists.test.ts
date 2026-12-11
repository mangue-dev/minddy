import { describe, expect, it } from "vitest";
import messages from "@/messages/en.json";
import { COMPARISONS } from "@/lib/comparisons";
import { routeByKey, routeByPath } from "@/lib/public-routes";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { TOOLS, TOOL_LISTS, listTools, toolCellKey, type ToolList } from "@/lib/tool-lists";

const catalog = messages.ToolLists as Record<string, string>;

describe("tool lists", () => {
  it("names minddy in every list, labeled as ours, and sorts the tools by name", () => {
    for (const list of TOOL_LISTS) {
      const tools = listTools(list);
      expect(tools.filter((tool) => "ours" in tool && tool.ours).map((tool) => tool.id), list.slug).toEqual(["minddy"]);
      const names = tools.map((tool) => tool.name.toLowerCase());
      expect(names, list.slug).toEqual([...names].sort());
      expect(routeByKey(list.routeKey).namespace).toBe(list.namespace);
    }
  });

  it("has a catalog entry for every description and every cell value", () => {
    for (const tool of TOOLS) {
      expect(catalog[`tool_${tool.id}`], tool.id).toBeTruthy();
      for (const column of ["license", "selfHost", "pricing", "mcp"] as const) {
        const key = toolCellKey(tool, column);
        if (key) expect(catalog[key], `${tool.id} ${column}`).toBeTruthy();
        expect(catalog[`col_${column}`]).toBeTruthy();
      }
    }
  });

  it("cites official https pages or pages of this site, and links only existing comparisons", () => {
    const slugs = new Set(COMPARISONS.map((comparison) => comparison.slug));
    for (const tool of TOOLS) {
      for (const url of [tool.siteUrl, ...Object.values(tool.sources)]) {
        if (url.startsWith("/")) expect(routeByPath(url), `${tool.id} ${url}`).not.toBeNull();
        else expect(url, tool.id).toMatch(/^https:\/\//);
      }
      if ("comparisonSlug" in tool) expect(slugs.has(tool.comparisonSlug), tool.id).toBe(true);
    }
  });

  it("follows the lists about leaving Jira or Linear with that tool's export steps", () => {
    const guided = TOOL_LISTS.flatMap((list: ToolList) => (list.importGuide ? [[list.slug, list.importGuide]] : []));
    expect(guided).toEqual([
      ["self-hosted-jira-alternatives", "jira"],
      ["linear-alternatives-without-per-seat-pricing", "linear"],
    ]);
    for (const [, id] of guided) expect(IMPORT_GUIDES.some((guide) => guide.id === id), id).toBe(true);
  });
});
