import type { IssueStatus } from "@/lib/issue-constants";

/**
 * Status tints, the colors of the board's status icons. Spelled out in full
 * for Tailwind, and paired with a label in every legend and tooltip.
 */
export const STATUS_TINT: Record<IssueStatus, { bg: string; fill: string }> = {
  triage: { bg: "bg-status-triage", fill: "fill-status-triage" },
  backlog: { bg: "bg-muted-foreground/35", fill: "fill-muted-foreground/35" },
  todo: { bg: "bg-muted-foreground/70", fill: "fill-muted-foreground/70" },
  in_progress: { bg: "bg-status-in-progress", fill: "fill-status-in-progress" },
  in_review: { bg: "bg-status-in-review", fill: "fill-status-in-review" },
  done: { bg: "bg-status-done", fill: "fill-status-done" },
  canceled: { bg: "bg-status-canceled", fill: "fill-status-canceled" },
  duplicate: { bg: "bg-status-duplicate", fill: "fill-status-duplicate" },
};
