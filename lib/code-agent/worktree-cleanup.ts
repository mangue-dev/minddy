import type { CodeWorktreeSummary } from "./desktop";

/**
 * When minddy removes a worktree by itself (MIN-1132). Removing one keeps its
 * branch and every commit; only its folder goes, and the next message makes
 * it again. So the cleanup leaves a worktree that holds uncommitted changes
 * or where a CLI runs, and takes one whose work is over: every pull request
 * of it merged or closed, or its issue closed, with nobody starting a
 * conversation in it since. One nobody used for a long time goes too, unless
 * minddy knows its work goes on.
 */

/** What the server knows of a worktree's work. */
export type CodeWorktreeVerdict =
  /** A pull request of it is open, or its issue is open and none of its pull requests ended. */
  | "active"
  /** Its pull requests ended, or its issue is closed. */
  | "finished"
  /** Nothing links it to an issue or a pull request. */
  | "unknown";

export interface CodeWorktreeWork {
  verdict: CodeWorktreeVerdict;
  /** When its last pull request or issue ended (ISO); null when nothing ended. */
  endedAt: string | null;
}

/** What the page sends the server about one worktree. */
export interface CodeWorktreeWorkQuery {
  id: string;
  projectId: string;
  issueId: string | null;
  sessionIds: string[];
}

/** Time after which a worktree nobody used goes, unless its work goes on. */
export const CODE_WORKTREE_IDLE_MS = 30 * 24 * 60 * 60 * 1000;
/** How many worktrees one question to the server names at most. */
export const CODE_WORKTREE_WORK_MAX = 200;

export type CodeWorktreeCleanupReason = "finished" | "idle";

/** Why the cleanup would remove a worktree now, or null when it stays. */
export function cleanupReason(worktree: CodeWorktreeSummary, work: CodeWorktreeWork | undefined,
  now = Date.now()): CodeWorktreeCleanupReason | null {
  if (worktree.changes > 0 || worktree.inUse) return null;
  const usedAt = worktree.usedAt ? Date.parse(worktree.usedAt) : Number.NaN;
  if (work?.verdict === "finished") {
    // A conversation that started after the merge means the work went on.
    const endedAt = work.endedAt ? Date.parse(work.endedAt) : Number.NaN;
    if (Number.isNaN(usedAt) || Number.isNaN(endedAt) || usedAt <= endedAt) return "finished";
  }
  if (work?.verdict !== "active" && !Number.isNaN(usedAt) && now - usedAt >= CODE_WORKTREE_IDLE_MS) return "idle";
  return null;
}
