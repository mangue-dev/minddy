import type { AssistantToolCall } from "./assistant-types";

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
