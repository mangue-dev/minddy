import { defaultTierOfCallKey, type AiRouting } from "@/lib/ai-router";
import { withEventActor, withRoutineCause } from "@/lib/server/supabase-fetch";
import "server-only";
import { assertAiAllowedInBackground, assertAiConsent, runAsBackgroundAiWork } from "@/lib/server/ai-consent";
import { markdownForReader } from "@/lib/server/mention-access";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AiProviderChoice } from "@/lib/ai-surfaces";
import {
  ADMIN_ASSISTANT_TOOLS,
  ADMIN_BACKGROUND_GRANT,
  ADMIN_PROMPT_BLOCK,
  BACKGROUND_ADMIN_PROMPT_BLOCK,
  REMINDER_ADMIN_PROMPT_BLOCK,
  ROUTINE_ADMIN_LIMIT_PROMPT_LINE,
  adminGrantIsLive,
  type AdminGrant,
  type AdminSessionGrant,
} from "@/lib/server/assistant/admin-tools";
import { ChosenProviderUnavailableError, ProviderRequestError, captureBackgroundException } from "@/lib/server/ai-provider-errors";

import type {
  AssistantMention,
  AssistantPageContext,
  NumoTurnStatus,
} from "@/lib/assistant-types";
import type { ReasoningLevel } from "@/lib/agent-reasoning";
import type { AttachmentInput } from "@/lib/types";
import type { NumoDefaultStatus } from "@/lib/numo-default-status";
import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess } from "@/lib/server/project-access";
import { BULK_WRITE_CONCURRENCY, mapWithConcurrency } from "@/lib/map-with-concurrency";
import { resolveAiRuntime, type ResolvedAiRuntime } from "@/lib/server/ai-runtime";
import { recordAiUsage, spentFromNumoOperation } from "@/lib/server/ai-usage";
import { getUserUsage } from "@/lib/server/usage";
import { isPlanLimitError } from "@/lib/server/plan-limit-error";
import { nextBillingPlanId, type BillingPlanId } from "@/lib/billing-plans";
import { isManagedAiEnabled } from "@/lib/managed-services";
import { gatherProjectPromptContext } from "@/lib/server/assistant/prompt-context";
import { buildAttachmentParts } from "@/lib/server/assistant/attachment-parts";
import type { PromptAttachment } from "@/lib/server/assistant/attachment-parts";
import {
  buildClockBlock,
  buildProjectSnapshotBlock,
  buildGlobalSystemPrompt,
  buildPageContextBlock,
  buildSystemPrompt,
} from "@/lib/server/assistant/prompt";
import {
  deferredToolsCatalog,
  loadedToolNames,
  searchToolsDefinition,
  splitToolPool,
} from "@/lib/server/assistant/tool-loading";
import { authorizedSkillsNotes } from "@/lib/server/assistant/skills";
import { buildDocumentationHelpPrompt } from "@/lib/server/assistant/documentation-help";
import { sanitizeAssistantMessageContent } from "@/lib/server/assistant/sanitize";
import { replayedToolResult, toolCallArgumentsById } from "@/lib/server/assistant/tool-result-serialization";
import {
  CONVERSATION_ASSISTANT_TOOLS,
  type AssistantToolDef,
} from "@/lib/server/assistant/tools";
import { readerToolSet } from "@/lib/server/assistant/tool-capabilities";
import {
  JOURNAL_TOOLS,
  MEMORY_TOOLS,
  REMINDER_TOOLS,
  REMINDER_WRITE_TOOLS,
  ROUTINE_EXCLUDED_TOOLS,
  WAITS_FOR_USER_TOOLS,
  numoToolPolicy,
} from "@/lib/server/assistant/tool-policy";
import {
  AmbiguousToolExecutionError,
  NumoCompletionError,
  providerInputModalities,
  modelSupportsCaching,
  processChat,
  type ChatContentPart,
  type ChatMessage,
  type ProcessChatCheckpoint,
  type StoredMessageOrigin,
  type ToolExecutionLedger,
} from "@/lib/server/assistant/loop";
import { COMPACTION_TOOL_NAME } from "@/lib/server/assistant/context-compaction";
import { decodeContextSummary, encodeContextSummary,
  shouldProtectContextSummary } from "./context-summary-content";
import type { ToolExecution } from "@/lib/server/assistant/execute-tool";
import { withoutWebSearch } from "@/lib/server/web-search";
import { decodeNumoTurnIntent, encodeNumoTurnIntent,
  shouldProtectNumoTurnIntent } from "./turn-intent-content";
import { encodeNumoUserMessage, hydrateNumoUserMessages,
  shouldProtectNumoUserMessages } from "./user-message-content";
import { decodeNumoFinalMessage, decodeNumoTurnOutcome,
  encodeNumoFinalMessage, encodeNumoTurnOutcome,
  hydrateNumoFinalMessages, shouldProtectNumoFinalContent } from "./final-content";
import { encodeNumoTurnEvent,
  shouldProtectNumoTurnEvents } from "./turn-event-content";
import { decodeNumoError, encodeNumoError,
  shouldProtectNumoErrors } from "./error-content";
import { decodeNumoCheckpoint, encodeNumoCheckpoint,
  encodeNumoToolMessage, hydrateNumoToolMessages,
  shouldProtectNumoToolContent } from "./tool-content";
import { decodeNumoToolOperationValue, encodeNumoToolOperationValue,
  numoToolArgumentsDigest } from "./tool-operation-content";
import type { SafeEmitter } from "@/lib/server/assistant/sse";
import {
  failNumoSurfaceProjection,
  projectNumoSurfaceTurn,
  withNumoSurfaceEmitter,
} from "./surface-projection";
import { notifyRoutineOfNumoTurn } from "@/lib/server/routine-hooks";
import { NUMO_TURN_STATUSES_WITH_DEADLINE } from "./turn-lifecycle";
import { afterOrNow } from "@/lib/server/after-safe";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { numoJobDeadline, numoTurnHandoffAvailable, numoTurnShouldHandOff } from "./job-deadline";
import { loadNumoMemoryPrompt } from "./memory-prompt";
import { loadProjectAiInstructionsPrompt } from "./project-instructions-prompt";
import { touchNumoMemories } from "./memory-content";
import { scheduleHomeBriefRewrite } from "./home-brief";
import { HOME_BRIEF_MESSAGE_META } from "./home-brief-opening";
import { loadNumoJournalPrompt } from "./journal-prompt";
import { NUMO_WAKE_PROMPT_BLOCK } from "./wake-prompt";
import { buildNumoReminderPromptBlock, type NumoReminderIntent } from "./watch-prompt";
import { buildRoutineHistoryPromptBlock } from "./routine-history-prompt";
import { proactiveToolSet } from "@/lib/server/assistant/proactive-guard";
import type { JournalScope, NumoJournalSource } from "./journal-content";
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
  /** Routine operation identity; the turn id is the occurrence identity. */
  routineId?: string | null;
  routineOrigin?: "scheduled" | "manual" | "event" | "database" | null;
  routineProvenance?: { eventId: string; subjectId: string; subjectType: "issue" | "page" | "feedback"; causeRoutineIds?: string[] } | null;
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

class NumoClaimLostError extends Error {
  constructor() {
    super("Numo turn execution claim was lost");
    this.name = "NumoClaimLostError";
  }
}

interface NumoUsageExhaustedDetails {
  cause: "account" | "routine_cap";
  percent: number;
  resetsAt: string | null;
  nextPlanId: BillingPlanId | null;
  byok: boolean;
  routineId: string | null;
}

class NumoUsageExhaustedError extends Error {
  constructor(readonly details: NumoUsageExhaustedDetails) {
    super("Numo operation usage budget exhausted");
    this.name = "NumoUsageExhaustedError";
  }
}

function compositeRow<T>(data: unknown): T | null {
  if (Array.isArray(data)) return (data[0] as T | undefined) ?? null;
  return (data as T | null) ?? null;
}

export async function hydrateNumoTurn<T extends NumoTurn>(row: T,
  actorId: string | null = null): Promise<T> {
  const intent = await decodeNumoTurnIntent(row.intent as unknown as Record<string, unknown>, {
    userId: row.user_id, conversationId: row.conversation_id,
    requestId: row.request_id,
  }, actorId);
  const outcome = await decodeNumoTurnOutcome(row.user_id, row.id,
    row.outcome, actorId);
  const errorMessage = await decodeNumoError(row.user_id,
    "numo_assistant_turns", row.id, row.error_message, actorId);
  const checkpoint = await decodeNumoCheckpoint(row.user_id, row.id,
    (row.checkpoint ?? {}) as unknown as Record<string, unknown>, actorId);
  return { ...row, intent: intent as unknown as NumoTurnIntent,
    checkpoint: checkpoint as unknown as NumoTurnCheckpoint,
    outcome, error_message: errorMessage };
}

function checkpointRecord(checkpoint: NumoTurnCheckpoint): Record<string, unknown> {
  return checkpoint as unknown as Record<string, unknown>;
}

export async function beginNumoTurn(input: BeginNumoTurnInput): Promise<NumoTurn> {
  // A turn runs later, in a job that cannot see the request: the mobile app's
  // AI consent is checked when the turn is admitted (MIN-907). A turn a cron
  // job admits (a routine, a wake) follows the account's answer.
  await assertAiConsent();
  await assertAiAllowedInBackground(input.userId);
  const admissionStartedAt = performance.now();
  const service = getServiceClient();
  const messageId = randomUUID();
  const prepareUserMessage = async () => await shouldProtectNumoUserMessages(service)
    ? encodeNumoUserMessage(input.userId, messageId, {
        content: input.content,
        context: input.context as Record<string, unknown> | null,
        metadata: input.metadata,
        tool_calls: null,
        tool_call_id: null,
        tool_name: null,
      }) : null;
  const prepareIntent = async () => await shouldProtectNumoTurnIntent(service)
    ? encodeNumoTurnIntent(input.userId, input.conversationId,
      input.requestId, input.intent as unknown as Record<string, unknown>)
    : input.intent;
  // The two protected payloads have independent bindings. Prepare both before
  // the authoritative admission RPC instead of serializing their scope reads.
  const [protectedMessage, intent] = await Promise.all([prepareUserMessage(), prepareIntent()]);
  console.info("[numo-chat] timing", { requestId: input.requestId, phase: "admission_protection_prepared",
    admissionElapsedMs: Math.round(performance.now() - admissionStartedAt) });
  const params = {
    p_conversation_id: input.conversationId,
    p_user_id: input.userId,
    p_request_id: input.requestId,
    p_run_id: input.runId,
    p_intent: intent,
    p_model: input.model,
    p_reasoning_level: input.reasoningLevel,
    p_message_id: messageId,
    p_user_payload_version: protectedMessage?.user_payload_version ?? 0,
    p_content: protectedMessage?.content ?? input.content,
    p_context: protectedMessage ? null : input.context,
    p_metadata: protectedMessage ? {} : input.metadata,
  };
  // A turn holds no budget of its own (MIN-869): the account's OpenRouter key
  // caps what concurrent conversations spend together, and the pre-flight
  // refuses a turn once the monthly allowance is used.
  const { data, error } = await service.rpc("begin_numo_turn", params);
  if (error) throw new Error(error.message);
  const turn = compositeRow<NumoTurn>(data);
  if (!turn) throw new Error("Numo turn was not created");
  return hydrateNumoTurn(turn, input.userId);
}

const PERSISTED_EVENT_TYPES = new Set([
  "conversation_id",
  "content_delta",
  "reasoning_start",
  "reasoning_delta",
  "reasoning_end",
  "tool_call_start",
  "tool_call_args_delta",
  "tool_call_complete",
  "message_complete",
  "done",
  "error",
]);

/**
 * Events recorded only for journal readers: the live stream already carries
 * its own copy, which may show a fresh secret once (MIN-343).
 */
const JOURNAL_ONLY_EVENT_TYPES = new Set(["tool_result"]);

/**
 * Past this size a journaled tool result keeps only its outcome: the card
 * shows done, and the turn's final reload brings the full result.
 */
const JOURNAL_TOOL_RESULT_MAX_CHARS = 32_000;

interface DurableEmitter extends SafeEmitter {
  journal(event: string, data: unknown): void;
  flush(): Promise<void>;
  /** A last event for the live reader alone: the journal does not record it. */
  finishLive(event: string, data: unknown): void;
}

const DURABLE_ACTIVITY_FLUSH_MS = 250;

/** Persists replay-safe activity while forwarding the lower-latency live feed. */
export function createDurableNumoEmitter(
  service: SupabaseClient,
  turnId: string,
  live?: SafeEmitter,
  userId?: string,
): DurableEmitter {
  let pendingContent = "";
  // Reasoning deltas are snapshots of the trace so far, not increments: only
  // the LATEST one is worth persisting, and the journal replays it before
  // `reasoning_end` re-states the final text.
  let pendingReasoning: string | null = null;
  let chain = Promise.resolve();
  let closed = false;
  let terminal = false;
  let activityTimer: ReturnType<typeof setTimeout> | null = null;
  const enqueue = (operation: () => Promise<void>) => {
    chain = chain.then(operation).catch(() => {
      // Activity is a replay projection. The durable turn checkpoint remains the
      // authority, so a journal outage must not strand an otherwise valid turn.
      console.error("[numo-turn] activity_append_failed");
    });
  };

  const append = (type: string, payload: unknown) => {
    enqueue(async () => {
      const eventId = randomUUID();
      const clear = payload ?? {};
      if (!clear || typeof clear !== "object" || Array.isArray(clear)) {
        throw new Error("Invalid Numo activity payload");
      }
      let stored = clear as Record<string, unknown>;
      if (await shouldProtectNumoTurnEvents(service)) {
        let owner = userId;
        if (!owner) {
          const turn = await service.from("numo_assistant_turns").select("user_id")
            .eq("id", turnId).maybeSingle();
          if (turn.error || !turn.data?.user_id) {
            throw new Error("Numo activity owner is unavailable");
          }
          owner = turn.data.user_id as string;
        }
        stored = await encodeNumoTurnEvent(owner, turnId, eventId, stored);
      }
      const { error } = await service.rpc("append_numo_turn_event", {
        p_turn_id: turnId,
        p_event_id: eventId,
        p_type: type,
        p_payload: stored,
      });
      if (error) throw new Error(`Numo activity append failed: ${error.message}`);
    });
  };
  const flushContent = () => {
    if (!pendingContent) return;
    const delta = pendingContent;
    pendingContent = "";
    append("content_delta", { delta });
  };

  const flushReasoning = () => {
    if (pendingReasoning === null) return;
    const text = pendingReasoning;
    pendingReasoning = null;
    append("reasoning_delta", { text });
  };

  const flushActivity = () => {
    if (activityTimer) clearTimeout(activityTimer);
    activityTimer = null;
    flushContent();
    flushReasoning();
  };
  const scheduleActivity = () => {
    if (activityTimer || closed || terminal) return;
    // Reconnected readers follow the durable journal rather than the original
    // HTTP stream. Publish partial output while the provider is still running.
    activityTimer = setTimeout(flushActivity, DURABLE_ACTIVITY_FLUSH_MS);
  };

  return {
    emit(event, data) {
      if (closed || terminal) return;
      live?.emit(event, data);
      if (event === "content_delta") {
        const delta = (data as { delta?: unknown } | null)?.delta;
        if (typeof delta === "string" && delta) {
          pendingContent += delta;
          scheduleActivity();
        }
        return;
      }
      if (event === "reasoning_delta") {
        const text = (data as { text?: unknown } | null)?.text;
        if (typeof text === "string") {
          pendingReasoning = text;
          scheduleActivity();
        }
        return;
      }
      if (event === "reasoning_tick" || event === "tool_result") return;
      flushActivity();
      if (PERSISTED_EVENT_TYPES.has(event)) append(event, data);
      if (event === "done" || event === "error") terminal = true;
    },
    journal(event, data) {
      if (closed || terminal || !JOURNAL_ONLY_EVENT_TYPES.has(event)) return;
      flushActivity();
      const payload = data as Record<string, unknown> | null;
      if (event === "tool_result" && payload && "result" in payload &&
          (JSON.stringify(payload.result) ?? "").length > JOURNAL_TOOL_RESULT_MAX_CHARS) {
        const { result: _result, ...outcome } = payload;
        append(event, outcome);
        return;
      }
      append(event, data);
    },
    finishLive(event, data) {
      if (closed || terminal) return;
      flushActivity();
      live?.emit(event, data);
      terminal = true;
    },
    close() {
      if (closed) return;
      flushActivity();
      closed = true;
      live?.close();
    },
    get isClosed() {
      return closed || live?.isClosed === true;
    },
    async flush() {
      flushActivity();
      await chain;
    },
  };
}

function mentionsNote(metadata: unknown): string {
  const mentions = (metadata as { mentions?: unknown } | null)?.mentions;
  if (!Array.isArray(mentions)) return "";
  const lines = mentions.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const mention = value as Partial<AssistantMention>;
    if (!mention.id || !mention.label || !mention.type) return [];
    const kind = mention.type === "member"
      ? "team member (user id"
      : mention.type === "page"
        ? "wiki page (page id"
        : `${mention.type} (id`;
    return [`@${mention.label} = ${kind}: ${mention.id})${mention.projectId ? ` (project id: ${mention.projectId})` : ""}`];
  });
  return lines.length ? `\n\n[Mentions in this message: ${lines.join("; ")}]` : "";
}

type StoredMessage = {
  id: string;
  created_at: string;
  turn_id: string | null;
  role: ChatMessage["role"];
  content: string | null;
  tool_calls: ChatMessage["tool_calls"] | null;
  tool_call_id: string | null;
  tool_name: string | null;
  metadata: unknown;
  context: AssistantPageContext | null;
};

/**
 * The most messages a turn reloads after the stored summary (MIN-954). It is
 * a safety bound, not the history window: compaction keeps the history well
 * below it, and reloading this many lets the first call compact what an older
 * conversation had accumulated instead of dropping it.
 */
const NUMO_HISTORY_SAFETY_LIMIT = 300;

/** A compaction step's own rows: shown in the thread, never sent to the model. */
function isCompactionStepRow(message: StoredMessage): boolean {
  return (message.metadata as { context_compaction?: unknown } | null)?.context_compaction === true
    || message.tool_name === COMPACTION_TOOL_NAME
    || (message.tool_calls ?? []).some((call) => call.function?.name === COMPACTION_TOOL_NAME);
}

/**
 * The conversation's stored summary and the last message it covers. A
 * summary that cannot be read is ignored, together with its boundary: the
 * turn then reloads the messages it summarized.
 */
async function loadContextSummary(service: SupabaseClient, turn: NumoTurn): Promise<{
  summary: string | null;
  through: StoredMessageOrigin | null;
}> {
  try {
    const { data, error } = await service.from("conversations")
      .select("context_summary, context_summary_through_at, context_summary_through_id")
      .eq("id", turn.conversation_id)
      .maybeSingle();
    if (error) throw error;
    if (!data?.context_summary) return { summary: null, through: null };
    const summary = await decodeContextSummary(turn.user_id, turn.conversation_id,
      data.context_summary as string);
    const at = data.context_summary_through_at as string | null;
    const id = data.context_summary_through_id as string | null;
    return { summary, through: at && id ? { createdAt: at, id } : null };
  } catch {
    console.error("[numo-compaction] summary_read_failed");
    return { summary: null, through: null };
  }
}

/** The tools a turn offers, decided before its prompt is written. */
function offeredTools(input: {
  intent: NumoTurn["intent"];
  adminGrant: AdminGrant | null;
  memoryWritable: boolean;
  journalSource: NumoJournalSource | null;
  recurringGrants: NonNullable<NonNullable<NumoTurn["intent"]["reminder"]>["recurring"]>["grants"] | null;
  readerAccess: { canComment: boolean } | null;
}): AssistantToolDef[] {
  const { intent, adminGrant, memoryWritable, journalSource, recurringGrants, readerAccess } = input;
  let tools: AssistantToolDef[] = adminGrant
    ? [...CONVERSATION_ASSISTANT_TOOLS, ...ADMIN_ASSISTANT_TOOLS]
    : CONVERSATION_ASSISTANT_TOOLS;
  if (!intent.webSearchEnabled) tools = withoutWebSearch(tools);
  // The search in earlier conversations (MIN-956) goes with the memory:
  // offered where the user talks to Numo directly, never on a shared surface
  // (a mention) or in an unattended turn, whose instructions may come from
  // someone else.
  if (!memoryWritable) tools = tools.filter((tool) => !MEMORY_TOOLS.has(tool.function.name));
  if (!journalSource) tools = tools.filter((tool) => !JOURNAL_TOOLS.has(tool.function.name));
  // A routine runs unattended: nobody is there to answer a question or review
  // a proposal, so the tools that wait for the user are not offered.
  if (intent.routineId || intent.reminder) {
    tools = tools.filter((tool) => !WAITS_FOR_USER_TOOLS.has(tool.function.name));
  }
  // Nor does it administer, act on the forge, reply publicly or call outside
  // services (MIN-1106): executeTool refuses them on every call too.
  if (intent.routineId) {
    tools = tools.filter((tool) => !ROUTINE_EXCLUDED_TOOLS.has(tool.function.name));
  }
  // Reminders (MIN-923) are set and cancelled only in a conversation the
  // user holds with Numo: not by a routine or a mention, whose instructions
  // come from other people, nor by a reminder's own turn. A routine and a
  // mention do not list them either: a mention replies on a shared thread.
  if (intent.routineId || intent.reminder || intent.triggerSource === "mention") {
    const hidden = intent.reminder ? REMINDER_WRITE_TOOLS : REMINDER_TOOLS;
    tools = tools.filter((tool) => !hidden.has(tool.function.name));
  }
  // A background turn is unattended too, and its guarded tools take the
  // memory that allows them (`authorized_by`). An occurrence of a recurring
  // reminder is guarded by its grants instead.
  if (intent.wake) tools = proactiveToolSet(tools);
  else if (recurringGrants) tools = proactiveToolSet(tools, { reminderGrants: recurringGrants });
  if (intent.documentation) tools = CONVERSATION_ASSISTANT_TOOLS.filter(tool => tool.function.name === "get_help");
  // An @Numo mention runs on the shared surface of this one project: a
  // reader's mention is offered read tools only (plus comments when allowed).
  // Chat conversations stay cross-project, so there the per-call gate in
  // executeTool refuses writes in read-only projects.
  else if (readerAccess && intent.triggerSource === "mention") {
    tools = readerToolSet(tools, readerAccess.canComment);
  }
  // A forge review reads its own project and nothing else (MIN-1106); the
  // reply reaches the thread through the surface, not through a tool.
  if (intent.readOnlyProject) {
    tools = readerToolSet(tools, false)
      .filter((tool) => numoToolPolicy(tool.function.name)?.scope === "project");
  }
  return tools;
}

async function buildExecutionInput(input: {
  turn: NumoTurn;
  readClient: SupabaseClient;
  service: SupabaseClient;
  runtime: ResolvedAiRuntime;
}): Promise<{
  messages: ChatMessage[];
  contextSummary: string | null;
  originOf: (message: ChatMessage) => StoredMessageOrigin | undefined;
  tools: AssistantToolDef[];
  /** The turn's pool tools kept behind search_tools (MIN-1001). */
  deferredTools: AssistantToolDef[];
  adminGrant: AdminGrant | null;
  memoryWritable: boolean;
  journalSource: NumoJournalSource | null;
  journalScope: JournalScope | null;
}> {
  const { turn, readClient, service, runtime } = input;
  const intent = turn.intent;
  // Re-read on every execution, so a deferred or retried turn uses the role
  // the user has NOW (MIN-693).
  const access = !intent.documentation && intent.projectId
    ? await getProjectAccess(turn.user_id, intent.projectId)
    : null;
  if (!intent.documentation && intent.projectId && !access) {
    throw new Error("The attached project is no longer accessible");
  }
  const readerAccess = access?.role === "reader" ? { canComment: access.canComment } : null;
  // Instance administration (MIN-829): re-verified on every execution, like
  // the project role above, so a retried turn uses the session's state NOW.
  // Background Numo (MIN-944) acts for the user alone: an admin account's
  // wake gets a session-less grant, checked against the live account here
  // and before every call, and the background guard limits what it does.
  // A recurring reminder (MIN-953) gets the same session-less grant, only
  // when the user granted it `administration`: the account must be an admin
  // NOW, at this occurrence, whatever it was when the reminder was set.
  const recurringGrants = intent.reminder?.recurring?.grants ?? null;
  let adminGrant: AdminGrant | null = null;
  if (intent.wake || recurringGrants) {
    if ((intent.wake || recurringGrants?.includes("administration")) &&
      !intent.documentation && !intent.routineId && intent.triggerSource !== "mention" &&
      await adminGrantIsLive(turn.user_id, ADMIN_BACKGROUND_GRANT)) {
      adminGrant = ADMIN_BACKGROUND_GRANT;
    }
  } else if (!intent.documentation && !intent.routineId && intent.triggerSource !== "mention" &&
    intent.adminSession && await adminGrantIsLive(turn.user_id, intent.adminSession)) {
    adminGrant = intent.adminSession;
  }
  // Numo's memory (MIN-915): read in every turn of a user with the memory on,
  // written only where the user talks to Numo directly. A routine runs
  // unattended and a comment mention sits on a shared surface, so neither can
  // change what Numo remembers.
  const memoryOn = !intent.documentation && intent.memoryEnabled !== false;
  const memoryWritable = memoryOn && !intent.routineId && !intent.wake && !intent.reminder &&
    intent.triggerSource !== "mention";
  // Numo's journal (MIN-927): every turn but public help reads and writes
  // it, a routine and an @Numo mention included: what Numo did there, or
  // found waiting for the user, belongs on their home page as much.
  const journalSource: NumoJournalSource | null = intent.documentation
    ? null
    : intent.wake ? "wake"
    : intent.routineId ? "routine" : intent.triggerSource === "mention" ? "mention" : "conversation";
  // A mention replies on a project's shared thread, and a routine runs on
  // instructions and content other members wrote: both see and close only
  // the entries of their project and those about no project.
  const journalScope: JournalScope | null = journalSource === "routine" || journalSource === "mention"
    ? { projectId: intent.projectId }
    : null;
  // The history resumes after the stored summary (MIN-954): what it covers
  // reaches the model through the summary, appended to the system prompt.
  const stored = await loadContextSummary(service, turn);
  let historyQuery = service
    .from("assistant_messages")
    .select("turn_id, role, content, tool_calls, tool_call_id, tool_name, metadata, context, created_at, id")
    .eq("conversation_id", turn.conversation_id);
  if (stored.through) {
    const { createdAt, id } = stored.through;
    historyQuery = historyQuery.or(
      `created_at.gt."${createdAt}",and(created_at.eq."${createdAt}",id.gt.${id})`);
  }
  const { data, error } = await historyQuery
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(NUMO_HISTORY_SAFETY_LIMIT);
  if (error) throw new Error(error.message);
  const recentHistory = (await hydrateNumoToolMessages(service,
    await hydrateNumoFinalMessages(service,
      await hydrateNumoUserMessages(service,
        (data ?? []) as StoredMessage[], turn.user_id), turn.user_id),
    turn.user_id)).filter((message) => !isCompactionStepRow(message)).reverse();
  // The bounded window can begin inside an older parallel tool batch. OpenAI
  // rejects a tool result without its preceding assistant call, so start at the
  // first complete message boundary instead of sending a malformed history.
  const firstCompleteMessage = recentHistory.findIndex((message) => message.role !== "tool");
  const history = firstCompleteMessage < 0 ? [] : recentHistory.slice(firstCompleteMessage);

  // The tools come first: the prompt gives the rules of a tool family only
  // in a turn that offers it. The turn's pool keeps every filter; it sends
  // the core tools and those this conversation loaded, and keeps the rest
  // behind search_tools (MIN-1001).
  const pool = offeredTools({ intent, adminGrant, memoryWritable, journalSource, recurringGrants, readerAccess });
  const { active, deferred } = splitToolPool(pool, loadedToolNames(history));
  const tools = deferred.length > 0 ? [...active, searchToolsDefinition()] : active;
  const offeredToolNames = new Set(tools.map((tool) => tool.function.name));
  // What search_tools can still load: a rule about a deferred family that
  // the model must know exists is given from this set (MIN-1019).
  const loadableToolNames = new Set([...offeredToolNames, ...deferred.map((tool) => tool.function.name)]);

  // Two parts (MIN-1001): `systemPrompt` holds what stays identical from one
  // turn to the next (rules, project structure), so a provider's prompt cache
  // reuses it; `turnPrompt` holds what this turn alone sees, the clock last.
  let systemPrompt: string;
  let turnPrompt = "";
  if (intent.documentation) {
    systemPrompt = await buildDocumentationHelpPrompt(intent.locale, intent.documentation.articleId, intent.documentation.selfHosting);
  } else if (access) {
    const promptProject = await gatherProjectPromptContext({
      supabase: readClient,
      service,
      project: access.project,
    });
    systemPrompt = buildSystemPrompt(promptProject, intent.locale, offeredToolNames, intent.numoDefaultStatus, loadableToolNames);
    turnPrompt += buildProjectSnapshotBlock(promptProject);
    if (readerAccess) {
      turnPrompt += `\n## Access
- The user is a Reader in this project: it is read-only for them${access.canComment ? ", except for comments" : ""}. Do not offer changes to it; tools that would change it are refused.`;
    }
    // What guides Smart Fill and Smart Assign is the project's (MIN-988):
    // Numo reads it here so a stated preference lands there, not in memory.
    if (access.role !== "reader") {
      turnPrompt += await loadProjectAiInstructionsPrompt({
        service, projectId: access.project.id, isOwner: access.isOwner,
      });
    }
  } else {
    systemPrompt = buildGlobalSystemPrompt(intent.locale, offeredToolNames, intent.numoDefaultStatus, loadableToolNames);
  }
  // What search_tools can load: part of the stable prompt, so it lists the
  // whole deferrable pool, loaded or not, and never changes in a conversation
  // (a catalog that dropped a loaded family missed the cache on the next turn).
  systemPrompt += deferredToolsCatalog(splitToolPool(pool, []).deferred);
  if (adminGrant) {
    turnPrompt += !("background" in adminGrant) ? ADMIN_PROMPT_BLOCK
      : recurringGrants ? REMINDER_ADMIN_PROMPT_BLOCK : BACKGROUND_ADMIN_PROMPT_BLOCK;
  }
  if (memoryOn) {
    // An unreadable memory degrades the turn rather than failing it.
    const memory = await loadNumoMemoryPrompt({
      service, userId: turn.user_id, projectId: intent.projectId, writable: memoryWritable,
    }).catch(() => {
      console.error("[numo-memory] prompt_load_failed");
      return null;
    });
    if (memory) {
      turnPrompt += memory.block;
      afterOrNow(() => touchNumoMemories(service, turn.user_id, memory.shownIds));
    }
  }
  if (journalSource) {
    // An unreadable journal degrades the turn rather than failing it.
    const journal = await loadNumoJournalPrompt({
      service, userId: turn.user_id, scope: journalScope ?? undefined, projectId: intent.projectId,
    }).catch(() => {
      console.error("[numo-journal] prompt_load_failed");
      return null;
    });
    if (journal) turnPrompt += journal;
  }
  // Background Numo (MIN-929): the rules of a turn nobody watches. Its writes
  // go through the background guard, set on the tool context below.
  if (intent.wake) turnPrompt += NUMO_WAKE_PROMPT_BLOCK;
  if (intent.reminder) turnPrompt += buildNumoReminderPromptBlock(intent.reminder);
  if (intent.routineId) {
    const timing = intent.routineOrigin === "scheduled"
      ? `scheduled for ${intent.routineScheduledFor ?? "an unspecified time"}`
      : intent.routineProvenance ? `triggered by ${intent.routineProvenance.subjectType} ${intent.routineProvenance.subjectId} (event ${intent.routineProvenance.eventId})` : "started manually";
    turnPrompt += `\n## Routine occurrence
- This is one occurrence of routine ${intent.routineId}, ${timing}. The owner is not assumed to be watching the first response.
- Complete the routine instruction as a Numo conversation, using Minddy tools directly for triage, cycle, reporting, wiki, project, or other product work. You cannot change a repository; when the instruction asks for code work, say so in the occurrence result.
- ${ROUTINE_ADMIN_LIMIT_PROMPT_LINE}
- This occurrence runs unattended: nobody can answer a question, so never ask one. When a choice is yours to make, take the reasonable one and state it in your result. When it is not (anything a tool says needs the user's confirmation first, such as trashing or merging, or a fact you cannot find), do not act: leave it to the owner in a note.
- Nobody is notified when this occurrence ends normally. Call notify_me only when the result asks the owner to act or changes one of their decisions: one or two sentences, linked to the record concerned. When there is nothing worth reading, notify nobody. A failure, a stop or an exhausted budget already notifies the owner, so never send a note for those.`;
    // What earlier occurrences found and reported (MIN-1068). The turn's user
    // is the routine's owner. Loaded on demand, since routine-runs reaches
    // back into this module; an unreadable history degrades the turn rather
    // than failing it.
    const { routineHistoryForPrompt } = await import("@/lib/server/routine-runs");
    const earlier = await routineHistoryForPrompt({
      routineId: intent.routineId,
      ownerId: turn.user_id,
      currentConversationId: turn.conversation_id,
    }).catch(() => {
      console.error("[numo-routine] history_load_failed");
      return [];
    });
    turnPrompt += buildRoutineHistoryPromptBlock(earlier);
  }

  // A conversation started on Home opens with the summary Numo wrote there
  // (MIN-933), stored as its first message but written in no turn. Without
  // being told, the model took it for stray journal text and answered a
  // "how so?" as if nothing came before.
  if (history.some((message) => message.role === "assistant"
      && typeof (message.metadata as Record<string, unknown> | null)?.[HOME_BRIEF_MESSAGE_META] === "string")) {
    turnPrompt += `\n## Opening of this conversation
- Your first message above is the summary you wrote for the user's Home page: they started this conversation under it. It is your own message, said to them. When they react without naming what ("what do you mean?", "how so?", "do it"), they are answering that summary: explain or act on it, as the continuation of what you said.`;
  }

  // The clock changes every minute: it closes the prompt.
  if (intent.timezone) turnPrompt += buildClockBlock(intent.timezone);
  const supportsCache = runtime.provider === "anthropic" || (runtime.provider === "openrouter"
    && await modelSupportsCaching(runtime.model, runtime.apiKey));
  // A breakpoint after the stable part: the next turn reads it from cache
  // even though its counts and clock differ. Providers with automatic prefix
  // caching (OpenAI, DeepSeek, Gemini) get the same reuse from the order alone.
  const systemMessage: ChatMessage = supportsCache
    ? {
        role: "system",
        content: [
          { type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } },
          ...(turnPrompt ? [{ type: "text" as const, text: turnPrompt }] : []),
        ],
      }
    : { role: "system", content: systemPrompt + turnPrompt };
  const messages: ChatMessage[] = [systemMessage];
  const rowAttachments = (
    message: StoredMessage,
  ): Array<AttachmentInput | PromptAttachment> => {
    if (message.role !== "user") return [];
    const raw = (message.metadata as { attachments?: unknown } | null)?.attachments;
    return Array.isArray(raw) ? raw as Array<AttachmentInput | PromptAttachment> : [];
  };
  const lastUserIndex = history.reduce(
    (last, message, index) => message.role === "user" ? index : last,
    -1,
  );
  const [historySkillNotes, modalities] = await Promise.all([
    authorizedSkillsNotes(
      readClient,
      history.map((message) => message.role === "user" ? message.metadata : null),
    ),
    history.some((message) => rowAttachments(message).length > 0)
      ? providerInputModalities(runtime, runtime.model)
      : null,
  ]);
  const recoveringAssistantMessageId = turn.checkpoint?.phase === "tools"
    ? turn.checkpoint.assistantMessageId
    : null;
  const recoveringToolCallIds = new Set(
    turn.checkpoint?.phase === "tools"
      ? turn.checkpoint.pendingToolCalls?.map((call) => call.id) ?? []
      : [],
  );

  const toolArguments = toolCallArgumentsById(history);
  // Where each history message is stored, so a summary can mark the last one it covers.
  const origins = new WeakMap<ChatMessage, StoredMessageOrigin>();
  // Each message resolves its mentions and attachments independently; a
  // bounded number at a time keeps a long history from flooding storage.
  const historyMessages = await mapWithConcurrency(history, BULK_WRITE_CONCURRENCY,
    async (message, index): Promise<ChatMessage | null> => {
    const recoveringPendingMessage = message.turn_id === turn.id && (
      (message.role === "assistant" && message.id === recoveringAssistantMessageId)
      || (message.role === "tool" && recoveringToolCallIds.has(message.tool_call_id ?? ""))
    );
    if (recoveringPendingMessage) return null;
    // A tool result keeps its stored JSON under its own tool's ceiling, as in
    // the turn that produced it (MIN-974); chat text takes the message cap.
    const text = message.role === "tool"
      ? replayedToolResult(message.content, message.tool_name,
        toolArguments.get(message.tool_call_id ?? ""))
      : sanitizeAssistantMessageContent(message.content);
    // A typed mention (MIN-872) reaches the model named as the conversation's
    // user may see it: the current label, or "unavailable". This covers the
    // user's messages and Numo's own.
    // Numo's own messages too: its Home summary stores mentions without
    // their names, unreadable to the model as they are.
    const sanitized = ((message.role === "user" || message.role === "assistant") && text.includes("](mention:")
      ? await markdownForReader(turn.user_id, text)
      : text)
      + (message.role === "user"
        ? mentionsNote(message.metadata) + historySkillNotes[index]
          + (message.context
            ? `\n\n[Context captured for this message only; it does not authorize later actions]\n${buildPageContextBlock(message.context)}`
            : "")
        : "");
    // Each file carries its conversation reference, the one
    // read_conversation_attachment takes (MIN-916).
    const attachments = rowAttachments(message).map((attachment, attachmentIndex) =>
      ({ ...attachment, attachment_id: `${message.id}:${attachmentIndex}` }));
    let content: string | ChatContentPart[] = sanitized;
    if (attachments.length > 0 && modalities) {
      content = [
        { type: "text", text: sanitized },
        ...await buildAttachmentParts(service, attachments, {
          modalities,
          includeHeavy: index === lastUserIndex,
        }),
      ];
    }
    const chatMessage: ChatMessage = {
      role: message.role,
      content,
      tool_calls: message.tool_calls ?? undefined,
      tool_call_id: message.tool_call_id ?? undefined,
      name: message.tool_name ?? undefined,
    };
    origins.set(chatMessage, { id: message.id, createdAt: message.created_at });
    return chatMessage;
  });
  for (const message of historyMessages) if (message) messages.push(message);
  return {
    messages, contextSummary: stored.summary, originOf: (message) => origins.get(message),
    tools, deferredTools: deferred, adminGrant, memoryWritable, journalSource, journalScope,
  };
}

function createToolLedger(
  service: SupabaseClient,
  turnId: string,
  claimToken: string,
  userId: string,
): ToolExecutionLedger {
  return {
    async claim(input) {
      const protect = await shouldProtectNumoToolContent(service);
      const encoded = protect ? await encodeNumoToolOperationValue(userId,
        turnId, input.toolCallId, "arguments", input.args) : null;
      const { data, error } = protect
        ? await service.rpc("claim_numo_tool_operation_protected", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_tool_name: input.toolName,
            p_arguments: encoded!.value,
            p_arguments_version: encoded!.version,
            p_arguments_digest: await numoToolArgumentsDigest(userId, input.args),
            p_replay_policy: input.replayPolicy,
            p_resolve_ambiguous: true,
          })
        : await service.rpc("claim_numo_tool_operation", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_tool_name: input.toolName,
            p_arguments: input.args, p_replay_policy: input.replayPolicy,
            // An interrupted call is settled by this job (MIN-1011), never
            // left to park the turn in `reconciling`.
            p_resolve_ambiguous: true,
          });
      if (error) throw new Error(error.message);
      const result = data as {
        action?: "execute" | "reuse" | "resolve" | "reconcile" | "lost_claim";
        success?: boolean;
        result?: unknown;
        model_result?: unknown;
        result_version?: number;
        model_result_version?: number;
        pause?: boolean;
      } | null;
      if (result?.action === "reuse") {
        const execution: ToolExecution = {
          success: result.success === true,
          result: await decodeNumoToolOperationValue(userId, turnId,
            input.toolCallId, "result", result.result,
            result.result_version ?? 0),
          modelResult: await decodeNumoToolOperationValue(userId, turnId,
            input.toolCallId, "model_result", result.model_result,
            result.model_result_version ?? 0),
          pause: result.pause === true,
        };
        return { action: "reuse", execution };
      }
      if (result?.action === "lost_claim" || !result?.action) {
        throw new NumoClaimLostError();
      }
      return { action: result.action };
    },
    async complete(input) {
      const protect = await shouldProtectNumoToolContent(service);
      const [sealedResult, sealedModel] = protect ? await Promise.all([
        encodeNumoToolOperationValue(userId, turnId, input.toolCallId,
          "result", input.result ?? null),
        encodeNumoToolOperationValue(userId, turnId, input.toolCallId,
          "model_result", input.modelResult ?? null),
      ]) : [null, null];
      const { data, error } = protect
        ? await service.rpc("complete_numo_tool_operation_protected", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_success: input.success,
            p_result: sealedResult!.value,
            p_result_version: sealedResult!.version,
            p_model_result: sealedModel!.value,
            p_model_result_version: sealedModel!.version,
            p_pause: input.pause,
          })
        : await service.rpc("complete_numo_tool_operation", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_success: input.success,
            p_result: input.result ?? null,
            p_model_result: input.modelResult ?? null,
            p_pause: input.pause,
          });
      if (error) throw new Error(error.message);
      if (data !== true) throw new NumoClaimLostError();
    },
  };
}

async function checkpointTurn(input: {
  service: SupabaseClient;
  turnId: string;
  claimToken: string;
  status: Exclude<NumoTurnStatus, "queued" | "stopping">;
  checkpoint?: Record<string, unknown>;
  errorMessage?: string | null;
  outcome?: string | null;
  userId?: string;
  costUsd?: number | null;
}): Promise<NumoTurn> {
  let errorMessage = input.errorMessage ?? null;
  let conversationErrorMessage = errorMessage;
  if (errorMessage && await shouldProtectNumoErrors(input.service)) {
    const { data: scope, error: scopeError } = await input.service
      .from("numo_assistant_turns").select("user_id,conversation_id")
      .eq("id", input.turnId).single();
    if (scopeError || !scope?.user_id || !scope.conversation_id ||
        input.userId && input.userId !== scope.user_id) {
      throw new Error("Unable to resolve Numo error scope");
    }
    [errorMessage, conversationErrorMessage] = await Promise.all([
      encodeNumoError(scope.user_id, "numo_assistant_turns", input.turnId,
        errorMessage),
      encodeNumoError(scope.user_id, "conversations", scope.conversation_id,
        errorMessage),
    ]);
  }
  const { data, error } = await input.service.rpc("checkpoint_numo_turn", {
    p_turn_id: input.turnId,
    p_claim_token: input.claimToken,
    p_status: input.status,
    p_checkpoint: input.checkpoint &&
      (input.checkpoint.phase === "model" || input.checkpoint.phase === "tools") &&
      await shouldProtectNumoToolContent(input.service)
      ? await encodeNumoCheckpoint(input.userId ?? (await input.service
          .from("numo_assistant_turns").select("user_id")
          .eq("id", input.turnId).single()).data?.user_id ?? "",
        input.turnId, input.checkpoint)
      : input.checkpoint ?? {},
    p_error_message: errorMessage,
    p_conversation_error_message: conversationErrorMessage,
    p_outcome: input.outcome != null &&
      await shouldProtectNumoFinalContent(input.service)
      ? await encodeNumoTurnOutcome(input.userId ?? "", input.turnId, input.outcome)
      : input.outcome ?? null,
    p_cost_usd: input.costUsd ?? null,
  });
  if (error) throw new Error(error.message);
  const turn = compositeRow<NumoTurn>(data);
  if (!turn) throw new NumoClaimLostError();
  return hydrateNumoTurn(turn);
}

// In-process stop registry: the stop POST (turn route / automations) runs in
// the same Node process as the executing turn most of the time, so a stop can
// be delivered as an event instead of waiting for the next `stopRequested`
// poll. Map value = the notifier registered by the executing turn; multi-pod
// deployments keep the DB read as the eventual backstop.
const turnStopSignals = new Map<string, () => void>();

function signalLocalTurnStop(turnId: string): boolean {
  const notify = turnStopSignals.get(turnId);
  if (!notify) return false;
  notify();
  return true;
}

async function stopRequested(service: SupabaseClient, turnId: string, claimToken: string) {
  const { data, error } = await service.from("numo_assistant_turns")
    .select("status").eq("id", turnId).eq("claim_token", claimToken).maybeSingle();
  if (error) throw new Error("Unable to read Numo execution authority");
  // A stolen/cleared claim must stop its old provider request too.
  return !data || (data as { status?: string }).status !== "running";
}

async function saveFinalMessage(input: {
  service: SupabaseClient;
  turnId: string;
  conversationId: string;
  userId: string;
  content: string | null;
  reasoning: unknown;
  metadata?: Record<string, unknown>;
}): Promise<string | null> {
  const { data: existing } = await input.service.from("assistant_messages")
    .select("id").eq("turn_id", input.turnId).eq("role", "assistant")
    .is("tool_calls", null).eq("tool_payload_version", 0).maybeSingle();
  if (existing?.id) return existing.id as string;
  const messageId = randomUUID();
  const stored = await shouldProtectNumoFinalContent(input.service)
    ? await encodeNumoFinalMessage(input.userId, messageId, {
        content: input.content, context: null,
        metadata: { ...(input.reasoning ? { reasoning: input.reasoning } : {}),
          ...input.metadata }, tool_call_id: null, tool_name: null,
      }) : null;
  const { data, error } = await input.service.from("assistant_messages").insert({
    id: messageId,
    conversation_id: input.conversationId,
    turn_id: input.turnId,
    role: "assistant",
    content: stored?.content ?? input.content,
    metadata: stored ? {} : {
      ...(input.reasoning ? { reasoning: input.reasoning } : {}),
      ...input.metadata,
    },
    ...(stored ? { final_payload_version: stored.final_payload_version } : {}),
  }).select("id").single();
  if (error?.code === "23505") {
    const { data: raced, error: reloadError } = await input.service
      .from("assistant_messages").select("id")
      .eq("turn_id", input.turnId).eq("role", "assistant")
      .is("tool_calls", null).eq("tool_payload_version", 0).maybeSingle();
    if (reloadError || !raced?.id) {
      throw new Error(reloadError?.message ?? error.message);
    }
    return raced.id as string;
  }
  if (error) throw new Error(error.message);
  return (data?.id as string | undefined) ?? null;
}

/**
 * OpenRouter refused the account's own key at its cap (MIN-761): the turn ends
 * the way the pre-flight ends it, never on the provider's error.
 */
async function providerCapExhausted(turn: NumoTurn): Promise<NumoUsageExhaustedError> {
  const usage = await getUserUsage(turn.user_id).catch(() => null);
  return new NumoUsageExhaustedError({
    cause: "account",
    percent: 100,
    resetsAt: usage?.period.end ?? null,
    nextPlanId: usage ? nextBillingPlanId(usage.billing.plan.id) : null,
    byok: false,
    routineId: turn.intent.routineId ?? null,
  });
}

async function ensureNumoOperationBudget(
  turn: NumoTurn,
  runtime: ResolvedAiRuntime,
): Promise<void> {
  if (!isManagedAiEnabled()) return;

  let usage: Awaited<ReturnType<typeof getUserUsage>> | null = null;
  if (runtime.mode === "platform") {
    usage = await getUserUsage(turn.user_id);
    const included = usage.billing.plan.includedUsageUsd;
    if (usage.usedUsd >= included) {
      throw new NumoUsageExhaustedError({
        cause: "account",
        percent: 100,
        resetsAt: usage.period.end,
        nextPlanId: nextBillingPlanId(usage.billing.plan.id),
        byok: false,
        routineId: turn.intent.routineId ?? null,
      });
    }
  }

  const operationCap = turn.intent.operationBudgetUsd;
  const spent = operationCap == null ? null : await spentFromNumoOperation(turn.id);
  // Ledger reads fail open, like the existing account budget checks.
  if (operationCap == null || spent == null || spent < operationCap) return;
  usage ??= await getUserUsage(turn.user_id);
  const derivedPercent = usage.billing.plan.includedUsageUsd > 0
    ? Math.round((operationCap / usage.billing.plan.includedUsageUsd) * 100)
    : 100;
  throw new NumoUsageExhaustedError({
    cause: "routine_cap",
    percent: turn.intent.operationBudgetPercent ?? derivedPercent,
    resetsAt: usage.period.end,
    nextPlanId: null,
    byok: runtime.mode === "byok",
    routineId: turn.intent.routineId ?? null,
  });
}

/** Jobs a turn may use before it fails; a handoff (MIN-1010) does not count. */
export const NUMO_TURN_MAX_ATTEMPTS = 3;
export const NUMO_TURN_ATTEMPTS_SPENT_MESSAGE =
  "Numo was interrupted several times while answering and stopped. Send your request again.";

async function executeNumoTurnCore(input: {
  turnId: string;
  readClient?: SupabaseClient;
  liveEmitter?: SafeEmitter;
  aiRuntime?: ResolvedAiRuntime;
  allowRetryable?: boolean;
  deadlineAt: number;
}): Promise<ExecuteNumoTurnResult> {
  const service = getServiceClient();
  const claimToken = randomUUID();
  const { data: claimedData, error: claimError } = await service.rpc("claim_numo_turn", {
    p_turn_id: input.turnId,
    p_claim_token: claimToken,
    p_allow_retryable: input.allowRetryable === true,
  });
  if (claimError) throw new Error(claimError.message);
  const claimedRow = compositeRow<NumoTurn>(claimedData);
  if (!claimedRow) return { status: "not_claimed" };
  const claimed = await hydrateNumoTurn(claimedRow);
  // A stop asked while this very process executes the turn must reach the
  // running LLM loop as an event, not on the next 1 s `stopRequested` poll.
  // The DB `stopping` status stays the cross-instance authority: the local
  // flag only shortens the path when the stop POST lands in this process.
  let localStopRequested = false;
  const signalLocalStop = () => { localStopRequested = true; };
  turnStopSignals.set(claimed.id, signalLocalStop);
  try {
    const execute = () => executeClaimedNumoTurn({
      turnId: input.turnId,
      turn: claimed,
      claimToken,
      readClient: input.readClient,
      liveEmitter: input.liveEmitter,
      aiRuntime: input.aiRuntime,
      allowRetryable: input.allowRetryable === true,
      deadlineAt: input.deadlineAt,
      isStopRequestedLocally: () => localStopRequested,
      signalLocalStop,
    });
    // A wake or a reminder is Numo acting on its own: it follows the account's
    // AI answer in whichever job runs it, including a job a handoff started
    // (MIN-1010), not only in the lanes that admit it.
    return claimed.intent.wake || claimed.intent.reminder
      ? await runAsBackgroundAiWork(execute)
      : await execute();
  } finally {
    turnStopSignals.delete(claimed.id);
  }
}

async function executeClaimedNumoTurn(input: {
  turnId: string;
  turn: NumoTurn;
  claimToken: string;
  readClient?: SupabaseClient;
  liveEmitter?: SafeEmitter;
  aiRuntime?: ResolvedAiRuntime;
  allowRetryable?: boolean;
  deadlineAt: number;
  isStopRequestedLocally: () => boolean;
  signalLocalStop: () => void;
}): Promise<ExecuteNumoTurnResult> {
  const service = getServiceClient();
  const claimToken = input.claimToken;
  const claimed = input.turn;
  const executionStartedAt = performance.now();
  let latestCheckpoint = claimed.checkpoint;

  const emitter = createDurableNumoEmitter(service, claimed.id, input.liveEmitter,
    claimed.user_id);
  emitter.emit("conversation_id", { conversationId: claimed.conversation_id, turnId: claimed.id });
  const firstFinal = await service.from("assistant_messages")
    .select("id,content,context,metadata,tool_call_id,tool_name,final_payload_version")
    .eq("turn_id", claimed.id)
    .eq("role", "assistant")
    .is("tool_calls", null)
    .eq("tool_payload_version", 0)
    .maybeSingle();
  const { data: savedFinal, error: savedFinalError } = firstFinal.error &&
      ["42703", "PGRST204"].includes(firstFinal.error.code)
    ? await service.from("assistant_messages")
        .select("id,content,context,metadata,tool_call_id,tool_name")
        .eq("turn_id", claimed.id).eq("role", "assistant")
        .is("tool_calls", null).maybeSingle()
    : firstFinal;
  if (savedFinalError) throw new Error("Unable to read saved Numo answer");
  if (savedFinal?.id) {
    const readableFinal = await decodeNumoFinalMessage(claimed.user_id,
      savedFinal as { id: string; content: string | null;
        context: unknown; metadata: unknown;
        tool_call_id: string | null; tool_name: string | null;
        final_payload_version?: number });
    const turn = await checkpointTurn({
      service,
      turnId: claimed.id,
      claimToken,
      status: "completed",
      checkpoint: { phase: "done" },
      outcome: typeof readableFinal.content === "string" ? readableFinal.content : null,
      userId: claimed.user_id,
    });
    emitter.emit("message_complete", { message_id: savedFinal.id });
    emitter.emit("done", { status: "completed" });
    await emitter.flush();
    emitter.close();
    return { status: turn.status, turn };
  }
  // Each claim spends an attempt, and a failure retries while attempts
  // remain. A claim past the last attempt means the jobs before it stopped
  // without recording anything (MIN-1011): end the turn instead of
  // resuming it forever.
  if (claimed.attempts > NUMO_TURN_MAX_ATTEMPTS) {
    const turn = await checkpointTurn({
      service,
      turnId: claimed.id,
      claimToken,
      status: "failed",
      checkpoint: checkpointRecord(claimed.checkpoint),
      errorMessage: NUMO_TURN_ATTEMPTS_SPENT_MESSAGE,
      userId: claimed.user_id,
    });
    console.error("[numo-turn] attempts spent", { turnId: claimed.id, attempts: claimed.attempts });
    emitter.emit("error", { message: NUMO_TURN_ATTEMPTS_SPENT_MESSAGE, status: turn.status });
    await emitter.flush();
    emitter.close();
    return { status: turn.status, turn };
  }
  if (!input.readClient) {
    const turn = await checkpointTurn({
      service,
      turnId: claimed.id,
      claimToken,
      status: "retryable",
      checkpoint: checkpointRecord(claimed.checkpoint),
      errorMessage: "The turn was interrupted before it reached a durable boundary. Retry after reconnecting.",
    });
    emitter.emit("error", { message: turn.error_message, status: turn.status });
    await emitter.flush();
    emitter.close();
    return { status: turn.status, turn };
  }

  // A journal entry written or closed in this turn rewrites Numo's word on
  // the home page once the turn ends, whatever its outcome (MIN-930): the
  // entry itself is already durable.
  let journalChanged = false;
  try {
    const resolvedRuntime = input.aiRuntime ?? await resolveAiRuntime({
      userId: claimed.user_id,
      modelKey: "assistant_model",
      surface: "assistant",
      provider: claimed.intent.provider ?? null,
      modelOverride: claimed.model,
      routing: claimed.intent.routing ?? null,
      ...(claimed.intent.documentation ? { managedOnly: true } : {}),
    });
    // The turn row is the admission-time authority. A queued or recovered
    // turn must not pick up a later conversation setting, and an immediate
    // request must use the same frozen model as its durable record.
    const runtime = claimed.model && claimed.model !== resolvedRuntime.model
      ? { ...resolvedRuntime, model: claimed.model }
      : resolvedRuntime;
    const readClient = input.readClient ?? service;
    const execution = await buildExecutionInput({
      turn: claimed,
      readClient,
      service,
      runtime,
    });
    console.info("[numo-chat] timing", { requestId: claimed.request_id,
      phase: "execution_prepared", executionElapsedMs: Math.round(performance.now() - executionStartedAt) });
    // Every write of the turn is Numo's (MIN-926): the journal marks it so
    // background batches never wake Numo, this user's or a teammate's, on it.
    const result = await withEventActor({ kind: "numo", userId: claimed.user_id }, () => withRoutineCause(claimed.intent.routineId ?? null, () => processChat(execution.messages, execution.tools, emitter, {
      projectId: claimed.intent.projectId,
      pinnedProjectId: claimed.intent.readOnlyProject ? claimed.intent.projectId ?? null : null,
      documentationHelp: !!claimed.intent.documentation,
      userId: claimed.user_id,
      supabase: readClient,
      service,
      locale: claimed.intent.locale,
      timezone: claimed.intent.timezone,
      numoDefaultStatus: claimed.intent.numoDefaultStatus,
      adminGrant: execution.adminGrant,
      deferredTools: execution.deferredTools,
      memoryWritable: execution.memoryWritable,
      journalSource: execution.journalSource,
      journalScope: execution.journalScope,
      onJournalChange: () => { journalChanged = true; },
      proactive: !!claimed.intent.wake || !!claimed.intent.reminder?.recurring,
      reminder: !!claimed.intent.reminder,
      reminderGrants: claimed.intent.reminder?.recurring?.grants ?? null,
      model: runtime.model,
      aiRuntime: runtime,
      conversationId: claimed.conversation_id,
      reasoningLevel: claimed.reasoning_level ?? undefined,
      webSearch: claimed.intent.webSearchEnabled
        ? { runId: claimed.run_id, used: 0 }
        : undefined,
      turnId: claimed.id,
      operationBudgetUsd: claimed.intent.operationBudgetUsd ?? null,
      operationBudgetPercent: claimed.intent.operationBudgetPercent ?? null,
      routineId: claimed.intent.routineId ?? null,
      resumeCheckpoint: claimed.checkpoint?.phase === "model" || claimed.checkpoint?.phase === "tools"
        ? claimed.checkpoint
        : null,
      persistCheckpoint: async (checkpoint) => {
        const persisted = await checkpointTurn({
          service,
          turnId: claimed.id,
          claimToken,
          status: "running",
          checkpoint: checkpoint as unknown as Record<string, unknown>,
        });
        latestCheckpoint = persisted.checkpoint;
      },
      persistToolRound: async (toolRound) => {
        const protect = await shouldProtectNumoToolContent(service);
        const messageId = randomUUID();
        const payload = protect ? await encodeNumoToolMessage(
          claimed.user_id, messageId, {
            role: "assistant", content: toolRound.assistantContent,
            tool_calls: toolRound.pendingToolCalls, context: null,
            metadata: toolRound.assistantReasoning
              ? { reasoning: toolRound.assistantReasoning } : {},
          }) : null;
        const checkpoint = protect ? await encodeNumoCheckpoint(
          claimed.user_id, claimed.id, {
            phase: "tools", assistantContent: toolRound.assistantContent,
            assistantReasoning: toolRound.assistantReasoning,
            assistantMessageId: messageId,
            pendingToolCalls: toolRound.pendingToolCalls,
            completedToolCallIds: [], roundCount: toolRound.roundCount,
            completionRepairs: toolRound.completionRepairs ?? 0,
          }) : null;
        const { data, error } = protect
          ? await service.rpc("checkpoint_numo_tool_round_protected", {
              p_turn_id: claimed.id, p_claim_token: claimToken,
              p_message_id: messageId,p_content: payload!.content,
              p_payload_version: payload!.tool_payload_version,
              p_checkpoint: checkpoint,p_round_count: toolRound.roundCount,
            })
          : await service.rpc("checkpoint_numo_tool_round", {
              p_turn_id: claimed.id,
              p_claim_token: claimToken,
              p_content: toolRound.assistantContent,
              p_tool_calls: toolRound.pendingToolCalls,
              p_reasoning: toolRound.assistantReasoning,
              p_round_count: toolRound.roundCount,
            });
        if (error) throw new Error(error.message);
        const persistedRow = compositeRow<NumoTurn>(data);
        const persisted = persistedRow ? await hydrateNumoTurn(persistedRow) : null;
        if (!persisted) throw new NumoClaimLostError();
        latestCheckpoint = persisted.checkpoint;
        const persistedMessageId = persisted.checkpoint?.phase === "tools"
          ? persisted.checkpoint.assistantMessageId
          : null;
        if (!persistedMessageId) throw new Error("Assistant tool round checkpoint is incomplete");
        return persistedMessageId;
      },
      toolLedger: createToolLedger(service, claimed.id, claimToken,
        claimed.user_id),
      // A turn outlives the job that runs it (MIN-1010): it hands itself to a
      // new job at a durable boundary instead of being killed mid-step.
      ...(numoTurnHandoffAvailable()
        ? { shouldHandOff: (step: "generation" | "tool") => numoTurnShouldHandOff(input.deadlineAt, step) }
        : {}),
      shouldStop: async () =>
        input.isStopRequestedLocally() || await stopRequested(service, claimed.id, claimToken),
      onStopSignal: (notify) => {
        // The registry entry already flips the local flag on a stop; the
        // contributor above re-registers this exact callback so an event stop
        // also unblocks a pending stream read. The registry value is replaced,
        // not stacked: only the live execution of this turn listens.
        const signal = () => {
          // Keep the turn-level latch set between generation rounds and tools.
          input.signalLocalStop();
          notify();
        };
        turnStopSignals.set(claimed.id, signal);
        return () => {
          if (turnStopSignals.get(claimed.id) === signal) {
            turnStopSignals.set(claimed.id, input.signalLocalStop);
          }
        };
      },
      beforeGeneration: async (roundCount) => {
        await ensureNumoOperationBudget(claimed, runtime);
        console.info("[numo-chat] timing", { requestId: claimed.request_id,
          phase: "generation_ready", roundCount,
          executionElapsedMs: Math.round(performance.now() - executionStartedAt) });
      },
      compaction: {
        summary: execution.contextSummary,
        originOf: execution.originOf,
        persist: async ({ summary, through }) => {
          const value = await shouldProtectContextSummary(service)
            ? await encodeContextSummary(claimed.user_id, claimed.conversation_id, summary)
            : summary;
          const { error } = await service.from("conversations").update({
            context_summary: value,
            ...(through
              ? { context_summary_through_at: through.createdAt, context_summary_through_id: through.id }
              : {}),
          }).eq("id", claimed.conversation_id);
          if (error) throw new Error(error.message);
        },
        // A summary call is part of the turn: same run, its own ledger slot.
        recordUsage: (generation, roundCount) => recordAiUsage({
          runId: claimed.run_id,
          seq: numoUsageSeq(claimed.attempts, roundCount, "compaction"),
          feature: claimed.intent.routineId ? "routine_code" : "numo_chat",
          provider: runtime.provider,
          keyMode: runtime.mode,
          model: generation.model,
          generationId: generation.generationId,
          promptTokens: generation.promptTokens,
          completionTokens: generation.completionTokens,
          totalTokens: generation.totalTokens,
          cachedTokens: generation.cachedTokens,
          cacheWriteTokens: generation.cacheWriteTokens,
          cost: generation.cost,
          billTo: { userId: claimed.user_id },
          projectId: claimed.intent.projectId,
          conversationId: claimed.conversation_id,
          numoTurnId: claimed.id,
          routineId: claimed.intent.routineId ?? null,
          // The summary runs the conversation-title call type's tier.
          routing: { tier: defaultTierOfCallKey("conversation_title_model"), routedBy: "task" },
        }),
      },
      onGeneration: async (generation, roundCount) => {
        await recordAiUsage({
          runId: claimed.run_id,
          seq: numoUsageSeq(claimed.attempts, roundCount, "generation"),
          feature: claimed.intent.routineId ? "routine_code" : "numo_chat",
          provider: runtime.provider,
          keyMode: runtime.mode,
          model: generation.model,
          generationId: generation.generationId,
          promptTokens: generation.promptTokens,
          completionTokens: generation.completionTokens,
          totalTokens: generation.totalTokens,
          cachedTokens: generation.cachedTokens,
          cacheWriteTokens: generation.cacheWriteTokens,
          cost: generation.cost,
          billTo: { userId: claimed.user_id },
          projectId: claimed.intent.projectId,
          conversationId: claimed.conversation_id,
          numoTurnId: claimed.id,
          routineId: claimed.intent.routineId ?? null,
          routing: runtime.routing ?? null,
        });
      },
    }), claimed.intent.routineProvenance?.causeRoutineIds ?? []));
    if (journalChanged) {
      journalChanged = false;
      scheduleHomeBriefRewrite(claimed.user_id);
    }

    if (input.isStopRequestedLocally() || await stopRequested(service, claimed.id, claimToken)) {
      const turn = await checkpointTurn({
        service,
        turnId: claimed.id,
        claimToken,
        status: "stopped",
        checkpoint: checkpointRecord(latestCheckpoint),
      });
      emitter.emit("done", { status: "stopped" });
      await emitter.flush();
      emitter.close();
      return { status: turn.status, turn };
    }

    if (result.suspension?.kind === "handoff") {
      // This job's activity is in the journal before another job may add to it.
      await emitter.flush();
      const turn = await handOffNumoTurn(service, claimed, claimToken);
      relayNumoTurn(turn.id);
      // The browser reads `queued` as "still running on the server" and
      // follows the turn by polling from `after`, the journal position it has
      // already seen: no error, no "interrupted" card, no replay. The journal
      // does not record this event, so it can never land among the next
      // job's events.
      emitter.finishLive("done", { status: turn.status, after: turn.last_event_seq });
      emitter.close();
      return { status: turn.status, turn };
    }

    if (result.fullContent) {
      const messageId = await saveFinalMessage({
        service,
        turnId: claimed.id,
        conversationId: claimed.conversation_id,
        userId: claimed.user_id,
        content: result.fullContent,
        reasoning: result.finalReasoning,
      });
      if (messageId) emitter.emit("message_complete", { message_id: messageId });
    }

    const checkpoint = result.suspension?.kind === "input"
      ? { phase: "user_wait" }
      : { phase: "done" };
    const status: NumoTurnStatus = result.suspension?.kind === "input"
      ? "waiting_input"
      : "completed";
    const recordedOperationCost = await spentFromNumoOperation(claimed.id);
    const fallbackCostUsd = result.generations.reduce(
      (total, generation) => total + Math.max(0, generation.cost ?? 0),
      claimed.cost_usd,
    );
    const turn = await checkpointTurn({
      service,
      turnId: claimed.id,
      claimToken,
      status,
      checkpoint,
      outcome: result.fullContent || null,
      userId: claimed.user_id,
      costUsd: recordedOperationCost ?? fallbackCostUsd,
    });
    emitter.emit("done", { status });
    await emitter.flush();
    emitter.close();
    return { status: turn.status, turn };
  } catch (caught) {
    // processChat threw after a journal write: the word still follows it.
    if (journalChanged) scheduleHomeBriefRewrite(claimed.user_id);
    const error = isPlanLimitError(caught) && caught.code === "usage_budget_exceeded"
      ? await providerCapExhausted(claimed)
      : caught;
    if (error instanceof NumoUsageExhaustedError) {
      const messageId = await saveFinalMessage({
        service,
        turnId: claimed.id,
        conversationId: claimed.conversation_id,
        userId: claimed.user_id,
        content: null,
        reasoning: null,
        metadata: { usage_exhausted: error.details },
      });
      const spent = await spentFromNumoOperation(claimed.id);
      const turn = await checkpointTurn({
        service,
        turnId: claimed.id,
        claimToken,
        status: "completed",
        checkpoint: { phase: "done" },
        outcome: null,
        costUsd: spent ?? claimed.cost_usd,
      });
      if (messageId) emitter.emit("message_complete", { message_id: messageId });
      emitter.emit("done", { status: "completed" });
      await emitter.flush();
      emitter.close();
      return { status: turn.status, turn, usageExhausted: true };
    }
    if (error instanceof AmbiguousToolExecutionError) {
      emitter.emit("error", {
        message: "A tool may have completed before its result was recorded. Review the external state before retrying.",
        code: "tool_reconciliation_required",
        tool: error.toolName,
        status: "reconciling",
      });
      await emitter.flush();
      emitter.close();
      const { data } = await service.from("numo_assistant_turns").select("*")
        .eq("id", claimed.id).single();
      if (!data) return { status: "not_claimed" };
      return { status: "reconciling", turn: await hydrateNumoTurn(data as NumoTurn) };
    }
    if (error instanceof NumoClaimLostError) {
      const { data } = await service.from("numo_assistant_turns").select("*")
        .eq("id", claimed.id).single();
      const current = data ? await hydrateNumoTurn(data as NumoTurn) : null;
      if (!current) {
        emitter.close();
        return { status: "not_claimed" };
      }
      if (current?.status === "stopping" && current.claim_token === claimToken) {
        const stopped = await checkpointTurn({
          service,
          turnId: claimed.id,
          claimToken,
          status: "stopped",
          checkpoint: checkpointRecord(current.checkpoint),
        });
        emitter.emit("done", { status: "stopped" });
        await emitter.flush();
        emitter.close();
        return { status: stopped.status, turn: stopped };
      }
      emitter.emit("done", { status: current.status });
      await emitter.flush();
      emitter.close();
      return { status: current.status, turn: current };
    }

    // A provider rejection names its cause in the conversation, and fails at
    // once when retrying cannot change the answer (a 400 used to be retried
    // three times behind a spinner, then shown as "Numo turn failed").
    const providerError = error instanceof ProviderRequestError ? error : null;
    const message = providerError ? providerError.userMessage
      : error instanceof NumoCompletionError || error instanceof ChosenProviderUnavailableError
        ? error.message : "Numo turn failed";
    const status: "retryable" | "failed" = error instanceof NumoCompletionError
      || error instanceof ChosenProviderUnavailableError
      || (providerError && !providerError.retryable)
      ? "failed" : claimed.attempts < NUMO_TURN_MAX_ATTEMPTS ? "retryable" : "failed";
    if (!providerError) {
      // Provider rejections were already reported by the transport.
      console.error("[numo-turn] failed", {
        turnId: claimed.id,
        status,
        error: error instanceof Error ? error.name : typeof error,
      });
      captureBackgroundException(error, {
        surface: "numo_turn",
        turn_status: status,
        model: claimed.model ?? null,
      });
    }
    const { data: currentClaim, error: currentClaimError } = await service
      .from("numo_assistant_turns")
      .select("checkpoint")
      .eq("id", claimed.id)
      .eq("claim_token", claimToken)
      .maybeSingle();
    if (currentClaimError) {
      // Do not overwrite a possibly committed checkpoint when the database
      // response itself was ambiguous. The stale-claim recovery will preserve
      // the authoritative row once connectivity returns.
      emitter.emit("error", { message, status: "running" });
      await emitter.flush();
      emitter.close();
      throw error;
    }
    const storedFailureCheckpoint = (currentClaim as
      { checkpoint?: NumoTurnCheckpoint } | null)?.checkpoint;
    const failureCheckpoint = storedFailureCheckpoint
      ? await decodeNumoCheckpoint(claimed.user_id, claimed.id,
          storedFailureCheckpoint as unknown as Record<string, unknown>) as
          unknown as NumoTurnCheckpoint
      : latestCheckpoint;
    let turn: NumoTurn;
    try {
      turn = await checkpointTurn({
        service,
        turnId: claimed.id,
        claimToken,
        status,
        checkpoint: checkpointRecord(failureCheckpoint),
        errorMessage: message,
      });
    } catch (checkpointError) {
      if (!(checkpointError instanceof NumoClaimLostError)) throw checkpointError;
      const { data } = await service.from("numo_assistant_turns").select("*")
        .eq("id", claimed.id).single();
      if (!data) {
        emitter.close();
        return { status: "not_claimed" };
      }
      turn = await hydrateNumoTurn(data as NumoTurn);
      if (turn.status === "stopping" && turn.claim_token === claimToken) {
        turn = await checkpointTurn({
          service,
          turnId: claimed.id,
          claimToken,
          status: "stopped",
          checkpoint: checkpointRecord(turn.checkpoint),
        });
        emitter.emit("done", { status: "stopped" });
        await emitter.flush();
        emitter.close();
        return { status: turn.status, turn };
      }
    }
    emitter.emit("error", { message, status: turn.status });
    await emitter.flush();
    emitter.close();
    return { status: turn.status, turn };
  }
}

/**
 * The usage ledger slot of one model call of a turn: its idempotency key when
 * the provider gives no generation id. A turn has no round limit (MIN-1008)
 * and runs on across jobs (MIN-1010), so each attempt gets 100,000 slots and
 * the summary calls the odd ones: a long turn never reuses a slot, which
 * would drop a real charge as a duplicate. The `integer` column holds
 * thousands of attempts.
 */
export function numoUsageSeq(
  attempts: number,
  roundCount: number,
  call: "generation" | "compaction",
): number {
  return Math.max(0, attempts - 1) * 100_000 + roundCount * 2 + (call === "compaction" ? 1 : 0);
}

/**
 * Give the turn back to the queue at a durable boundary (MIN-1010). The
 * checkpoint the loop wrote before stopping is kept as it is, the turn is due
 * at once, and the attempt this claim took is returned: changing jobs is not
 * a failure, so it never moves the turn toward its three-attempt ceiling.
 */
async function handOffNumoTurn(
  service: SupabaseClient,
  claimed: NumoTurn,
  claimToken: string,
): Promise<NumoTurn> {
  const { data, error } = await service.rpc("hand_off_numo_turn", {
    p_turn_id: claimed.id,
    p_claim_token: claimToken,
  });
  if (error) throw new Error(error.message);
  const row = compositeRow<NumoTurn>(data);
  if (!row) throw new NumoClaimLostError();
  console.info("[numo-turn] handed off", { turnId: claimed.id, attempts: row.attempts });
  return hydrateNumoTurn(row, claimed.user_id);
}

/**
 * Start a new job for a handed-off turn right away, instead of waiting for
 * the next minute of the Numo turns clock. The clock stays the safety net when
 * this request is lost: the turn is already `queued` and due.
 */
function relayNumoTurn(turnId: string): void {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  afterOrNow(async () => {
    const url = new URL("/api/cron/numo-turns", canonicalAppOrigin());
    url.searchParams.set("turn", turnId);
    const headers: Record<string, string> = { authorization: `Bearer ${secret}` };
    // A protected preview deployment answers its own requests with a login page.
    const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    if (bypass) headers["x-vercel-protection-bypass"] = bypass;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        console.error("[numo-turn] relay refused", { turnId, status: response.status });
      }
    } catch (error) {
      console.error("[numo-turn] relay failed", {
        turnId,
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  });
}

/** Execute one durable turn and keep any shared comment projection in sync. */
export async function executeNumoTurn(input: {
  turnId: string;
  readClient?: SupabaseClient;
  liveEmitter?: SafeEmitter;
  aiRuntime?: ResolvedAiRuntime;
  allowRetryable?: boolean;
  /**
   * When the job running the turn must stop working (`numoJobDeadline`).
   * Defaults to a full job starting now; a route passes its request's own
   * start so the time its admission took is counted.
   */
  deadlineAt?: number;
}): Promise<ExecuteNumoTurnResult> {
  const service = getServiceClient();
  try {
    const result = await executeNumoTurnCore({
      ...input,
      deadlineAt: input.deadlineAt ?? numoJobDeadline(),
      liveEmitter: await withNumoSurfaceEmitter(
        service,
        input.turnId,
        input.liveEmitter,
      ),
    });
    if (result.status !== "not_claimed") {
      await settleNumoTurn(service, result.turn, {
        usageExhausted: result.usageExhausted === true,
      });
    }
    return result;
  } catch (error) {
    await failNumoSurfaceProjection(service, input.turnId);
    throw error;
  }
}

/**
 * What follows a turn's new state, whoever set it: the job that ran it, or
 * the recovery that ended it without a job (MIN-1011).
 */
async function settleNumoTurn(
  service: SupabaseClient,
  turn: NumoTurn,
  options: { usageExhausted?: boolean } = {},
): Promise<void> {
  await projectNumoSurfaceTurn(service, turn);
  notifyRoutineOfNumoTurn(turn, { usageExhausted: options.usageExhausted === true });
  if (turn.intent.reminder) {
    // A reminder turn that did not finish tells the user (MIN-923).
    const { notifyReminderOfNumoTurn } = await import("./watch-clock");
    notifyReminderOfNumoTurn(turn, { usageExhausted: options.usageExhausted === true });
  }
}

export async function requestNumoTurnStop(conversationId: string, userId: string) {
  const service = getServiceClient();
  const { data, error } = await service.from("numo_assistant_turns")
    .select("request_id").eq("conversation_id", conversationId).eq("user_id", userId)
    .in("status", ["queued", "running", "stopping", "waiting_input", "retryable", "reconciling"])
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const stopped = await requestNumoRequestStop({
    conversationId, userId, requestId: data.request_id as string,
  });
  const { data: turn, error: readError } = await service.from("numo_assistant_turns")
    .select("*").eq("id", stopped.id).eq("user_id", userId).single();
  if (readError || !turn) throw new Error("Unable to read stopped Numo turn");
  return hydrateNumoTurn(turn as NumoTurn, userId);
}

/** Stop the exact browser request, including one whose admission has not finished. */
export async function requestNumoRequestStop(input: {
  conversationId: string;
  requestId: string;
  userId: string;
  stopStartedAt?: number;
}): Promise<{ id: string; status: NumoTurnStatus }> {
  const service = getServiceClient();
  const stopStartedAt = input.stopStartedAt ?? performance.now();
  const timing = (phase: string) => console.info("[numo-stop] timing", {
    requestId: input.requestId, phase, elapsedMs: Math.round(performance.now() - stopStartedAt),
  });
  // Projection work must not delay the authority write that aborts execution.
  const conversationVersionRead = Promise.resolve(service.from("conversations")
    .select("updated_at").eq("id", input.conversationId).eq("user_id", input.userId).maybeSingle())
    .catch(() => ({ data: null, error: { message: "Unable to read Numo conversation version" } }));
  const retire = async () => {
    const { data, error } = await service
      .from("numo_assistant_turns").update({
        status: "stopped", claim_token: null, claimed_at: null,
        completed_at: new Date().toISOString(), error_message: null,
        updated_at: new Date().toISOString(),
      }).eq("conversation_id", input.conversationId).eq("user_id", input.userId)
      .eq("request_id", input.requestId)
      .in("status", ["queued", "running", "stopping", "waiting_input", "retryable", "reconciling"])
      .select("id,status").maybeSingle();
    if (error) throw new Error("Unable to retire Numo execution authority");
    if (data) {
      signalLocalTurnStop(data.id as string);
      timing("execution_revoked");
    }
    return data as { id: string; status: NumoTurnStatus } | null;
  };
  let turn = await retire();
  if (!turn) {
    const { data, error } = await service.from("numo_assistant_turns")
      .select("id,status").eq("conversation_id", input.conversationId)
      .eq("user_id", input.userId).eq("request_id", input.requestId).maybeSingle();
    if (error) throw new Error("Numo request is unavailable");
    turn = data as { id: string; status: NumoTurnStatus } | null;
    if (!turn) {
      // Only pre-admission cancellation needs a new, protected intent receipt.
      // Admission returns this request before reserving budget or saving a message.
      const intent = await shouldProtectNumoTurnIntent(service)
        ? await encodeNumoTurnIntent(input.userId, input.conversationId, input.requestId, {}) : {};
      const { data: receipt, error: insertError } = await service
        .from("numo_assistant_turns").insert({
          conversation_id: input.conversationId, user_id: input.userId,
          request_id: input.requestId, run_id: randomUUID(), status: "stopped",
          intent, completed_at: new Date().toISOString(),
        }).select("id,status").single();
      if (!insertError) return receipt as { id: string; status: NumoTurnStatus };
      if (insertError.code !== "23505") throw new Error("Unable to record Numo request stop");
      // Admission may have won between the miss and receipt insertion.
      turn = await retire();
      if (!turn) {
        const { data: existing, error: existingError } = await service.from("numo_assistant_turns")
          .select("id,status").eq("conversation_id", input.conversationId)
          .eq("user_id", input.userId).eq("request_id", input.requestId).single();
        if (existingError || !existing) throw new Error("Numo request is unavailable");
        turn = existing as { id: string; status: NumoTurnStatus };
      }
    }
  }
  if (turn.status !== "stopped") return turn;
  signalLocalTurnStop(turn.id);
  const { data: conversationVersion, error: versionError } = await conversationVersionRead;
  if (versionError) throw new Error("Unable to read Numo conversation version");
  if (conversationVersion?.updated_at) {
    const { data: newest, error: newestError } = await service.from("numo_assistant_turns")
      .select("id").eq("conversation_id", input.conversationId).eq("user_id", input.userId)
      .or("status.neq.stopped,model.not.is.null,attempts.gt.0")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle();
    if (newestError) throw new Error("Unable to read Numo conversation projection");
    if (newest?.id === turn.id) {
      // A new admission updates the conversation in its own transaction. The
      // version comparison prevents this old Stop from resetting its status.
      const { error } = await service.from("conversations").update({
        status: "idle", error_message: null, updated_at: new Date().toISOString(),
      }).eq("id", input.conversationId).eq("user_id", input.userId)
        .eq("updated_at", conversationVersion.updated_at);
      if (error) throw new Error("Unable to project stopped Numo conversation");
    }
  }
  console.info("[numo-stop] request recorded", {
    turnId: turn.id, requestId: input.requestId, status: turn.status,
  });
  timing("cleanup_done");
  return turn;
}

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
  for (const row of recoveredTurnRows(recovered)) {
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

function recoveredTurnRows(data: unknown): NumoTurn[] {
  // The previous database release answered a count.
  return Array.isArray(data) ? data as NumoTurn[] : [];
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
  // that can resume it. The service client is passed as the read client on
  // purpose: without it, `executeNumoTurnCore` treats any resume as an
  // interrupted request and flips the turn straight back to
  // `retryable` without ever running it, leaving the claim to churn every
  // tick with `attempts` unbounded. The attempt ceiling still bounds a
  // poisoned turn once the real execution path records its failures.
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
