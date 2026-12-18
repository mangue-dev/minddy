"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchCodeWorktreeWork } from "@/lib/code-sessions-api";
import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { CodeWorktreeRemoval, CodeWorktreeSummary } from "./desktop";
import { codeWorktreeWorkOf, removeFinishedCodeWorktrees, type CodeWorktreeWork } from "./worktree-cleanup";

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
function workOf(worktrees: readonly CodeWorktreeSummary[]): Promise<Record<string, CodeWorktreeWork>> {
  return codeWorktreeWorkOf(worktrees, fetchCodeWorktreeWork);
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
export function cleanUpCodeWorktrees(bridge: DesktopCodeBridge, now = Date.now()): Promise<number> {
  return removeFinishedCodeWorktrees(bridge, fetchCodeWorktreeWork, now);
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
