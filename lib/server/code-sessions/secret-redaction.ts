import type { CodeEvent } from "@/lib/code-agent/events";

/**
 * What a teammate following a conversation does not see of a secret its agent
 * created (MIN-1277).
 *
 * A conversation attached to an issue is read by the whole project, people
 * without access to the secrets included. The call names the secret, and its
 * answer holds an address that anyone can send a value to for ten minutes. The
 * agent's shell command repeats that address, and so may a permission request.
 */

const CREATE_SECRET = "minddy_create_secret";
/** The address from its query on, whatever quoting or JSON escaping surrounds it. */
const UPLOAD_QUERY = /(\/api\/uploads\/secret)(?:\?|\\u003f|%3f)(?:\\u[0-9a-f]{4}|[^\s"'`<>\\])*/gi;

function withoutAddresses<T>(value: T): T {
  if (typeof value === "string") return value.replace(UPLOAD_QUERY, "$1") as T;
  if (Array.isArray(value)) return value.map(withoutAddresses) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutAddresses(item)])) as T;
  }
  return value;
}

/** Whether a call is the secret's creation, or a script that makes it. */
const createsSecret = (call: unknown) => JSON.stringify(call).includes(CREATE_SECRET);

export function withoutSecretDetails(event: CodeEvent): CodeEvent {
  if (event.type === "tool_started" && createsSecret([event.name, event.tool])) {
    const { tool } = event;
    if (tool.kind === "mcp") return { ...event, tool: { kind: "mcp", server: tool.server, tool: tool.tool } };
    if (tool.kind === "other") return { ...event, tool: { kind: "other" } };
    if (tool.kind === "command") return { ...event, tool: { ...tool, command: CREATE_SECRET } };
  }
  if (event.type === "approval" && createsSecret([event.tool, event.summary])) return { ...event, summary: "" };
  return withoutAddresses(event);
}
