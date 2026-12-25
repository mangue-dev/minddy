import type { CodeTool } from "@/lib/code-agent/events";
import type { ToolCallItem } from "@/lib/tool-call-view";

/** The prefix minddy's MCP server gives its tools, whatever the CLI calls the server. */
const PREFIX = "minddy_";

/** MCP tools whose Numo counterpart has another name. */
const NUMO_NAMES: Record<string, string> = {
  add_attachment: "add_resource",
  add_to_cycle: "add_issues_to_cycle",
  configure_webhook: "update_integration_webhook",
  get_agent_conversation: "read_agent_conversation",
  get_image: "view_image",
  get_pull_request: "read_pull_request",
  get_setup_guide: "get_help",
  link_feedback: "link_feedback_to_issue",
  link_feedback_objective: "link_feedback_to_objective",
  move_to_cycle: "move_issues",
  promote_feedback: "promote_feedback_to_issue",
  remove_from_cycle: "remove_issues_from_cycle",
  respond_feedback: "respond_to_feedback",
  trash_page: "move_to_trash",
  update_plan_task: "update_plan_tasks",
  update_scratchpad_task: "update_scratchpad_tasks",
};

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

function parsedOutput(result: unknown): Record<string, unknown> | undefined {
  const output = record(result).output;
  if (typeof output !== "string") return undefined;
  try {
    return record(JSON.parse(output));
  } catch {
    // Cut, or not JSON: the label then does without it.
    return undefined;
  }
}

/** The arguments, in the words of Numo's tool: MCP also takes a lone task beside the list. */
function numoArguments(name: string, args: Record<string, unknown>): Record<string, unknown> {
  if (name === "update_issues") return { ...args, issue_ids: args.issues };
  if (/^(?:update_plan_task|update_scratchpad_task|add_scratchpad_tasks)$/.test(name) && !Array.isArray(args.tasks)) {
    return { ...args, tasks: [args] };
  }
  return args;
}

/** The answer, with a count where MCP lists the issues a cycle call changed. */
function numoResult(name: string, result: Record<string, unknown> | undefined) {
  if (!result || !name.endsWith("_cycle")) return result;
  return Object.fromEntries(Object.entries(result).map(([key, value]) =>
    [key, /^(?:added|moved|removed)$/.test(key) && Array.isArray(value) ? value.length : value]));
}

/** A call to minddy's MCP server, described as the Numo tool that does the same; null for any other call. */
export function minddyToolCall(item: ToolCallItem, tool: CodeTool | null): ToolCallItem | null {
  if (tool?.kind !== "mcp" || !tool.tool.startsWith(PREFIX)) return null;
  const name = tool.tool.slice(PREFIX.length);
  const args = record(tool.arguments);
  return {
    ...item,
    name: NUMO_NAMES[name] ?? name,
    arguments: JSON.stringify(numoArguments(name, args)),
    result: numoResult(name, parsedOutput(item.result)),
  };
}

/** Whether a call to minddy only reads, by its name. */
export const readsMinddy = (item: Pick<ToolCallItem, "name">) => /^(?:get|list|read|search|view)_/.test(item.name);
