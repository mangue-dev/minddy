import { splitMentionLinks, type MentionLink } from "@/lib/mention-link";

/**
 * The text a CLI receives for a message written in minddy (MIN-1132). A
 * mention is stored as a link without a name (`[@](mention:issue/<id>)`, see
 * lib/mention-link.ts), which the chat shows as a live pill. The CLI reads
 * it as what it points to and the id minddy's MCP tools take, and a date as
 * the date itself. The conversation keeps the message as written.
 */
export function codeCliText(text: string): string {
  const parts = splitMentionLinks(text);
  return parts.length === 1 && typeof parts[0] === "string"
    ? text
    : parts.map((part) => (typeof part === "string" ? part : mentionForCli(part))).join("");
}

const NAMES: Partial<Record<MentionLink["type"], string>> = {
  pull_request: "pull request",
  scratchpad: "task notebook",
  mcp: "MCP server",
};

function mentionForCli({ type, id, meta }: MentionLink): string {
  if (type === "date") {
    const time = meta?.time ? ` ${meta.time}` : "";
    const end = meta?.end ? ` to ${meta.end}` : "";
    return `${id}${time}${end}`;
  }
  if (type === "scratchpad") return "the minddy task notebook";
  const project = meta?.project ? ` of project ${meta.project}` : "";
  return `minddy ${NAMES[type] ?? type} ${id}${project}`;
}
