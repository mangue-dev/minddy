import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { type ToolExecutionLedger } from "@/lib/server/assistant/loop";
import type { ToolExecution } from "@/lib/server/assistant/execute-tool";
import { openToolOperationValue, sealToolArguments, sealToolOutcome } from "./conversation-content";
import { NumoClaimLostError } from "./turn-types";

export function createToolLedger(
  service: SupabaseClient,
  turnId: string,
  claimToken: string,
  userId: string,
): ToolExecutionLedger {
  return {
    async claim(input) {
      const sealed = await sealToolArguments(service, {
        userId, turnId, toolCallId: input.toolCallId, args: input.args,
      });
      const { data, error } = sealed
        ? await service.rpc("claim_numo_tool_operation_protected", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_tool_name: input.toolName,
            p_arguments: sealed.value,
            p_arguments_version: sealed.version,
            p_arguments_digest: sealed.digest,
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
          result: await openToolOperationValue({
            userId, turnId, toolCallId: input.toolCallId, column: "result",
            value: result.result, version: result.result_version ?? 0,
          }),
          modelResult: await openToolOperationValue({
            userId, turnId, toolCallId: input.toolCallId, column: "model_result",
            value: result.model_result, version: result.model_result_version ?? 0,
          }),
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
      const sealed = await sealToolOutcome(service, {
        userId, turnId, toolCallId: input.toolCallId,
        result: input.result, modelResult: input.modelResult,
      });
      const { data, error } = sealed
        ? await service.rpc("complete_numo_tool_operation_protected", {
            p_turn_id: turnId, p_claim_token: claimToken,
            p_tool_call_id: input.toolCallId, p_success: input.success,
            p_result: sealed.result.value,
            p_result_version: sealed.result.version,
            p_model_result: sealed.modelResult.value,
            p_model_result_version: sealed.modelResult.version,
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
