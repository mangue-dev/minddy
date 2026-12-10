import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssistantToolCall } from "@/lib/assistant-types";
import type { NumoToolResultMetadata } from "@/lib/numo-tool-messages";
import { COMPACTION_TOOL_NAME } from "@/lib/server/assistant/context-compaction";
import { sealToolMessages } from "./conversation-content";

/**
 * The rows the loop stores while a turn runs: one tool result per call, and
 * the compaction step. The loop decides what a row says; this store decides
 * how it is written (sealed or plain, which columns), through the turn
 * service's content-protection layer.
 */
export interface TurnMessageStore {
  /** Stores one tool result. A replay of the same result is not an error. */
  storeToolResult: (input: {
    toolCallId: string;
    toolName: string;
    content: string;
    metadata: NumoToolResultMetadata;
  }) => Promise<void>;
  /**
   * Stores the compaction step as a tool call and its result, so the
   * conversation shows it after a reload like any other step. Both rows are
   * marked `context_compaction`: the next turns leave them out of the model's
   * history. Returns the id of the call's message.
   */
  storeCompactionStep: (input: { callId: string; success: boolean }) => Promise<string>;
}

export function createTurnMessageStore(scope: {
  service: SupabaseClient;
  userId: string;
  conversationId: string;
  turnId: string;
}): TurnMessageStore {
  const { service, userId, conversationId, turnId } = scope;
  return {
    async storeToolResult(input) {
      const [sealed] = await sealToolMessages(service, userId, [{
        messageId: randomUUID(), role: "tool", content: input.content,
        toolCalls: null, metadata: input.metadata,
      }]);
      const { error } = await service.from("assistant_messages").insert({
        conversation_id: conversationId,
        turn_id: turnId,
        role: "tool",
        content: input.content,
        tool_call_id: input.toolCallId,
        tool_name: input.toolName,
        metadata: input.metadata,
        ...sealed,
      });
      if (!error) return;
      // A completed ledger entry can be replayed after the message insert committed
      // but before its checkpoint did. The per-turn partial unique index proves that
      // this conflict is the same tool result, so it is safe to reuse.
      if (error.code === "23505") return;
      throw new Error(error.message);
    },

    async storeCompactionStep({ callId, success }) {
      const call: AssistantToolCall = {
        id: callId, type: "function", function: { name: COMPACTION_TOOL_NAME, arguments: "{}" },
      };
      const result = JSON.stringify({ status: success ? "compacted" : "failed" });
      const callMetadata = { context_compaction: true as const };
      const resultMetadata: NumoToolResultMetadata = { success, context_compaction: true };
      const callMessageId = randomUUID();
      const resultId = randomUUID();
      const [sealedCall, sealedResult] = await sealToolMessages(service, userId, [
        { messageId: callMessageId, role: "assistant", content: null, toolCalls: [call], metadata: callMetadata },
        { messageId: resultId, role: "tool", content: result, toolCalls: null, metadata: resultMetadata },
      ]);
      // Explicit times keep the call before its result in the thread's order.
      const at = Date.now();
      const { error } = await service.from("assistant_messages").insert([
        {
          id: callMessageId, conversation_id: conversationId, turn_id: turnId, role: "assistant",
          content: null, tool_calls: [call], metadata: callMetadata,
          created_at: new Date(at).toISOString(), ...sealedCall,
        },
        {
          id: resultId, conversation_id: conversationId, turn_id: turnId, role: "tool",
          content: result, tool_call_id: callId, tool_name: COMPACTION_TOOL_NAME, metadata: resultMetadata,
          created_at: new Date(at + 1).toISOString(), ...sealedResult,
        },
      ]);
      if (error) throw new Error(error.message);
      return callMessageId;
    },
  };
}
