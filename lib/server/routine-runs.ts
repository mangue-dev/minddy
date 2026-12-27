import "server-only";
import { decodeNumoError } from "@/lib/server/numo/error-content";
import { decodeNumoTurnOutcome, hydrateNumoFinalMessages } from
  "@/lib/server/numo/final-content";
import { hydrateNumoUserMessages } from
  "@/lib/server/numo/user-message-content";
import { hydrateNumoToolMessages } from "@/lib/server/numo/tool-content";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { NumoTurnStatus } from "@/lib/assistant-types";
import { getServiceClient } from "@/lib/supabase-service";
import {
  occurrencesForRoutine,
  type NumoRoutineOccurrence,
} from "@/lib/server/routine-occurrences";
import { routineOccurrenceSpend, type RoutineOccurrenceSpend } from "./routine-spend";
import { readNumoNotesForTurns } from "./numo-note-content";
import { codeRunsOf, type CodeRoutineRun } from "@/lib/server/code-sessions/routine-runs";
import type { CodeRoutineError } from "@/lib/code-agent/routine-settings";
import type { Routine } from "@/lib/server/routines";

/**
 * Read-only Numo access to routine runs (MIN-589). Occurrence rows and their
 * durable turns are read through the service client after the caller's access
 * to the routine was checked (`getRoutineForUser`); the conversation transcript
 * goes through the caller's RLS client, so it stays private to the routine's
 * owner exactly like every other Numo conversation.
 */

/** Transcript clamping lives here so `ROUTINE_RUNS_TOOL_RESULT_CHAR_LIMIT`
 * (declared with the other routine result ceilings in
 * `lib/server/assistant/routine-tool-result.ts`) never truncates mid-run. */
const MAX_TRANSCRIPT_MESSAGES = 120;
const MAX_MESSAGE_CHARS = 1_500;
const MAX_LIST_RUNS = 50;

export interface RoutineRunSummary {
  id: string;
  /** "code": a code agent on the owner's computer (MIN-1362), with no occurrence to read. */
  kind: "numo" | "code";
  origin: "scheduled" | "manual" | "event" | "database";
  event_id?: number | null;
  subject_id?: string | null;
  subject_type?: "issue" | "page" | "feedback" | null;
  scheduled_for: string | null;
  created_at: string;
  /** waiting: the code agent's computer is off. missed: it stayed off. */
  status: "queued" | "running" | "completed" | "failed" | "canceled" | "waiting" | "missed";
  /** Raw durable-turn state; waiting_input means paused for owner validation. */
  numo_status: NumoTurnStatus | null;
  waiting_input: boolean;
  outcome: string | null;
  error_message: string | null;
  cost_usd: number | null;
  started_at: string | null;
  completed_at: string | null;
  conversation_id: string | null;
  /** The code agent's conversation and why it did not start. */
  code_session_id?: string | null;
  error_code?: CodeRoutineError | null;
}

export interface RoutineOccurrenceDetail {
  occurrence: RoutineRunSummary;
  /** Present when the caller is the routine's owner (RLS-guarded reads). */
  transcript: {
    /** What the occurrence said and decided, oldest first. */
    messages: Array<{ role: string; content: string; created_at: string }>;
    /** Tool calls summarized — the actions, not their raw payloads. */
    actions: Array<{ tool_name: string; summary: string; created_at: string }>;
    truncated: boolean;
  } | null;
  transcript_note: string | null;
}

type OccurrenceRunStatus = Exclude<RoutineRunSummary["status"], "waiting" | "missed">;

/**
 * Durable turn state → run status, shared with the Routines tab run list
 * (`app/api/routines/[id]/runs`). Exhaustive, so a new turn state cannot fall
 * through to "running" forever.
 */
const RUN_STATUS_FOR_TURN: Record<NumoTurnStatus, OccurrenceRunStatus> = {
  queued: "queued",
  // Waits for the drain to pick it up again, exactly like a queued turn.
  retryable: "queued",
  running: "running",
  // Still active: the paused state is reported by `waiting_input`.
  waiting_input: "running",
  // Active until the worker acknowledges the stop.
  stopping: "running",
  completed: "completed",
  failed: "failed",
  // A run parked on an interrupted tool call before MIN-1011: the drain
  // resumes it within a minute, like a retryable turn.
  reconciling: "queued",
  stopped: "canceled",
};

/**
 * The run status of an occurrence. Without a turn, the occurrence is still
 * waiting for admission, unless admission failed. Once a turn exists (a retry
 * admitted one), the turn's own state is the truth.
 */
export function routineRunStatus(
  status: NumoTurnStatus | null,
  admissionErrorCode: string | null = null,
): OccurrenceRunStatus {
  if (status) return RUN_STATUS_FOR_TURN[status];
  return admissionErrorCode ? "failed" : "queued";
}

function turnForConversation(
  turns: Array<Record<string, unknown>>,
  conversationId: string,
): Record<string, unknown> | null {
  return turns.find((turn) => turn.conversation_id === conversationId) ?? null;
}

interface OccurrenceContext {
  turns: Array<Record<string, unknown>>;
  spend: Map<string, RoutineOccurrenceSpend>;
}

function runSummary(
  occurrence: NumoRoutineOccurrence,
  { turns, spend }: OccurrenceContext,
): RoutineRunSummary {
  const turn = turnForConversation(turns, occurrence.conversation_id);
  const status = (turn?.status as NumoTurnStatus | undefined) ?? null;
  return {
    id: occurrence.id,
    kind: "numo",
    origin: occurrence.origin,
    event_id: occurrence.event_id ?? null,
    subject_id: occurrence.subject_id ?? null,
    subject_type: occurrence.subject_type ?? null,
    scheduled_for: occurrence.scheduled_for,
    created_at: occurrence.scheduled_for ?? occurrence.created_at,
    status: routineRunStatus(status, occurrence.error_code ?? null),
    numo_status: status,
    waiting_input: status === "waiting_input",
    outcome: (turn?.outcome as string | null) ?? null,
    // Like the status: an admission error a later turn superseded is history.
    error_message: turn
      ? (turn.error_message as string | null) ?? null
      : occurrence.error_message ?? null,
    cost_usd: turn ? spend.get(occurrence.conversation_id)?.totalUsd ?? 0 : null,
    started_at: (turn?.started_at as string | null) ?? null,
    completed_at: (turn?.completed_at as string | null) ?? null,
    conversation_id: occurrence.conversation_id,
  };
}

async function occurrenceContext(
  service: SupabaseClient,
  occurrences: NumoRoutineOccurrence[],
  ownerId: string,
): Promise<OccurrenceContext> {
  const conversationIds = occurrences.map((occurrence) => occurrence.conversation_id);
  // Started beside the turn read; a turn read failure is still reported first.
  const spendRead = routineOccurrenceSpend(service, conversationIds);
  void spendRead.catch(() => {});
  const turns = await occurrenceTurns(service, conversationIds, ownerId);
  const spend = await spendRead;
  return { turns, spend };
}

/** The turns of these occurrence conversations, newest first, outcomes decoded. */
async function occurrenceTurns(
  service: SupabaseClient,
  conversationIds: string[],
  ownerId: string,
): Promise<Array<Record<string, unknown>>> {
  const turnResult = conversationIds.length
    ? await service
        .from("numo_assistant_turns")
        .select(
          "id, conversation_id, status, outcome, error_message, cost_usd, started_at, completed_at",
        )
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false })
    : { data: [], error: null };
  if (turnResult.error) throw new Error(turnResult.error.message);
  return Promise.all(
    ((turnResult.data ?? []) as Array<Record<string, unknown>>)
    .map(async (turn) => ({ ...turn,
      outcome: await decodeNumoTurnOutcome(ownerId,
        turn.id as string, turn.outcome as string | null),
      error_message: await decodeNumoError(ownerId, "numo_assistant_turns",
        turn.id as string, turn.error_message as string | null),
    })));
}

function codeRunSummary(run: CodeRoutineRun): RoutineRunSummary {
  return {
    id: run.id, kind: "code", origin: run.origin, scheduled_for: run.scheduledFor, created_at: run.createdAt,
    status: run.status === "starting" ? "queued" : run.status,
    numo_status: null, waiting_input: false, outcome: null, error_message: null, error_code: run.errorCode,
    // On the owner's own subscription, which minddy does not measure.
    cost_usd: null,
    started_at: run.startedAt, completed_at: run.endedAt, conversation_id: null, code_session_id: run.sessionId,
  };
}

/** Run history of one routine, most recent first. Caller access is checked. */
export async function routineRunSummaries(
  routine: Routine,
  limit = 20,
): Promise<RoutineRunSummary[]> {
  const capped = Math.max(1, Math.min(limit, MAX_LIST_RUNS));
  const [found, codeRuns] = await Promise.all([occurrencesForRoutine(routine.id, capped), codeRunsOf(routine.id, capped)]);
  const occurrences = found.toReversed();
  const context = await occurrenceContext(getServiceClient(), occurrences,
    routine.owner_id);
  return [...occurrences.map((occurrence) => runSummary(occurrence, context)), ...codeRuns.map(codeRunSummary)]
    .sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at))
    .slice(0, capped);
}

/** How many earlier occurrences an occurrence's prompt recalls (MIN-1068). */
const HISTORY_OCCURRENCES = 5;

/**
 * What the earlier occurrences of a routine found and told its owner, newest
 * first, for the prompt of the occurrence running in `currentConversationId`
 * (MIN-1068). Without it each occurrence starts blank, so a routine watching
 * an upcoming event found the same answer and notified the owner every day.
 * Read with the service client inside the routine's own turn, for its owner.
 */
export async function routineHistoryForPrompt(input: {
  routineId: string;
  ownerId: string;
  currentConversationId: string;
}): Promise<RoutineHistoryEntry[]> {
  const service = getServiceClient();
  const occurrences = (await occurrencesForRoutine(input.routineId,
    HISTORY_OCCURRENCES + 1))
    .filter((occurrence) => occurrence.conversation_id !== input.currentConversationId)
    .slice(0, HISTORY_OCCURRENCES);
  if (!occurrences.length) return [];
  const turns = await occurrenceTurns(service,
    occurrences.map((occurrence) => occurrence.conversation_id), input.ownerId);
  const notes = await readNumoNotesForTurns(service,
    turns.map((turn) => turn.id as string), input.ownerId);
  if (notes === null) throw new Error("Routine notes unavailable");
  const conversationOfTurn = new Map(turns.map((turn) =>
    [turn.id as string, turn.conversation_id as string]));
  return occurrences.map((occurrence) => {
    const turn = turnForConversation(turns, occurrence.conversation_id);
    const status = (turn?.status as NumoTurnStatus | undefined) ?? null;
    return {
      ranAt: occurrence.scheduled_for ?? occurrence.created_at,
      status: routineRunStatus(status, occurrence.error_code ?? null),
      outcome: (turn?.outcome as string | null) ?? null,
      notes: notes
        .filter((note) => conversationOfTurn.get(note.turnId) === occurrence.conversation_id)
        .map(({ title, body }) => ({ title, body })),
    };
  });
}

export interface RoutineHistoryEntry {
  ranAt: string;
  status: OccurrenceRunStatus;
  outcome: string | null;
  notes: Array<{ title: string; body: string }>;
}

function clampContent(content: unknown): string {
  const text = typeof content === "string" ? content : JSON.stringify(content ?? null);
  if (text.length <= MAX_MESSAGE_CHARS) return text;
  return `${text.slice(0, MAX_MESSAGE_CHARS)}… [truncated]`;
}

const PRIVATE_TRANSCRIPT_NOTE =
  "The conversation of this occurrence is private to the routine's owner; only the run state is shown.";

/**
 * One occurrence in full. `transcript` is present only when the routine's
 * owner asks — for anyone else the tool still exposes the run state and
 * outcome. The check is on `viewerId` (MIN-1106): many Numo turns read with
 * the service client, which RLS does not restrict.
 */
export async function routineOccurrenceDetail(input: {
  routine: Routine;
  occurrence: NumoRoutineOccurrence;
  readClient: SupabaseClient;
  viewerId: string;
}): Promise<RoutineOccurrenceDetail> {
  const context = await occurrenceContext(getServiceClient(), [input.occurrence],
    input.routine.owner_id);
  const occurrence = runSummary(input.occurrence, context);
  if (input.viewerId !== input.routine.owner_id) {
    return { occurrence, transcript: null, transcript_note: PRIVATE_TRANSCRIPT_NOTE };
  }

  const { data: identity } = await input.readClient
    .from("numo_conversation_ids")
    .select("id")
    .eq("assistant_id", input.occurrence.conversation_id)
    .maybeSingle();
  if (!identity) {
    return {
      occurrence,
      transcript: null,
      transcript_note: "The conversation of this occurrence is not readable here.",
    };
  }

  const { data, error } = await input.readClient
    .from("numo_messages")
    .select("id, source, role, kind, content, metadata, tool_name, created_at")
    .eq("conversation_id", identity.id as string)
    .eq("source", "assistant")
    .neq("role", "tool")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = await hydrateNumoToolMessages(input.readClient,
    await hydrateNumoFinalMessages(input.readClient,
      await hydrateNumoUserMessages(input.readClient,
        (data ?? []) as Array<Record<string, unknown>>,
        input.routine.owner_id), input.routine.owner_id),
    input.routine.owner_id);
  const messages = rows
    .filter((row) => row.kind !== "action")
    .map((row) => ({
      role: String(row.role ?? "assistant"),
      content: clampContent(row.content),
      created_at: String(row.created_at ?? ""),
    }));
  const actions = rows
    .filter((row) => row.kind === "action")
    .map((row) => ({
      tool_name: String(row.tool_name ?? "tool"),
      summary: clampContent(row.content),
      created_at: String(row.created_at ?? ""),
    }));

  const readable = messages.length > 0 || actions.length > 0;
  const truncated = rows.length > MAX_TRANSCRIPT_MESSAGES;
  return {
    occurrence,
    transcript: readable
      ? {
          messages: truncated ? messages.slice(-MAX_TRANSCRIPT_MESSAGES) : messages,
          actions: truncated ? actions.slice(-MAX_TRANSCRIPT_MESSAGES) : actions,
          truncated,
        }
      : null,
    transcript_note: readable
      ? truncated
        ? "Oldest entries were dropped; the conversation continues further back."
        : null
      : PRIVATE_TRANSCRIPT_NOTE,
  };
}
