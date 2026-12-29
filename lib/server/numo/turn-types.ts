import "server-only";

import { type AiRouting } from "@/lib/ai-router";
import type { AiProviderChoice } from "@/lib/ai-surfaces";
import { type AdminSessionGrant } from "@/lib/server/assistant/admin-tools";
import type { AssistantPageContext, NumoTurnStatus } from "@/lib/assistant-types";
import type { ReasoningLevel } from "@/lib/agent-reasoning";
import type { NumoDefaultStatus } from "@/lib/numo-default-status";
import { type BillingPlanId } from "@/lib/billing-plans";
import { type ProcessChatCheckpoint } from "@/lib/server/assistant/loop";
import { type NumoReminderIntent } from "./watch-prompt";

export interface NumoTurnIntent {
  /** Public help uses the same billing and durable lifecycle, with restricted tools. */
  documentation?: Omit<NonNullable<AssistantPageContext["documentation"]>, "locale">;
  projectId: string | null;
  locale: string;
  timezone: string;
  numoDefaultStatus: NumoDefaultStatus;
  /** Always true since the admin switch was removed (MIN-733); turns queued before may carry false. */
  webSearchEnabled: boolean;
  /**
   * The user's "Let Numo remember things" switch when the turn was admitted
   * (MIN-915). Absent on turns queued before it existed: on, its default.
   */
  memoryEnabled?: boolean;
  /**
   * The conversation's provider (MIN-826), frozen with its model: `minddy` or
   * a credential provider. Absent follows the Numo usage route.
   */
  provider?: AiProviderChoice;
  /** Preserve comment-origin semantics for activity. */
  triggerSource?: "chat" | "mention";
  /** Reads of the attached project only (MIN-1106, start-intent.ts). */
  readOnlyProject?: boolean;
  /**
   * The reply is posted on the forge, outside minddy (MIN-1253): a mention on
   * a pull request, from the app or from the forge.
   */
  repliesOnForge?: boolean;
  /** Routine operation identity; the turn id is the occurrence identity. */
  routineId?: string | null;
  routineOrigin?: "scheduled" | "manual" | "event" | "database" | null;
  routineProvenance?: { eventId: string; subjectId: string; subjectType: "issue" | "page" | "feedback"; causeRoutineIds?: string[]; emptiedStatus?: string } | null;
  routineScheduledFor?: string | null;
  /** Shared cap across every generation of the operation. */
  operationBudgetUsd?: number | null;
  /** User-facing percentage retained in the same unit as routine settings. */
  operationBudgetPercent?: number | null;
  /**
   * The administrator session a chat turn was admitted from (MIN-829). Only
   * the chat route sets it, after `isAdminUser`; the turn re-verifies it
   * before offering the admin tools, and each admin call verifies it again.
   */
  adminSession?: AdminSessionGrant | null;
  /**
   * A background turn (MIN-929): the batch of workspace events that woke
   * Numo. The turn runs unattended, under the background guard.
   */
  wake?: { batchId: string } | null;
  /**
   * A reminder the user set (MIN-923) that fired with the action `act`. The
   * turn runs unattended: no memory writes, no tool that waits for an
   * answer, no reminder tools, and no sensitive action.
   *
   * With `recurring` (MIN-953) it is one occurrence of a recurring reminder:
   * it runs under the background guard instead, where a sensitive action
   * passes only when the user granted its category to this reminder.
   */
  reminder?: NumoReminderIntent | null;
  /**
   * The task tier the Auto router chose for this turn (MIN-1097), frozen
   * with its model. Absent when an explicit model runs, and on turns queued
   * before the router.
   */
  routing?: AiRouting | null;
}

export type NumoTurnCheckpoint =
  | ProcessChatCheckpoint
  | { phase: "user_wait" | "done" };

export interface NumoTurn {
  id: string;
  conversation_id: string;
  user_id: string;
  request_id: string;
  run_id: string;
  status: NumoTurnStatus;
  intent: NumoTurnIntent;
  checkpoint: NumoTurnCheckpoint;
  model: string | null;
  reasoning_level: ReasoningLevel | null;
  claim_token: string | null;
  claimed_at: string | null;
  attempts: number;
  last_event_seq: number;
  cost_usd: number;
  outcome: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface BeginNumoTurnInput {
  conversationId: string;
  userId: string;
  requestId: string;
  runId: string;
  intent: NumoTurnIntent;
  model: string;
  reasoningLevel: ReasoningLevel;
  content: string | null;
  context: AssistantPageContext | null;
  metadata: Record<string, unknown>;
}

export type ExecuteNumoTurnResult =
  | { status: "not_claimed" }
  | {
    status: NumoTurnStatus;
    turn: NumoTurn;
    /** The turn ended `completed` because the usage budget ran out. */
    usageExhausted?: true;
  };

export class NumoClaimLostError extends Error {
  constructor() {
    super("Numo turn execution claim was lost");
    this.name = "NumoClaimLostError";
  }
}

export interface NumoUsageExhaustedDetails {
  cause: "account" | "routine_cap";
  percent: number;
  resetsAt: string | null;
  nextPlanId: BillingPlanId | null;
  byok: boolean;
  routineId: string | null;
}

export class NumoUsageExhaustedError extends Error {
  constructor(readonly details: NumoUsageExhaustedDetails) {
    super("Numo operation usage budget exhausted");
    this.name = "NumoUsageExhaustedError";
  }
}

export function compositeRow<T>(data: unknown): T | null {
  if (Array.isArray(data)) return (data[0] as T | undefined) ?? null;
  return (data as T | null) ?? null;
}
