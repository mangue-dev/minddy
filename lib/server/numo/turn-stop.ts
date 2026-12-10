import "server-only";

import { randomUUID } from "node:crypto";
import type { NumoTurnStatus } from "@/lib/assistant-types";
import { getServiceClient } from "@/lib/supabase-service";
import { sealTurnIntent } from "./conversation-content";
import type { NumoTurn } from "./turn-types";
import { hydrateNumoTurn } from "./turn-store";

// In-process stop registry: the stop POST (turn route / automations) runs in
// the same Node process as the executing turn most of the time, so a stop can
// be delivered as an event instead of waiting for the next `stopRequested`
// poll. Map value = the notifier registered by the executing turn; multi-pod
// deployments keep the DB read as the eventual backstop.
export const turnStopSignals = new Map<string, () => void>();

export function signalLocalTurnStop(turnId: string): boolean {
  const notify = turnStopSignals.get(turnId);
  if (!notify) return false;
  notify();
  return true;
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
      const intent = await sealTurnIntent(service, input, {}, {});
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
