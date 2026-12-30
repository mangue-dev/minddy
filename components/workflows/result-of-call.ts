import { isUuid } from "@/lib/app-urls";
import { codeToolOf } from "@/lib/code-agent/tool-labels";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { checkedRecordSchema, readWorkflowResult, type WorkflowResult } from "@/lib/workflows/result";
import { minddyToolCall } from "@/components/code-agent/minddy-tool-call";

/**
 * The card a call published (MIN-1284), or null: another call, one still
 * running or refused, or arguments that were cut. The call then keeps its
 * ordinary line. The records are the ones the tool answered with, checked and
 * under their own ids. A script of OpenCode's may keep that answer to itself:
 * the ids it was called with then stand, and the reader's own access still
 * decides what each one shows.
 */
export function publishedResult(item: ToolCallItem): WorkflowResult | null {
  if (item.status !== "complete" || item.success === false) return null;
  // The arguments name the tool: most calls are not worth reading them for.
  if (!item.arguments?.includes("publish_result")) return null;
  const tool = codeToolOf(item);
  const call = minddyToolCall(item, tool);
  if (call?.name !== "publish_result" || tool?.kind !== "mcp") return null;
  const result = readWorkflowResult(tool.arguments);
  if (!result) return null;
  const answered = checkedRecordSchema.array().safeParse((call.result as { records?: unknown } | undefined)?.records);
  return { ...result, records: answered.success ? answered.data : result.records?.filter(({ id }) => isUuid(id)) ?? [] };
}
