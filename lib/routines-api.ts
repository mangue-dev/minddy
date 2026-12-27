import { trackEvent } from "./analytics";
import { lengthBucket } from "./analytics-sanitize";
import type { AssistantMention, NumoTurnStatus } from "./assistant-types";
import type { CodeRoutineError, CodeRoutineSettings } from "./code-agent/routine-settings";
import type { ReasoningLevel } from "./agent-reasoning";
import { DEFAULT_MAX_SPEND_PERCENT } from "./routine-budget";
import type { RoutineFrequency } from "./routine-schedule";
import { fetchSeeded } from "./server-seed";
import type { RoutineWorkflow } from "./workflows/routine";

/**
 * ROUTINES client (MIN-185) — the HTTP gate, browser side.
 *
 * Same form as `lib/agent-api.ts`: bare fetchers which raise a
 * `RoutineApiError` carrying the `code` business the road. It is this code that
 * the screen translates — `ownerOnly`, `unknownTimezone` — rather
 * than the English message from the server.
 */

/** API error that keeps the `code` from the route, for the UI to translate. */
export class RoutineApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "RoutineApiError";
    this.code = code;
  }
}

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const payload = data as
      | { error?: string; code?: string }
      | null;
    throw new RoutineApiError(
      payload?.error || text.trim() || "Request failed",
      payload?.code,
    );
  }
  return data as T;
}

/** A routine, as the API renders it. */
export interface Routine {
  id: string;
  project_id: string;
  owner_id: string;
  title: string;
  prompt: string;
  prompt_mentions: AssistantMention[];
  /** What its code agent runs with (MIN-1362); null when Numo runs it. */
  code_settings?: CodeRoutineSettings | null;
  /** The workflow that agent follows (MIN-1284). */
  workflow?: RoutineWorkflow | null;
  base_branch: string | null;
  /** Share of the monthly budget that ONE passage can spend (1–100; 100 = without
 * own ceiling, only the account quota limits). */
  max_spend_percent: number;
  trigger?: import("./routine-triggers").RoutineTrigger;
  trigger_type?: "schedule" | "event" | "database";
  trigger_revision?: number;
  legacy_source_key?: string | null;
  waiting_count?: number;
  trigger_error?: string | null;
  frequency: RoutineFrequency;
  hour: number;
  minute: number;
  weekdays: number[];
  days_of_month: number[];
  timezone: string;
  enabled: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  /** CODE of the last missed passage (`quota`, `launchFailed`…), translated by the UI. */
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

/** What a creation sends — the same form the factory expects. */
export interface RoutineInput {
  projectId: string;
  /** No title: minddy writes it from the instruction (see `titleFor`). */
  prompt: string;
  promptMentions?: AssistantMention[];
  /** Runs a code agent on the owner's computer instead of Numo; null goes back to Numo. */
  code?: CodeRoutineSettings | null;
  /** The workflow that agent follows (MIN-1284): one of minddy's by its name, or the project's by its id. */
  workflow?: string | null;
  /** Per-occurrence cap as a percentage of monthly usage. Default: 15. */
  maxSpendPercent?: number;
  trigger?: import("./routine-triggers").RoutineTrigger;
  frequency?: RoutineFrequency;
  hour?: number;
  minute?: number;
  weekdays?: number[] | null;
  daysOfMonth?: number[] | null;
  timezone: string;
}

/** One run of a routine — a Numo conversation or a code agent's (MIN-1362) — as the run list reads it. */
export interface RoutineRunSummary {
  id: string;
  kind: "numo" | "code";
  project_id: string;
  issue_id: string | null;
  /** `waiting` and `missed`: a code agent whose computer was off. */
  status: "queued" | "running" | "completed" | "failed" | "canceled" | "waiting" | "missed";
  numo_status: NumoTurnStatus | null;
  model: string | null;
  model_forced: boolean;
  reasoning_level: ReasoningLevel | null;
  key_mode: null;
  triggered_by: "routine";
  prompt: string | null;
  title?: string | null;
  /** The owner's spend; null for any other member. */
  cost_usd: number | null;
  outcome: string | null;
  error_message: string | null;
  started_at?: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  /** The occurrence paused on a question for its owner. */
  awaiting_input: boolean;
  /** Share of the owner's included monthly usage; owner-only. */
  usage_percent?: number | null;
  numo_conversation_id: string | null;
  /** A code run's conversation, its owner's alone. */
  code_session_id?: string | null;
  /** Why a code run did not start, translated by the UI. */
  error_code?: CodeRoutineError | null;
  conversation_id?: string | null;
  origin: "scheduled" | "manual" | "event" | "database" | null;
  event_id?: number | null;
  subject_id?: string | null;
  subject_type?: "issue" | "page" | "feedback" | null;
  scheduled_for?: string | null;
  /** A scheduled occurrence that started well after its time, because no scheduler ran then. */
  ran_late?: boolean;
}

export async function fetchRoutinesApi(): Promise<{ routines: Routine[] }> {
  return parseJson(await fetchSeeded("/api/routines"));
}

export async function createRoutineApi(
  input: RoutineInput,
): Promise<{ routine: Routine }> {
  // Measure the shape of the gesture, never the instruction itself.
  trackEvent("routine_created", {
    frequency: input.frequency ?? "event",
    trigger_type: input.trigger?.type ?? "schedule",
    mode: input.code ? "code" : "chat",
    // The chosen spending limit: this is the setting we want to know if it
    // is TOUCHED, and in what sense — a defect that no one moves is not
    // the correct default.
    spend_cap_percent: input.maxSpendPercent ?? DEFAULT_MAX_SPEND_PERCENT,
    prompt_length_bucket: lengthBucket(input.prompt),
  });
  return parseJson(
    await fetch("/api/routines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function updateRoutineApi(
  routineId: string,
  patch: Partial<Omit<RoutineInput, "projectId">> & {
    enabled?: boolean;
    /** The version of the project's workflow the owner read and accepts. */
    workflowVersion?: number;
  },
): Promise<{ routine: Routine }> {
  return parseJson(
    await fetch(`/api/routines/${routineId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
  );
}

export async function deleteRoutineApi(routineId: string): Promise<{ ok: true }> {
  return parseJson(await fetch(`/api/routines/${routineId}`, { method: "DELETE" }));
}

/** “Previous Runs” — the runs of the routine, with the most recent one at the top. */
export async function fetchRoutineRunsApi(
  routineId: string,
): Promise<{ runs: RoutineRunSummary[] }> {
  return parseJson(await fetch(`/api/routines/${routineId}/runs`));
}

/** “Launch now”: a move outside of the calendar, without moving the deadline. */
export async function runRoutineNowApi(
  routineId: string,
): Promise<{ occurrence?: { id: string; conversation_id: string }; run?: { id: string } }> {
  trackEvent("routine_run_now", {});
  return parseJson(
    await fetch(`/api/routines/${routineId}/run`, { method: "POST" }),
  );
}
