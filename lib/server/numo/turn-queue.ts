import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { captureBackgroundException } from "@/lib/server/ai-provider-errors";
import { getServiceClient } from "@/lib/supabase-service";
import { NUMO_TURN_STATUSES_WITH_DEADLINE } from "./turn-lifecycle";
import { compositeRow } from "./turn-types";
import type { NumoTurn } from "./turn-types";
import { hydrateNumoTurn } from "./turn-store";
import { executeNumoTurn, settleNumoTurn } from "./turn-execution";

export async function retryNumoTurn(conversationId: string, userId: string) {
  const { data, error } = await getServiceClient().rpc("retry_numo_turn", {
    p_conversation_id: conversationId,
    p_user_id: userId,
  });
  if (error) throw new Error(error.message);
  const turn = compositeRow<NumoTurn>(data);
  return turn ? hydrateNumoTurn(turn, userId) : null;
}

export async function drainNumoTurns(options?: { limit?: number; deadlineAt?: number }) {
  const service = getServiceClient();
  const { recoverPendingRoutineOccurrences } = await import(
    "@/lib/server/routine-occurrences"
  );
  await recoverPendingRoutineOccurrences(options?.limit ?? 10);
  const { data: recovered, error: recoveryError } = await service.rpc("recover_stale_numo_turns");
  if (recoveryError) throw new Error(recoveryError.message);
  // The recovery returns the turns it ended without a job (a stale stop, a
  // question nobody will answer): they get the hooks a job would have run.
  for (const row of (recovered ?? []) as NumoTurn[]) {
    try {
      await settleNumoTurn(service, await hydrateNumoTurn(row));
    } catch (settleError) {
      console.error("[numo-turn] recovered turn settlement failed", {
        turnId: row.id,
        error: settleError instanceof Error ? settleError.name : typeof settleError,
      });
    }
  }
  await reportStuckNumoTurns(service);
  const { data, error } = await service.from("numo_assistant_turns")
    .select("id, status, user_id, conversation_id, request_id")
    .in("status", ["queued", "retryable"])
    .lte("not_before", new Date().toISOString())
    .order("not_before", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(options?.limit ?? 10);
  if (error) throw new Error(error.message);
  let claimed = 0;
  const rows = (data ?? []) as QueuedNumoTurnRow[];
  const { wakeTurnIds } = await import("./wake");
  const wakes = await wakeTurnIds(service, rows.map((row) => row.id));
  for (const row of rows) {
    if (await runQueuedNumoTurn(service, row, wakes.has(row.id), options?.deadlineAt)) claimed++;
  }
  return { claimed };
}

/**
 * A non-terminal turn nothing has moved for this long is a stranded turn
 * (MIN-1011): every status has an automatic exit well within it.
 */
export const NUMO_TURN_STUCK_AFTER_MS = 30 * 60_000;

/** Reports the turns stranded past the threshold, before a user notices. */
async function reportStuckNumoTurns(service: SupabaseClient): Promise<void> {
  const cutoff = new Date(Date.now() - NUMO_TURN_STUCK_AFTER_MS).toISOString();
  const { data, error } = await service.from("numo_assistant_turns")
    .select("id, status, updated_at")
    .in("status", NUMO_TURN_STATUSES_WITH_DEADLINE)
    .lt("updated_at", cutoff)
    .lt("not_before", cutoff)
    .order("updated_at", { ascending: true })
    .limit(20);
  if (error) {
    console.error("[numo-turn] stuck turn check failed", { code: error.code });
    return;
  }
  for (const turn of (data ?? []) as Array<{ id: string; status: string; updated_at: string }>) {
    const ageMinutes = Math.round((Date.now() - Date.parse(turn.updated_at)) / 60_000);
    console.error("[numo-turn] stuck", { turnId: turn.id, status: turn.status, ageMinutes });
    captureBackgroundException(new NumoTurnStuckError(turn.status), {
      surface: "numo_turn",
      turn_status: turn.status,
      age_minutes: ageMinutes,
    });
  }
}

class NumoTurnStuckError extends Error {
  constructor(status: string) {
    super(`A Numo turn has stayed ${status} past the stuck threshold`);
    this.name = "NumoTurnStuckError";
  }
}

interface QueuedNumoTurnRow {
  id: string;
  status: string;
  user_id: string;
  conversation_id: string;
  request_id: string;
}

/** Run one waiting turn from a background job. True when this job claimed it. */
async function runQueuedNumoTurn(
  service: SupabaseClient,
  row: QueuedNumoTurnRow,
  isWake: boolean,
  deadlineAt?: number,
): Promise<boolean> {
  // A background wake (MIN-929) whose user switched it off since admission
  // is stopped instead of run.
  if (isWake) {
    const { stopIfBackgroundOff } = await import("./wake");
    if (await stopIfBackgroundOff(service, row)) return false;
  }
  // A `retryable` turn carries a checkpoint and waits on nobody: for a turn
  // started server-side (PR review, routine, automation) there is no
  // interactive client to press "Retry", so the drain is the only thing
  // that can resume it, reading with the service client.
  const result = await executeNumoTurn({
    turnId: row.id,
    readClient: service,
    ...(row.status === "retryable" ? { allowRetryable: true } : {}),
    ...(deadlineAt !== undefined ? { deadlineAt } : {}),
  });
  return result.status !== "not_claimed";
}

/**
 * Run the one turn a previous job handed off (MIN-1010), in this new job.
 * A turn that is no longer waiting, or that the minute clock claimed first,
 * is left alone.
 */
export async function runHandedOffNumoTurn(
  turnId: string,
  options?: { deadlineAt?: number },
): Promise<{ claimed: boolean }> {
  const service = getServiceClient();
  const { data, error } = await service.from("numo_assistant_turns")
    .select("id, status, user_id, conversation_id, request_id")
    .eq("id", turnId)
    .eq("status", "queued")
    // No `not_before` filter: the handoff stamped it with the database clock,
    // which `claim_numo_turn` checks. This function's clock may lag behind.
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { claimed: false };
  const row = data as QueuedNumoTurnRow;
  const { wakeTurnIds } = await import("./wake");
  const wakes = await wakeTurnIds(service, [row.id]);
  return { claimed: await runQueuedNumoTurn(service, row, wakes.has(row.id), options?.deadlineAt) };
}
