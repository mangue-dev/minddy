import { PRIORITY_RANK, type IssueStatus } from "./issue-constants";
import type { HomeSummaryIssue } from "./types";

/**
 * What Home shows without AI (MIN-1168), decided from data the app already
 * has: no model is involved, so the order has to be plain and predictable.
 */

/** How many waiting issues Home lists; the rest are on the board. */
export const WAITING_ISSUES_SHOWN = 7;
/** How many projects the shortcut row offers. */
export const RECENT_PROJECTS_SHOWN = 5;
/** How many unread notifications Home lists; the inbox holds the rest. */
export const UNREAD_SHOWN = 5;

/** Work already started comes before work that is only ready. */
const STATUS_RANK: Partial<Record<IssueStatus, number>> = {
  in_review: 0,
  in_progress: 1,
  todo: 2,
  backlog: 3,
};

/**
 * The issues waiting for the reader, in the order they should be looked at:
 * deadlines that are close first (earliest first), then started work, then
 * the rest by status and priority, the last moved first.
 */
export function orderWaitingIssues(
  assigned: readonly HomeSummaryIssue[],
  dueSoonIds: ReadonlySet<string>,
): HomeSummaryIssue[] {
  const rank = (issue: HomeSummaryIssue) => STATUS_RANK[issue.status] ?? 4;
  return [...assigned].sort((a, b) => {
    const aDue = dueSoonIds.has(a.id);
    const bDue = dueSoonIds.has(b.id);
    if (aDue !== bDue) return aDue ? -1 : 1;
    if (aDue && bDue && a.due_date !== b.due_date) {
      return (a.due_date ?? "").localeCompare(b.due_date ?? "");
    }
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (a.priority !== b.priority) return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    return b.updated_at.localeCompare(a.updated_at);
  });
}

/**
 * The projects to offer as shortcuts: those where issues moved last, then the
 * reader's other projects in their sidebar order. Only projects the reader
 * lists (not hidden, not trashed) are offered.
 */
export function recentProjects<P extends { id: string }>(
  listed: readonly P[],
  recentIds: readonly string[],
  limit = RECENT_PROJECTS_SHOWN,
): P[] {
  const byId = new Map(listed.map((project) => [project.id, project]));
  const picked: P[] = [];
  const seen = new Set<string>();
  for (const id of [...recentIds, ...listed.map((project) => project.id)]) {
    const project = byId.get(id);
    if (!project || seen.has(id)) continue;
    seen.add(id);
    picked.push(project);
    if (picked.length === limit) break;
  }
  return picked;
}
