import "server-only";

import { mapIssueRow } from "@/lib/server/issue-mapper";

type IssueRow = Parameters<typeof mapIssueRow>[0];

/**
 * A `{ key: count }` object from a grouping SQL function (MIN-910). Anything
 * else is rejected whole rather than half-trusted.
 */
export function parseCountMap(value: unknown): Map<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const counts = new Map<string, number>();
  for (const [key, count] of Object.entries(value)) {
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) return null;
    counts.set(key, count);
  }
  return counts;
}

/** Add the project-level attachment aggregate, counted per issue in SQL. */
export function buildProjectIssueResponse(
  rows: IssueRow[],
  resourceCounts: ReadonlyMap<string, number>,
) {
  return rows.map((row) => {
    const mapped = mapIssueRow(row);
    return { ...mapped, resource_count: resourceCounts.get(row.id as string) ?? 0 };
  });
}
