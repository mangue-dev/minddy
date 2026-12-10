import "server-only";

import { assertAiAllowedInBackground, assertAiConsent } from "@/lib/server/ai-consent";
import { randomUUID } from "node:crypto";
import { getServiceClient } from "@/lib/supabase-service";
import { sealAdmissionMessage, sealTurnIntent } from "./conversation-content";
import { compositeRow } from "./turn-types";
import type { BeginNumoTurnInput, NumoTurn } from "./turn-types";
import { hydrateNumoTurn } from "./turn-store";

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
  if (error) throw new Error(error.message);
  const turn = compositeRow<NumoTurn>(data);
  if (!turn) throw new Error("Numo turn was not created");
  return hydrateNumoTurn(turn, input.userId);
}

