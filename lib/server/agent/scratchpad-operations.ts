import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { appendScratchpadTasks, type NewTask } from "@/lib/scratchpad";
import {
  applyScratchpadTaskChanges,
  type ScratchpadTaskChange,
  mutateScratchpad,
  setScratchpad,
  type ScratchpadState,
} from "@/lib/server/scratchpad";

/**
 * Scratchpad writes that Numo and the MCP run the same way (MIN-1116). The
 * note is personal, so `userId` is the only scope. Each surface words its own
 * refusals: they name the tools of that surface.
 */

export type AgentScratchpadWriteOutcome =
  | { status: "ok"; state: ScratchpadState }
  /** `expectedRev` no longer matches: nothing was written. */
  | { status: "stale"; rev: number }
  /** Sustained contention exhausted the retries. */
  | { status: "conflict" };

/**
 * Replaces the whole note. With `expectedRev` it is a strict compare-and-swap;
 * without it, an unconditional but still atomic overwrite.
 */
export async function setScratchpadForAgent(opts: {
  client: SupabaseClient;
  userId: string;
  content: string;
  expectedRev?: number | null;
}): Promise<AgentScratchpadWriteOutcome> {
  if (opts.expectedRev !== undefined && opts.expectedRev !== null) {
    const write = await setScratchpad(opts.client, opts.userId, opts.content, opts.expectedRev);
    return write.conflicted ? { status: "stale", rev: write.rev } : { status: "ok", state: write };
  }
  const result = await mutateScratchpad(opts.client, opts.userId, () => opts.content);
  return result.status === "ok" ? { status: "ok", state: result.state } : { status: "conflict" };
}

export type AgentScratchpadAppendOutcome =
  | { status: "ok"; state: ScratchpadState }
  /** The named section is not in the note. */
  | { status: "sectionNotFound" }
  | { status: "conflict" };

/**
 * Appends tasks, at the end or under a section. Position-independent, so it
 * is re-applied on the latest note when the user edits at the same time.
 */
export async function addScratchpadTasksForAgent(opts: {
  client: SupabaseClient;
  userId: string;
  tasks: NewTask[];
  section?: string;
}): Promise<AgentScratchpadAppendOutcome> {
  const result = await mutateScratchpad(opts.client, opts.userId, (content) =>
    appendScratchpadTasks(content, opts.tasks, opts.section),
  );
  if (result.status === "aborted") return { status: "sectionNotFound" };
  return result.status === "ok" ? { status: "ok", state: result.state } : { status: "conflict" };
}

export type AgentScratchpadTaskStatesOutcome =
  | { status: "ok"; state: ScratchpadState }
  | { status: "stale"; rev: number }
  | { status: "outOfRange"; index: number; total: number }
  | { status: "conflict" };

/**
 * Flips the state of tasks by index, all or nothing. A stale `expectedRev` is
 * refused, since the indices may then point at other tasks.
 */
export async function updateScratchpadTaskStatesForAgent(opts: {
  client: SupabaseClient;
  userId: string;
  changes: ScratchpadTaskChange[];
  expectedRev?: number | null;
}): Promise<AgentScratchpadTaskStatesOutcome> {
  const result = await applyScratchpadTaskChanges(
    opts.client,
    opts.userId,
    opts.changes,
    opts.expectedRev ?? undefined,
  );
  if (result.status === "stale_rev") return { status: "stale", rev: result.rev };
  if (result.status === "out_of_range") {
    return { status: "outOfRange", index: result.index, total: result.total };
  }
  return result.status === "ok" ? { status: "ok", state: result.state } : { status: "conflict" };
}
