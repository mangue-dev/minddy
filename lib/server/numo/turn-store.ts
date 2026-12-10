import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NumoTurnStatus } from "@/lib/assistant-types";
import { openTurnColumns, sealCheckpoint, sealFinalMessage, sealOutcome, sealTurnError } from "./conversation-content";
import { NumoClaimLostError, compositeRow } from "./turn-types";
import type { NumoTurn, NumoTurnCheckpoint, NumoTurnIntent } from "./turn-types";

export async function hydrateNumoTurn<T extends NumoTurn>(row: T,
  actorId: string | null = null): Promise<T> {
  const { intent, outcome, errorMessage, checkpoint } = await openTurnColumns(row, actorId);
  return { ...row, intent: intent as unknown as NumoTurnIntent,
    checkpoint: checkpoint as unknown as NumoTurnCheckpoint,
    outcome, error_message: errorMessage };
}

export function checkpointRecord(checkpoint: NumoTurnCheckpoint): Record<string, unknown> {
  return checkpoint as unknown as Record<string, unknown>;
}

/**
 * Moves a claimed turn to `status` with its checkpoint, outcome, error and cost.
 * `userId` is the turn's owner: it scopes every protected column, so the
 * caller supplies it instead of this function reading the turn row again.
 */
export async function checkpointTurn(input: {
  service: SupabaseClient;
  turnId: string;
  claimToken: string;
  userId: string;
  status: Exclude<NumoTurnStatus, "queued" | "stopping">;
  checkpoint?: Record<string, unknown>;
  errorMessage?: string | null;
  outcome?: string | null;
  costUsd?: number | null;
}): Promise<NumoTurn> {
  const { service, turnId, userId } = input;
  const error = await sealTurnError(service, { turnId, userId, errorMessage: input.errorMessage ?? null });
  const { data, error: rpcError } = await service.rpc("checkpoint_numo_turn", {
    p_turn_id: turnId,
    p_claim_token: input.claimToken,
    p_status: input.status,
    p_checkpoint: input.checkpoint
      ? await sealCheckpoint(service, { userId, turnId, checkpoint: input.checkpoint })
      : {},
    p_error_message: error.turn,
    p_conversation_error_message: error.conversation,
    p_outcome: await sealOutcome(service, { userId, turnId, outcome: input.outcome ?? null }),
    p_cost_usd: input.costUsd ?? null,
  });
  if (rpcError) throw new Error(rpcError.message);
  const turn = compositeRow<NumoTurn>(data);
  if (!turn) throw new NumoClaimLostError();
  return hydrateNumoTurn(turn);
}

export async function stopRequested(service: SupabaseClient, turnId: string, claimToken: string) {
  const { data, error } = await service.from("numo_assistant_turns")
    .select("status").eq("id", turnId).eq("claim_token", claimToken).maybeSingle();
  if (error) throw new Error("Unable to read Numo execution authority");
  // A stolen/cleared claim must stop its old provider request too.
  return !data || (data as { status?: string }).status !== "running";
}

export async function saveFinalMessage(input: {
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
  const columns = await sealFinalMessage(input.service, {
    userId: input.userId,
    messageId,
    content: input.content,
    metadata: { ...(input.reasoning ? { reasoning: input.reasoning } : {}), ...input.metadata },
  });
  const { data, error } = await input.service.from("assistant_messages").insert({
    id: messageId,
    conversation_id: input.conversationId,
    turn_id: input.turnId,
    role: "assistant",
    ...columns,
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
 * Give the turn back to the queue at a durable boundary (MIN-1010). The
 * checkpoint the loop wrote before stopping is kept as it is, the turn is due
 * at once, and the attempt this claim took is returned: changing jobs is not
 * a failure, so it never moves the turn toward its three-attempt ceiling.
 */
export async function handOffNumoTurn(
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
