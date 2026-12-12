import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { registerMinddyTools } from "@/lib/server/mcp/tools";
import { verifyMcpToken } from "@/lib/server/mcp/auth";
import { MCP_HANDLER_OPTIONS } from "@/lib/server/mcp/handler-options";
import { withPrivateNoStore } from "@/lib/server/private-response";
import { oauthIssuer } from "@/lib/server/oauth/issuer";

/**
 * minddy MCP server — stateless Streamable HTTP (a new McpServer per
 * POST, with no sessions or server notifications: a “tools-only” profile,
 * suitable for serverless). Auth OAuth 2.1 only: 401 returns
 * resource_metadata, the client discovers the AS (well-known) and opens the
 * browser for consent — the agent acts as the user who has
 * allowed.
 *
 *   claude mcp add --scope user --transport http minddy <url>/api/mcp
 * (then /mcp in Claude Code to authenticate)
 */

const handler = createMcpHandler(
  (server) => registerMinddyTools(server),
  MCP_HANDLER_OPTIONS,
);

// `resourceUrl` anchors the 401's `resource_metadata` to the issuer, like the
// `.well-known` routes. Without it mcp-handler reads `x-forwarded-host` or the
// request URL, a value the caller chooses, and a local instance behind Docker's
// port mapping could announce an origin no client can reach (MIN-859).
const authedHandler = withMcpAuth(handler, verifyMcpToken, {
  required: true,
  resourceUrl: oauthIssuer(),
});
const privateHandler = withPrivateNoStore(authedHandler);

export { privateHandler as GET, privateHandler as POST, privateHandler as DELETE };
export const maxDuration = 60;
