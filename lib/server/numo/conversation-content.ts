import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssistantToolCall } from "@/lib/assistant-types";
import {
  decodeContextSummary,
  encodeContextSummary,
  shouldProtectContextSummary,
} from "./context-summary-content";
import {
  decodeConversationTitle,
  encodeConversationTitle,
  shouldProtectConversationTitle,
} from "./conversation-title-content";
import { decodeNumoError, encodeNumoError, shouldProtectNumoErrors } from "./error-content";
import type { NumoErrorSource } from "./error-content";
import {
  decodeNumoFinalMessage,
  decodeNumoTurnOutcome,
  isEncryptedNumoTurnOutcome,
  encodeNumoFinalMessage,
  encodeNumoTurnOutcome,
  hydrateNumoFinalMessages,
  shouldProtectNumoFinalContent,
} from "./final-content";
import {
  decodeNumoCheckpoint,
  decodeNumoToolMessage,
  encodeNumoCheckpoint,
  encodeNumoToolMessage,
  hydrateNumoToolMessages,
  shouldProtectNumoToolContent,
} from "./tool-content";
import {
  decodeNumoToolOperationValue,
  encodeNumoToolOperationValue,
  numoToolArgumentsDigest,
} from "./tool-operation-content";
import {
  decodeNumoTurnEvent,
  encodeNumoTurnEvent,
  shouldProtectNumoTurnEvents,
} from "./turn-event-content";
import {
  decodeNumoTurnIntent,
  encodeNumoTurnIntent,
  shouldProtectNumoTurnIntent,
} from "./turn-intent-content";
import {
  decodeNumoUserMessage,
  encodeNumoUserMessage,
  hydrateNumoUserMessages,
  shouldProtectNumoUserMessages,
} from "./user-message-content";

/**
 * The one place that applies the content codecs to Numo conversation data
 * (MIN-1119). Every write of protected content (user messages, final answers,
 * tool rounds and results, compaction steps, checkpoints, outcomes, errors,
 * journaled events, tool operations, summaries) asks "is this protected now?"
 * and seals here, and every read opens here. The turn service, the loop's
 * message store and the history search call these functions and never a
 * `*-content` codec directly, so the protection rules (what is sealed, which
 * columns a sealed row blanks, which binding it uses) change in one file.
 *
 * Each `seal*` function returns the plain value unchanged when the matching
 * protection scope is off, so a caller writes one code path for both modes.
 * The key scopes, bindings and stored formats belong to the codecs; this layer
 * only composes them. Secret redaction is not part of storage: the loop
 * redacts a tool result before it reaches the store, because the same
 * redacted value also feeds the model.
 */

// ---------------------------------------------------------------------------
// Admission: the user's message and the turn intent.

export interface AdmissionMessageColumns {
  p_user_payload_version: number;
  p_content: string | null;
  p_context: unknown;
  p_metadata: Record<string, unknown>;
}

/**
 * The user message of a new turn as the admission RPC takes it. Protected, the
 * content is sealed and the context and metadata travel inside the seal.
 */
export async function sealAdmissionMessage(service: SupabaseClient, input: {
  userId: string;
  messageId: string;
  content: string | null;
  context: unknown;
  metadata: Record<string, unknown>;
}): Promise<AdmissionMessageColumns> {
  if (!await shouldProtectNumoUserMessages(service)) {
    return { p_user_payload_version: 0, p_content: input.content,
      p_context: input.context, p_metadata: input.metadata };
  }
  const sealed = await encodeNumoUserMessage(input.userId, input.messageId, {
    content: input.content,
    context: input.context as Record<string, unknown> | null,
    metadata: input.metadata,
    tool_calls: null,
    tool_call_id: null,
    tool_name: null,
  });
  return { p_user_payload_version: sealed.user_payload_version ?? 0,
    p_content: sealed.content ?? input.content, p_context: null, p_metadata: {} };
}

/** The intent column of a turn; `fallback` is what an unprotected row stores. */
export async function sealTurnIntent<T>(service: SupabaseClient, ids: {
  userId: string;
  conversationId: string;
  requestId: string;
}, intent: Record<string, unknown>, fallback: T): Promise<unknown> {
  return await shouldProtectNumoTurnIntent(service)
    ? encodeNumoTurnIntent(ids.userId, ids.conversationId, ids.requestId, intent)
    : fallback;
}

// ---------------------------------------------------------------------------
// Turn row: intent, outcome, error and checkpoint.

/** Opens the protected columns of a turn row; plain columns pass through. */
export async function openTurnColumns(row: {
  id: string;
  user_id: string;
  conversation_id: string;
  request_id: string;
  intent: unknown;
  outcome: string | null;
  error_message: string | null;
  checkpoint: unknown;
}, actorId: string | null = null) {
  const intent = await decodeNumoTurnIntent(row.intent as Record<string, unknown>, {
    userId: row.user_id, conversationId: row.conversation_id, requestId: row.request_id,
  }, actorId);
  const outcome = await decodeNumoTurnOutcome(row.user_id, row.id, row.outcome, actorId);
  const errorMessage = await decodeNumoError(row.user_id, "numo_assistant_turns",
    row.id, row.error_message, actorId);
  const checkpoint = await decodeNumoCheckpoint(row.user_id, row.id,
    (row.checkpoint ?? {}) as Record<string, unknown>, actorId);
  return { intent, outcome, errorMessage, checkpoint };
}

/** Opens a stored checkpoint column (the failure path re-reads it raw). */
export function openCheckpoint(userId: string, turnId: string,
  value: Record<string, unknown>, actorId: string | null = null) {
  return decodeNumoCheckpoint(userId, turnId, value, actorId);
}

/**
 * The turn's error message for both rows that carry it (the turn and its
 * conversation), each sealed under its own binding. The owner is read from the
 * turn row when the caller does not know it.
 */
export async function sealTurnError(service: SupabaseClient, input: {
  turnId: string;
  userId: string;
  errorMessage: string | null;
}): Promise<{ turn: string | null; conversation: string | null }> {
  const { errorMessage } = input;
  if (!errorMessage || !await shouldProtectNumoErrors(service)) {
    return { turn: errorMessage, conversation: errorMessage };
  }
  const { data: scope, error: scopeError } = await service
    .from("numo_assistant_turns").select("user_id,conversation_id")
    .eq("id", input.turnId).single();
  if (scopeError || !scope?.user_id || !scope.conversation_id ||
      input.userId !== scope.user_id) {
    throw new Error("Unable to resolve Numo error scope");
  }
  const [turn, conversation] = await Promise.all([
    encodeNumoError(scope.user_id, "numo_assistant_turns", input.turnId, errorMessage),
    encodeNumoError(scope.user_id, "conversations", scope.conversation_id, errorMessage),
  ]);
  return { turn, conversation };
}

/** A `model` or `tools` checkpoint is sealed; a `user_wait` or `done` one is not. */
export async function sealCheckpoint(service: SupabaseClient, input: {
  userId: string;
  turnId: string;
  checkpoint: Record<string, unknown>;
}): Promise<unknown> {
  const { checkpoint } = input;
  return (checkpoint.phase === "model" || checkpoint.phase === "tools") &&
    await shouldProtectNumoToolContent(service)
    ? encodeNumoCheckpoint(input.userId, input.turnId, checkpoint)
    : checkpoint;
}

/** The turn's outcome text, sealed when final content is protected. */
export async function sealOutcome(service: SupabaseClient, input: {
  userId: string;
  turnId: string;
  outcome: string | null;
}): Promise<string | null> {
  return input.outcome != null && await shouldProtectNumoFinalContent(service)
    ? encodeNumoTurnOutcome(input.userId, input.turnId, input.outcome)
    : input.outcome;
}

// ---------------------------------------------------------------------------
// Messages written by the turn service.

/**
 * The columns of the turn's final assistant message. Protected, the content
 * and the reasoning metadata travel inside the seal and the row keeps only the
 * payload version.
 */
export async function sealFinalMessage(service: SupabaseClient, input: {
  userId: string;
  messageId: string;
  content: string | null;
  metadata: Record<string, unknown>;
}): Promise<{ content: string | null; metadata: Record<string, unknown>;
  final_payload_version?: number }> {
  const sealed = await shouldProtectNumoFinalContent(service)
    ? await encodeNumoFinalMessage(input.userId, input.messageId, {
        content: input.content, context: null, metadata: input.metadata,
        tool_call_id: null, tool_name: null,
      })
    : null;
  return {
    content: sealed?.content ?? input.content,
    metadata: sealed ? {} : input.metadata,
    ...(sealed ? { final_payload_version: sealed.final_payload_version } : {}),
  };
}

/** Opens the final message a previous job already saved for this turn. */
export function openFinalMessage(userId: string, row: {
  id: string;
  content: string | null;
  context: unknown;
  metadata: unknown;
  tool_call_id: string | null;
  tool_name: string | null;
  final_payload_version?: number;
}) {
  return decodeNumoFinalMessage(userId, row);
}

/** The assistant message of a tool round and its `tools` checkpoint, sealed together. */
export async function sealToolRound(service: SupabaseClient, input: {
  userId: string;
  turnId: string;
  messageId: string;
  round: {
    assistantContent: string | null;
    assistantReasoning: unknown;
    pendingToolCalls: AssistantToolCall[];
    roundCount: number;
    completionRepairs?: number;
  };
}): Promise<{ message: { content: string; tool_payload_version: number };
  checkpoint: unknown } | null> {
  if (!await shouldProtectNumoToolContent(service)) return null;
  const { round } = input;
  const message = await encodeNumoToolMessage(input.userId, input.messageId, {
    role: "assistant", content: round.assistantContent,
    tool_calls: round.pendingToolCalls, context: null,
    metadata: round.assistantReasoning ? { reasoning: round.assistantReasoning } : {},
  });
  const checkpoint = await encodeNumoCheckpoint(input.userId, input.turnId, {
    phase: "tools", assistantContent: round.assistantContent,
    assistantReasoning: round.assistantReasoning,
    assistantMessageId: input.messageId,
    pendingToolCalls: round.pendingToolCalls,
    completedToolCallIds: [], roundCount: round.roundCount,
    completionRepairs: round.completionRepairs ?? 0,
  });
  return { message: { content: message.content, tool_payload_version: message.tool_payload_version },
    checkpoint };
}

export interface ToolMessageToSeal {
  messageId: string;
  role: "assistant" | "tool";
  content: string | null;
  toolCalls: AssistantToolCall[] | null;
  metadata: unknown;
}

/**
 * Sealing columns of tool-role or assistant tool-call rows, one entry per
 * message: spread each over its plain row. Every entry is `null` when tool
 * content is not protected. The protection state is read once for the batch.
 */
export async function sealToolMessages(service: SupabaseClient, userId: string,
  messages: ToolMessageToSeal[]) {
  if (!await shouldProtectNumoToolContent(service)) return messages.map(() => null);
  return Promise.all(messages.map((message) => encodeNumoToolMessage(userId, message.messageId, {
    role: message.role, content: message.content, tool_calls: message.toolCalls,
    context: null, metadata: message.metadata,
  })));
}

// ---------------------------------------------------------------------------
// Context summary.

export async function sealSummary(service: SupabaseClient, input: {
  userId: string;
  conversationId: string;
  summary: string;
}): Promise<string> {
  return await shouldProtectContextSummary(service)
    ? await encodeContextSummary(input.userId, input.conversationId, input.summary)
    : input.summary;
}

export function openSummary(userId: string, conversationId: string, value: string) {
  return decodeContextSummary(userId, conversationId, value);
}

// ---------------------------------------------------------------------------
// Journaled turn events.

/** The payload of one journal event, sealed under the turn's owner when protected. */
export async function sealTurnEvent(service: SupabaseClient, input: {
  turnId: string;
  eventId: string;
  userId?: string;
  payload: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  if (!await shouldProtectNumoTurnEvents(service)) return input.payload;
  let owner = input.userId;
  if (!owner) {
    const turn = await service.from("numo_assistant_turns").select("user_id")
      .eq("id", input.turnId).maybeSingle();
    if (turn.error || !turn.data?.user_id) {
      throw new Error("Numo activity owner is unavailable");
    }
    owner = turn.data.user_id as string;
  }
  return encodeNumoTurnEvent(owner, input.turnId, input.eventId, input.payload);
}

// ---------------------------------------------------------------------------
// Tool operations (the ledger rows that make a tool call replay-safe).

export async function sealToolArguments(service: SupabaseClient, input: {
  userId: string;
  turnId: string;
  toolCallId: string;
  args: Record<string, unknown>;
}): Promise<{ value: Record<string, unknown>; version: number; digest: string } | null> {
  if (!await shouldProtectNumoToolContent(service)) return null;
  const sealed = await encodeNumoToolOperationValue(input.userId, input.turnId,
    input.toolCallId, "arguments", input.args);
  return { ...sealed, digest: await numoToolArgumentsDigest(input.userId, input.args) };
}

export async function sealToolOutcome(service: SupabaseClient, input: {
  userId: string;
  turnId: string;
  toolCallId: string;
  result: unknown;
  modelResult: unknown;
}): Promise<{ result: { value: Record<string, unknown>; version: number };
  modelResult: { value: Record<string, unknown>; version: number } } | null> {
  if (!await shouldProtectNumoToolContent(service)) return null;
  const [result, modelResult] = await Promise.all([
    encodeNumoToolOperationValue(input.userId, input.turnId, input.toolCallId,
      "result", input.result ?? null),
    encodeNumoToolOperationValue(input.userId, input.turnId, input.toolCallId,
      "model_result", input.modelResult ?? null),
  ]);
  return { result, modelResult };
}

export function openToolOperationValue(input: {
  userId: string;
  turnId: string;
  toolCallId: string;
  column: "result" | "model_result";
  value: unknown;
  version: number;
}) {
  return decodeNumoToolOperationValue(input.userId, input.turnId, input.toolCallId,
    input.column, input.value, input.version);
}

// ---------------------------------------------------------------------------
// Reading history.

/**
 * Opens the protected rows of a message list: user messages, final answers,
 * then tool rounds and results, each refetched from the caller's own client
 * before opening. A plain row passes through.
 */
export async function openMessages<T extends Record<string, unknown>>(
  service: SupabaseClient, rows: T[], actorId: string | null): Promise<T[]> {
  return hydrateNumoToolMessages(service,
    await hydrateNumoFinalMessages(service,
      await hydrateNumoUserMessages(service, rows, actorId), actorId), actorId);
}

/** Opens one user message row read by its owner (a single-row read path). */
export function openUserMessage<T extends Parameters<typeof decodeNumoUserMessage>[1]>(
  userId: string, row: T, actorId: string | null = null): Promise<T> {
  return decodeNumoUserMessage(userId, row, actorId);
}

/** Opens one tool-role or tool-call row read by its owner. */
export function openToolMessage<T extends Parameters<typeof decodeNumoToolMessage>[1]>(
  userId: string, row: T, actorId: string | null = null): Promise<T> {
  return decodeNumoToolMessage(userId, row, actorId);
}

export function openConversationTitle(userId: string, conversationId: string,
  value: string | null, actorId: string | null = null) {
  return decodeConversationTitle(userId, conversationId, value, actorId);
}

/** A conversation title as stored: sealed when titles are protected. */
export async function sealConversationTitle(service: SupabaseClient, userId: string,
  conversationId: string, title: string): Promise<string | null> {
  return await shouldProtectConversationTitle(service)
    ? await encodeConversationTitle(userId, conversationId, title)
    : title;
}

export function openError(userId: string, source: NumoErrorSource, rowId: string,
  value: string | null, actorId: string | null = null) {
  return decodeNumoError(userId, source, rowId, value, actorId);
}

export { isEncryptedNumoTurnOutcome as isSealedOutcome };

export function openOutcome(userId: string, turnId: string, value: string | null,
  actorId: string | null = null) {
  return decodeNumoTurnOutcome(userId, turnId, value, actorId);
}

export function openTurnEvent(...args: Parameters<typeof decodeNumoTurnEvent>) {
  return decodeNumoTurnEvent(...args);
}
