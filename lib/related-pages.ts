import type { BlogSlug } from "@/lib/blog";
import type { Comparison } from "@/lib/comparisons";
import { TOOL_LISTS, toolById, type ToolId, type ToolList, type ToolListSlug } from "@/lib/tool-lists";

/** The article that goes further than a comparison, where the blog has one. */
const COMPARISON_ARTICLES: Partial<Record<string, readonly BlogSlug[]>> = {
  "github-issues": ["is-github-issues-enough"],
};

/** The lists that include the compared product, or that are about leaving it. */
export function comparisonRelatedPages(comparison: Comparison): { lists: ToolListSlug[]; articles: readonly BlogSlug[] } {
  const lists = TOOL_LISTS.filter((list: ToolList) =>
    (list.importGuide !== undefined && list.importGuide === comparison.importGuide)
    || list.tools.some((id: ToolId) => toolById(id).comparisonSlug === comparison.slug));
  return { lists: lists.map((list) => list.slug), articles: COMPARISON_ARTICLES[comparison.slug] ?? [] };
}

export const PRICING_RELATED = { lists: ["linear-alternatives-without-per-seat-pricing"] } as const;
export const SELF_HOSTING_RELATED = { lists: ["self-hosted-jira-alternatives"] } as const;
export const MCP_RELATED = {
  lists: ["issue-trackers-for-ai-coding-agents"],
  articles: ["how-to-write-tickets-for-ai-coding-agents"],
} as const;
