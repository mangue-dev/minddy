import type { AssistantToolCall } from "@/lib/assistant-types";
import type { ProcessChatCheckpoint } from "@/lib/server/assistant/loop";

export interface ToolsRound {
  assistantContent: string | null;
  assistantReasoning: ProcessChatCheckpoint["assistantReasoning"];
  assistantMessageId: string;
  pendingToolCalls: AssistantToolCall[];
  completedToolCallIds: string[];
  roundCount: number;
  completionRepairs: number;
  /** The output ceiling a truncated reply raised; absent while it is the default. */
  outputTokenBase?: number;
}

/**
 * The `tools` checkpoint of a round: what a resumed turn needs to carry on
 * with the round's remaining calls. The loop, the sealed writer of a new round
 * and the tool-result writes all build it here, so no copy forgets a field.
 * The plain database function that commits a new round (`checkpoint_numo_tool_round`)
 * builds its own and does not keep `outputTokenBase` yet.
 */
export function toolsCheckpoint(round: ToolsRound): ProcessChatCheckpoint {
  return {
    phase: "tools",
    assistantContent: round.assistantContent,
    assistantReasoning: round.assistantReasoning,
    assistantMessageId: round.assistantMessageId,
    pendingToolCalls: round.pendingToolCalls,
    completedToolCallIds: round.completedToolCallIds,
    roundCount: round.roundCount,
    completionRepairs: round.completionRepairs,
    ...(round.outputTokenBase !== undefined ? { outputTokenBase: round.outputTokenBase } : {}),
  };
}
