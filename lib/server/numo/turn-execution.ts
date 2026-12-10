import "server-only";

import { defaultTierOfCallKey } from "@/lib/ai-router";
import { withEventActor, withRoutineCause } from "@/lib/server/supabase-fetch";
import { runAsBackgroundAiWork } from "@/lib/server/ai-consent";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ChosenProviderUnavailableError, ProviderRequestError, captureBackgroundException } from "@/lib/server/ai-provider-errors";
import type { NumoTurnStatus } from "@/lib/assistant-types";
import { getServiceClient } from "@/lib/supabase-service";
import { resolveAiRuntime, type ResolvedAiRuntime } from "@/lib/server/ai-runtime";
import { recordAiUsage, spentFromNumoOperation } from "@/lib/server/ai-usage";
import { isPlanLimitError } from "@/lib/server/plan-limit-error";
import { AmbiguousToolExecutionError, NumoCompletionError, processChat } from "@/lib/server/assistant/loop";
import { openCheckpoint, openFinalMessage, sealSummary, sealToolRound } from "./conversation-content";
import { createTurnMessageStore } from "./turn-message-store";
import type { SafeEmitter } from "@/lib/server/assistant/sse";
import { failNumoSurfaceProjection, projectNumoSurfaceTurn, withNumoSurfaceEmitter } from "./surface-projection";
import { notifyRoutineOfNumoTurn } from "@/lib/server/routine-hooks";
import { afterOrNow } from "@/lib/server/after-safe";
import { canonicalAppOrigin } from "@/lib/server/app-origin";
import { numoJobDeadline, numoTurnHandoffAvailable, numoTurnShouldHandOff } from "./job-deadline";
import { scheduleHomeBriefRewrite } from "./home-brief";
import { NumoClaimLostError, NumoUsageExhaustedError, compositeRow } from "./turn-types";
import type { ExecuteNumoTurnResult, NumoTurn, NumoTurnCheckpoint } from "./turn-types";
import { checkpointRecord, checkpointTurn, handOffNumoTurn, hydrateNumoTurn, saveFinalMessage, stopRequested } from "./turn-store";
import { createDurableNumoEmitter } from "./turn-journal";
import { buildExecutionInput } from "./turn-input";
import { createToolLedger } from "./turn-tool-ledger";
import { ensureNumoOperationBudget, providerCapExhausted } from "./turn-budget";
import { turnStopSignals } from "./turn-stop";

/** Jobs a turn may use before it fails; a handoff (MIN-1010) does not count. */
export const NUMO_TURN_MAX_ATTEMPTS = 3;
export const NUMO_TURN_ATTEMPTS_SPENT_MESSAGE =
  "Numo was interrupted several times while answering and stopped. Send your request again.";

async function executeNumoTurnCore(input: {
  turnId: string;
  readClient: SupabaseClient;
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
  readClient: SupabaseClient;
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
  const { data: savedFinal, error: savedFinalError } = await service.from("assistant_messages")
    .select("id,content,context,metadata,tool_call_id,tool_name,final_payload_version")
    .eq("turn_id", claimed.id)
    .eq("role", "assistant")
    .is("tool_calls", null)
    .eq("tool_payload_version", 0)
    .maybeSingle();
  if (savedFinalError) throw new Error("Unable to read saved Numo answer");
  if (savedFinal?.id) {
    const readableFinal = await openFinalMessage(claimed.user_id,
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
    const { readClient } = input;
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
      mode: execution.mode,
      userId: claimed.user_id,
      supabase: readClient,
      service,
      locale: claimed.intent.locale,
      timezone: claimed.intent.timezone,
      numoDefaultStatus: claimed.intent.numoDefaultStatus,
      adminGrant: execution.adminGrant,
      deferredTools: execution.deferredTools,
      onJournalChange: () => { journalChanged = true; },
      model: runtime.model,
      aiRuntime: runtime,
      conversationId: claimed.conversation_id,
      reasoningLevel: claimed.reasoning_level ?? undefined,
      webSearch: { runId: claimed.run_id, used: 0 },
      turnId: claimed.id,
      operationBudgetUsd: claimed.intent.operationBudgetUsd ?? null,
      operationBudgetPercent: claimed.intent.operationBudgetPercent ?? null,
      resumeCheckpoint: claimed.checkpoint?.phase === "model" || claimed.checkpoint?.phase === "tools"
        ? claimed.checkpoint
        : null,
      persistCheckpoint: async (checkpoint) => {
        const persisted = await checkpointTurn({
          service,
          turnId: claimed.id,
          claimToken,
          userId: claimed.user_id,
          status: "running",
          checkpoint: checkpoint as unknown as Record<string, unknown>,
        });
        latestCheckpoint = persisted.checkpoint;
      },
      persistToolRound: async (toolRound) => {
        const messageId = randomUUID();
        const sealed = await sealToolRound(service, {
          userId: claimed.user_id, turnId: claimed.id, messageId, round: toolRound,
        });
        const { data, error } = sealed
          ? await service.rpc("checkpoint_numo_tool_round_protected", {
              p_turn_id: claimed.id, p_claim_token: claimToken,
              p_message_id: messageId, p_content: sealed.message.content,
              p_payload_version: sealed.message.tool_payload_version,
              p_checkpoint: sealed.checkpoint, p_round_count: toolRound.roundCount,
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
      ...createTurnMessageStore({
        service, userId: claimed.user_id, conversationId: claimed.conversation_id, turnId: claimed.id,
      }),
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
          const value = await sealSummary(service, {
            userId: claimed.user_id, conversationId: claimed.conversation_id, summary,
          });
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
        userId: claimed.user_id,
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
        userId: claimed.user_id,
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
          userId: claimed.user_id,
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
      ? await openCheckpoint(claimed.user_id, claimed.id,
          storedFailureCheckpoint as unknown as Record<string, unknown>) as
          unknown as NumoTurnCheckpoint
      : latestCheckpoint;
    let turn: NumoTurn;
    try {
      turn = await checkpointTurn({
        service,
        turnId: claimed.id,
        claimToken,
        userId: claimed.user_id,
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
          userId: claimed.user_id,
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
  readClient: SupabaseClient;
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
export async function settleNumoTurn(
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
