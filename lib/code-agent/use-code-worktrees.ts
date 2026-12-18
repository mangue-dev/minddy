"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchCodeWorktreeWork } from "@/lib/code-sessions-api";
import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { CodeWorktreeRemoval, CodeWorktreeSummary } from "./desktop";
import { CODE_WORKTREE_WORK_MAX, cleanupReason, type CodeWorktreeWork } from "./worktree-cleanup";

/**
 * The worktrees of this computer and the cleanup that removes those whose
 * work is over (MIN-1132, `worktree-cleanup.ts`). The cleanup runs on its own
 * from the session keeper, and from the account settings on demand.
 */

export const codeWorktreesQueryKey = ["code-worktrees"] as const;

export interface CodeWorktreeRow extends CodeWorktreeSummary {
  work: CodeWorktreeWork | null;
}

/** What the server knows of each worktree; nothing when it cannot be reached. */
async function workOf(worktrees: readonly CodeWorktreeSummary[]): Promise<Record<string, CodeWorktreeWork>> {
  try {
    return await fetchCodeWorktreeWork(worktrees.slice(0, CODE_WORKTREE_WORK_MAX).map((worktree) => ({
      id: worktree.id,
      projectId: worktree.projectId,
      issueId: worktree.issueId,
      sessionIds: worktree.sessionIds.slice(-50),
    })));
  } catch {
    return {};
  }
}

/** Every worktree with its size and where its work stands, for the settings. */
export function useCodeWorktrees(bridge: DesktopCodeBridge | null) {
  return useQuery({
    queryKey: codeWorktreesQueryKey,
    enabled: bridge !== null,
    staleTime: 30_000,
    queryFn: async (): Promise<CodeWorktreeRow[]> => {
      const worktrees = await bridge!.worktrees({ size: true });
      const work = await workOf(worktrees);
      return worktrees.map((worktree) => ({ ...worktree, work: work[worktree.id] ?? null }));
    },
  });
}

/** Removes every worktree whose work is over; answers how many went. */
export async function cleanUpCodeWorktrees(bridge: DesktopCodeBridge, now = Date.now()): Promise<number> {
  const worktrees = await bridge.worktrees({ size: false });
  const candidates = worktrees.filter((worktree) => worktree.changes === 0 && !worktree.inUse);
  if (candidates.length === 0) return 0;
  const work = await workOf(candidates);
  const ids = candidates.filter((worktree) => cleanupReason(worktree, work[worktree.id], now) !== null)
    .map((worktree) => worktree.id);
  if (ids.length === 0) return 0;
  // The app checks again that each one is clean and unused before it goes.
  const results = await bridge.removeWorktrees({ ids, force: false, unusedOnly: true });
  return results.filter((result) => result.status === "removed").length;
}

/** Removes one worktree from the settings, then lists them again. */
export function useRemoveCodeWorktree(bridge: DesktopCodeBridge | null) {
  const client = useQueryClient();
  return async (id: string, force: boolean): Promise<CodeWorktreeRemoval | null> => {
    if (!bridge) return null;
    try {
      const [result] = await bridge.removeWorktrees({ ids: [id], force, unusedOnly: false });
      return result ?? null;
    } finally {
      await client.invalidateQueries({ queryKey: codeWorktreesQueryKey });
    }
  };
}
