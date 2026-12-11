import type { Namespace } from "@/lib/i18n-keys";
import { getMcpAgent, type McpAgent, type McpAgentId } from "@/lib/mcp-agents";
import type { PublicRouteKey } from "@/lib/public-routes";

/**
 * One public setup page per MCP client (MIN-1136): `/mcp/<slug>`, under the
 * `/mcp` overview that lists all of them. The commands and configuration come
 * from `lib/mcp-agents.ts`, the registry the account settings read, so a page
 * never shows an install step the product does not.
 *
 * Each page is a `lib/public-routes.ts` entry with its own namespace, which
 * holds what differs per client: the search title and description, and the
 * setup paragraph. Shared copy lives in the `McpClient` namespace.
 */

export interface McpClientPage {
  /** The agent this page installs. */
  agent: McpAgentId;
  /** URL segment under `/mcp/`, the client's own name. */
  slug: string;
  /** `lib/public-routes.ts` entry that serves this page. */
  routeKey: PublicRouteKey;
  /** Namespace of the page's own copy. */
  namespace: Namespace;
}

export const MCP_CLIENT_PAGES = [
  { agent: "claude", slug: "claude-code", routeKey: "mcpClaudeCode", namespace: "McpClaudeCode" },
  { agent: "claude-desktop", slug: "claude-desktop", routeKey: "mcpClaudeDesktop", namespace: "McpClaudeDesktop" },
  { agent: "codex", slug: "codex", routeKey: "mcpCodex", namespace: "McpCodex" },
  { agent: "cursor", slug: "cursor", routeKey: "mcpCursor", namespace: "McpCursor" },
  { agent: "gemini", slug: "gemini-cli", routeKey: "mcpGeminiCli", namespace: "McpGeminiCli" },
  { agent: "opencode", slug: "opencode", routeKey: "mcpOpencode", namespace: "McpOpencode" },
  { agent: "vscode", slug: "vs-code", routeKey: "mcpVsCode", namespace: "McpVsCode" },
  { agent: "windsurf", slug: "windsurf", routeKey: "mcpWindsurf", namespace: "McpWindsurf" },
] as const satisfies ReadonlyArray<McpClientPage>;

export function mcpClientPageBySlug(slug: string): (McpClientPage & { client: McpAgent }) | null {
  const page = MCP_CLIENT_PAGES.find((entry) => entry.slug === slug);
  return page ? { ...page, client: getMcpAgent(page.agent) } : null;
}

export function mcpClientPageByAgent(agent: McpAgentId): McpClientPage | null {
  return MCP_CLIENT_PAGES.find((entry) => entry.agent === agent) ?? null;
}

export function mcpClientPageByRouteKey(routeKey: string): (McpClientPage & { client: McpAgent }) | null {
  const page = MCP_CLIENT_PAGES.find((entry) => entry.routeKey === routeKey);
  return page ? { ...page, client: getMcpAgent(page.agent) } : null;
}
