import type { AssistantMessage, AssistantToolCall } from "./assistant-types";
import { storedToolResult, storedToolSuccess } from "./numo-tool-messages";

/**
 * The Numo tools that hand the turn to the user and wait for their gesture.
 * The client reads this list rather than the server's tool policy, which
 * `tool-policy.test.ts` keeps equal to it.
 */
export const WAITS_FOR_USER_TOOL_NAMES: ReadonlySet<string> = new Set(["ask_user", "propose_backlog"]);

/**
 * One tool call as the thread shows it: a persisted call joined with its
 * outcome, or a call still streaming.
 */
export interface ToolCallItem {
  id: string;
  name: string;
  arguments?: string;
  status: "running" | "complete";
  result?: unknown;
  success?: boolean;
}

/** What the thread knows of a call's outcome, kept by call id. */
export type ToolCallResult = Pick<ToolCallItem, "status" | "result" | "success">;

/** How a group heading counts a call: the families of `summarizeToolCalls`. */
export type ToolCallFamily = "search" | "lookup" | "update" | "other";

/**
 * Labels for tools the Numo table does not know, injected by a thread that
 * shows another agent's work (the code agent's CLI tools: `Bash`, `Edit`,
 * `apply_patch`…). Each member answers `null` for a call it leaves to the
 * Numo table and its generic fallback.
 */
export interface ToolCallLabelResolver {
  label(item: ToolCallItem): string | null;
  family?(item: ToolCallItem): ToolCallFamily | null;
}

/**
 * The outcome of each call, read from the thread's hidden role "tool"
 * messages: the map Numo's chat and the code agent's chat both render from.
 */
export function buildToolCallResultsFromMessages(messages: readonly AssistantMessage[]): Map<string, ToolCallResult> {
  const toolCallResults = new Map<string, ToolCallResult>();

  for (const message of messages) {
    if (message.role !== "tool" || !message.tool_call_id) continue;

    let result: unknown = undefined;
    if (message.content) {
      try {
        result = JSON.parse(message.content);
      } catch {
        result = message.content;
      }
    }
    // A result too big for the model travels in the metadata: `content` then
    // holds only the summary the model reads, while the screen needs the full
    // result (the seed proposal and its forty titles, MIN-173).
    const stored = storedToolResult(message.metadata);
    if (stored) result = stored.value;

    toolCallResults.set(message.tool_call_id, {
      status: "complete",
      result,
      success: storedToolSuccess(message.metadata),
    });
  }

  return toolCallResults;
}

/**
 * Persisted calls with their outcome. A call with no outcome yet is running,
 * and an outcome that does not say otherwise succeeded.
 */
export function toolCallItemsOf(
  calls: readonly AssistantToolCall[],
  results: ReadonlyMap<string, ToolCallResult> | undefined,
): ToolCallItem[] {
  return calls.map((call) => {
    const outcome = results?.get(call.id);
    return {
      id: call.id,
      name: call.function.name,
      arguments: call.function.arguments,
      status: outcome?.status ?? "running",
      result: outcome?.result,
      success: outcome?.success ?? true,
    };
  });
}
