import "server-only";

/**
 * Where a product write comes from, for the `source` property of server
 * analytics events (MIN-78, MIN-1189). One dimension across issues, comments,
 * pages and projects, so PostHog can answer "who really creates the work?":
 *
 * - `web`: a person in the app (browser, desktop or mobile shell);
 * - `mcp`: a coding agent or another MCP client, through an OAuth grant;
 * - `numo`: a Numo turn;
 * - `integration`: the public API (`/api/v1`, `mdy_` keys);
 * - `forge`: the synchronization of a linked repository;
 * - `system`: automated work with no acting account.
 *
 * Derived from provenance markers the write paths already receive, so no
 * route needs a new parameter.
 */
export type WriteSource = "web" | "mcp" | "numo" | "integration" | "forge" | "system";

export function resolveWriteSource(params: {
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
  integrationId?: string | null;
  /** Provider behind the write when it comes from a linked repository's synchronization. */
  forge?: string | null;
  actorId?: string | null;
}): WriteSource {
  if (params.forge) return "forge";
  if (params.integrationId) return "integration";
  if (params.viaAssistant) return "numo";
  if (params.mcpKeyId) return "mcp";
  if (!params.actorId) return "system";
  return "web";
}
