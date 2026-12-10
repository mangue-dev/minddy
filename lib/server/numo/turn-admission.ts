import "server-only";

import { assertAiAllowedInBackground, assertAiConsent } from "@/lib/server/ai-consent";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getServiceClient } from "@/lib/supabase-service";
import { resolveNumoDefaultStatus } from "@/lib/numo-default-status";
import { resolveNumoMemoryEnabled } from "@/lib/numo-memory";
import { sealAdmissionMessage, sealTurnIntent } from "./conversation-content";
import { encodeConversationTitle, shouldProtectConversationTitle } from "./conversation-title-content";
import { compositeRow } from "./turn-types";
import type { BeginNumoTurnInput, NumoTurn, NumoTurnIntent } from "./turn-types";
import { hydrateNumoTurn } from "./turn-store";

/**
 * SQLSTATE `begin_numo_turn` raises when the conversation already holds an
 * active turn. The message stays `conversation_busy` so the code of the
 * previous release, which matched the message, keeps working against the new
 * function, and this code keeps recognizing the old function's `55000`.
 */
export const CONVERSATION_BUSY_SQLSTATE = "NM001";
const CONVERSATION_BUSY_MESSAGE = "conversation_busy";

export class ConversationBusyError extends Error {
  constructor() {
    super(CONVERSATION_BUSY_MESSAGE);
    this.name = "ConversationBusyError";
  }
}

/** The one test for "this conversation already runs a turn", whatever its source. */
export function isConversationBusyError(error: unknown): boolean {
  if (error instanceof ConversationBusyError) return true;
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return code === CONVERSATION_BUSY_SQLSTATE
    || (typeof message === "string" && message.includes(CONVERSATION_BUSY_MESSAGE));
}

/** The intent fields every admitted turn carries, whoever started it. */
export function baseTurnIntent(input: {
  projectId: string | null;
  locale: string;
  timezone: string;
  userMetadata: Record<string, unknown> | null | undefined;
  provider?: NumoTurnIntent["provider"] | null;
  routing?: NumoTurnIntent["routing"] | null;
}): NumoTurnIntent {
  return {
    projectId: input.projectId,
    locale: input.locale,
    timezone: input.timezone,
    numoDefaultStatus: resolveNumoDefaultStatus(input.userMetadata),
    webSearchEnabled: true,
    memoryEnabled: resolveNumoMemoryEnabled(input.userMetadata),
    ...(input.provider ? { provider: input.provider } : {}),
    ...(input.routing ? { routing: input.routing } : {}),
  };
}

/** A conversation title as the column stores it: sealed when titles are protected. */
export async function storedConversationTitle(service: SupabaseClient, input: {
  userId: string;
  conversationId: string;
  title: string;
}): Promise<string | null> {
  return await shouldProtectConversationTitle(service)
    ? encodeConversationTitle(input.userId, input.conversationId, input.title)
    : input.title;
}

export interface AdmitNumoTurnInput {
  /** Who asks: the interactive composer, or a server-started intent. */
  origin: "chat" | "intent";
  turn: BeginNumoTurnInput;
  /**
   * Remove this conversation when no turn is admitted. Set by an origin that
   * created the conversation for this very turn and keeps nothing else in it.
   */
  discardOnFailure?: boolean;
}

/**
 * The one way a request becomes a Numo turn. Busy detection and the typed
 * `ConversationBusyError` live here; each caller maps the error to its own
 * answer (the chat route answers 409, a server intent rethrows to its caller).
 * Budget checks and conversation lookup stay with the caller because their
 * order against the rest of a request differs per origin.
 */
export async function admitNumoTurn(input: AdmitNumoTurnInput): Promise<NumoTurn> {
  try {
    return await beginNumoTurn(input.turn);
  } catch (error) {
    if (input.discardOnFailure) {
      await getServiceClient()
        .from("conversations")
        .delete()
        .eq("id", input.turn.conversationId)
        .eq("user_id", input.turn.userId);
    }
    throw error;
  }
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
  const prepareIntent = () => sealTurnIntent(service, input,
    input.intent as unknown as Record<string, unknown>, input.intent);
  // The two protected payloads have independent bindings. Prepare both before
  // the authoritative admission RPC instead of serializing their scope reads.
  const [message, intent] = await Promise.all([
    sealAdmissionMessage(service, {
      userId: input.userId, messageId, content: input.content,
      context: input.context, metadata: input.metadata,
    }),
    prepareIntent(),
  ]);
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
    ...message,
  };
  // A turn holds no budget of its own (MIN-869): the account's OpenRouter key
  // caps what concurrent conversations spend together, and the pre-flight
  // refuses a turn once the monthly allowance is used.
  const { data, error } = await service.rpc("begin_numo_turn", params);
  if (error) throw isConversationBusyError(error) ? new ConversationBusyError() : new Error(error.message);
  const turn = compositeRow<NumoTurn>(data);
  if (!turn) throw new Error("Numo turn was not created");
  return hydrateNumoTurn(turn, input.userId);
}

