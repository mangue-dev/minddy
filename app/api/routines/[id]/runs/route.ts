import { NextResponse, type NextRequest } from "next/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getRoutineForUser } from "@/lib/server/routines";
import { getResolvedBilling } from "@/lib/server/billing-accounts";
import { routineRunUsagePercent } from "@/lib/routine-run-metrics";
import { routineRanLate } from "@/lib/routine-schedule";
import { occurrencesForRoutine } from "@/lib/server/routine-occurrences";
import { routineOccurrenceSpend } from "@/lib/server/routine-spend";
import { routineRunStatus } from "@/lib/server/routine-runs";
import { codeRunsOf } from "@/lib/server/code-sessions/routine-runs";
import { getServiceClient } from "@/lib/supabase-service";
import type { NumoTurnStatus } from "@/lib/assistant-types";
import { decodeNumoError } from "@/lib/server/numo/error-content";
import { decodeNumoTurnOutcome } from "@/lib/server/numo/final-content";

/**
 * Routine execution history: one row per Numo occurrence, and one per run of
 * a code agent (MIN-1362). Project members may read outcomes, while exact
 * usage percentages and a code agent's conversation remain owner-only.
 */

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, ctx: RouteContext) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;

  const found = await getRoutineForUser(id, auth.user.id);
  if (!found) return NextResponse.json({ error: "routineNotFound" }, { status: 404 });

  const [occurrences, codeRuns, billing] = await Promise.all([
    occurrencesForRoutine(id),
    codeRunsOf(id),
    found.isOwner
      ? getResolvedBilling(found.routine.owner_id)
      : Promise.resolve(null),
  ]);
  const includedUsageUsd = billing?.plan.includedUsageUsd ?? 0;
  const service = getServiceClient();
  const conversationIds = occurrences.map((occurrence) => occurrence.conversation_id);
  const [turnResult, spend] = await Promise.all([
    conversationIds.length
      ? service.from("numo_assistant_turns")
          .select("*")
          .in("conversation_id", conversationIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    routineOccurrenceSpend(service, conversationIds),
  ]);
  if (turnResult.error) throw new Error(turnResult.error.message);
  const allTurns = (turnResult.data ?? []) as Array<Record<string, unknown>>;
  const turns = new Map<string, Record<string, unknown>>();
  for (const turn of allTurns) {
    const conversationId = turn.conversation_id as string;
    if (!turns.has(conversationId)) turns.set(conversationId, turn);
  }
  const numoRuns = await Promise.all(occurrences.map(async (occurrence) => {
    const turn = turns.get(occurrence.conversation_id) ?? null;
    const status = (turn?.status as NumoTurnStatus | undefined) ?? null;
    const createdAt = occurrence.scheduled_for ?? occurrence.created_at;
    return {
      id: occurrence.id,
      kind: "numo",
      project_id: found.routine.project_id,
      issue_id: null,
      status: routineRunStatus(status, occurrence.error_code ?? null),
      numo_status: status,
      model: turn?.model ?? null,
      model_forced: false,
      reasoning_level: turn?.reasoning_level ?? null,
      key_mode: null,
      triggered_by: "routine",
      prompt: found.routine.prompt,
      title: found.routine.title,
      // The owner's spend, like its percentage, is the owner's (MIN-1106).
      cost_usd: found.isOwner ? spend.get(occurrence.conversation_id)?.totalUsd ?? 0 : null,
      outcome: turn ? await decodeNumoTurnOutcome(found.routine.owner_id,
        turn.id as string, turn.outcome as string | null, auth.user.id) : null,
      // An admission error a later turn superseded is history: the turn's
      // own error (or none) describes the run.
      error_message: turn
        ? await decodeNumoError(found.routine.owner_id,
            "numo_assistant_turns", turn.id as string,
            turn.error_message as string | null, auth.user.id)
        : occurrence.error_message ?? null,
      started_at: turn?.started_at ?? null,
      completed_at: turn?.completed_at ?? null,
      created_at: createdAt,
      updated_at: turn?.updated_at ?? occurrence.updated_at,
      awaiting_input: status === "waiting_input",
      origin: occurrence.origin,
      event_id: occurrence.event_id ?? null,
      subject_id: occurrence.subject_id ?? null,
      subject_type: occurrence.subject_type ?? null,
      scheduled_for: occurrence.scheduled_for,
      // Claimed well after its time: no scheduler ran then (MIN-865).
      ran_late: routineRanLate(occurrence.origin, occurrence.scheduled_for, occurrence.created_at),
      conversation_id: occurrence.conversation_id,
      numo_conversation_id: occurrence.conversation_id,
      usage_percent: found.isOwner && turn
        ? routineRunUsagePercent({
            costUsd: spend.get(occurrence.conversation_id)?.platformUsd ?? 0,
            includedUsageUsd,
            keyMode: "platform",
            isOwner: true,
          })
        : null,
    };
  }));

  const codeRows = codeRuns.map((run) => ({
    id: run.id,
    kind: "code",
    project_id: found.routine.project_id,
    issue_id: null,
    status: run.status === "starting" ? "queued" : run.status,
    numo_status: null,
    model: run.model,
    model_forced: false,
    reasoning_level: null,
    key_mode: null,
    triggered_by: "routine",
    prompt: null,
    title: found.routine.title,
    // It runs on the owner's own subscription: minddy measures nothing.
    cost_usd: null,
    usage_percent: null,
    outcome: null,
    error_message: null,
    error_code: run.errorCode,
    started_at: run.startedAt,
    completed_at: run.endedAt,
    created_at: run.createdAt,
    updated_at: run.endedAt ?? run.startedAt ?? run.createdAt,
    awaiting_input: false,
    origin: run.origin,
    scheduled_for: run.scheduledFor,
    ran_late: run.startedAt !== null && routineRanLate(run.origin, run.scheduledFor, run.startedAt),
    conversation_id: null,
    numo_conversation_id: null,
    code_session_id: found.isOwner ? run.sessionId : null,
  }));

  const runs = [...numoRuns, ...codeRows].sort(
    (left, right) => Date.parse(String(right.created_at)) - Date.parse(String(left.created_at)),
  );
  return NextResponse.json({ runs });
}
