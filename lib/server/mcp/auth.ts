import "server-only";

import type { AuthInfo } from "@modelcontextprotocol/server";
import { ACCESS_TOKEN_PREFIX } from "@/lib/server/oauth/crypto";
import { verifyOAuthAccessToken } from "@/lib/server/oauth/grants";

/**
 * Bearer verification for withMcpAuth: OAuth 2.1 only (mdyat_… tokens from a
 * browser consent; the old mdyk_ keys are gone). `undefined` answers 401 with
 * WWW-Authenticate and resource_metadata, so the client discovers the OAuth
 * flow on its own. keyId is the grant's "actor" row in api_keys, which carries
 * the rate limit, project access and timeline attribution ("Claude (mcp)"
 * with its logo).
 */
export async function verifyMcpToken(
  _req: Request,
  bearerToken?: string
): Promise<AuthInfo | undefined> {
  if (!bearerToken?.startsWith(ACCESS_TOKEN_PREFIX)) return undefined;

  const verified = await verifyOAuthAccessToken(bearerToken);
  if (!verified) return undefined;

  return {
    token: bearerToken,
    clientId: verified.userId,
    scopes: ["minddy"],
    // A limited grant (MIN-1215) reaches one project, and one of a CLI minddy
    // runs names its computer (MIN-1292): the tools read both here.
    extra: {
      userId: verified.userId, keyId: verified.keyId, projectId: verified.projectId, machineId: verified.machineId,
    },
  };
}
