import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { NumoTurnStatus } from "@/lib/assistant-types";
import { routineRunStatus } from "@/lib/server/routine-runs";

/**
 * The latest run of the routines Numo's home word cites (MIN-1156): what the
 * word must check before it repeats that a routine is failing. Only plain
 * status columns are read (the occurrence's admission `error_code`, its
 * turn's `status`), never a transcript, an outcome or an error text.
 *
 * Callers pass routines the reader may open (their mention resolved with a
 * label), so the service client reads nothing the reader could not see.
 */

/** A routine's latest run, as the word reads it. */
export interface RoutineLatestRun {
  /** `none` when the routine has not run yet. */
  status: "queued" | "running" | "completed" | "failed" | "canceled" | "none";
  /** The UTC day the run was scheduled for or started, `null` without a run. */
  day: string | null;
}

/** Routines read per word: a word of three sentences cites a few at most. */
const MAX_ROUTINES = 8;

/**
 * The latest run of each routine, or `null` when one of the reads fails: the
 * caller then reports every routine as unverified rather than guess.
 */
export async function routineLatestRuns(
  service: SupabaseClient,
  routineIds: readonly string[],
): Promise<Map<string, RoutineLatestRun> | null> {
  const ids = [...new Set(routineIds)].slice(0, MAX_ROUTINES);
  const runs = new Map<string, RoutineLatestRun>();
  if (ids.length === 0) return runs;
  try {
    const latest = await Promise.all(ids.map(async (id) => {
      const { data, error } = await service.from("numo_routine_occurrences")
        .select("routine_id, conversation_id, scheduled_for, created_at, error_code")
        .eq("routine_id", id)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return ((data ?? []) as Array<Record<string, unknown>>)[0] ?? null;
    }));
    const conversationIds = latest.flatMap((row) =>
      typeof row?.conversation_id === "string" ? [row.conversation_id] : []);
    const turns = new Map<string, NumoTurnStatus>();
    if (conversationIds.length) {
      const { data, error } = await service.from("numo_assistant_turns")
        .select("conversation_id, status, created_at")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      // Newest first: the first turn met is the occurrence's current one.
      for (const turn of (data ?? []) as Array<Record<string, unknown>>) {
        const conversation = turn.conversation_id as string;
        if (!turns.has(conversation)) turns.set(conversation, turn.status as NumoTurnStatus);
      }
    }
    ids.forEach((id, index) => {
      const row = latest[index];
      if (!row) {
        runs.set(id, { status: "none", day: null });
        return;
      }
      const at = (row.scheduled_for ?? row.created_at) as string | null;
      runs.set(id, {
        status: routineRunStatus(turns.get(row.conversation_id as string) ?? null,
          (row.error_code as string | null) ?? null),
        day: typeof at === "string" ? at.slice(0, 10) : null,
      });
    });
    return runs;
  } catch (error) {
    console.error("[numo-home-brief] routine runs unavailable:", (error as Error).name);
    return null;
  }
}
