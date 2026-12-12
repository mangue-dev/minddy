import { metadataCorsOptionsRequestHandler } from "mcp-handler";
import { buildAuthorizationServerMetadata } from "@/lib/server/oauth/metadata";
import { oauthIssuer } from "@/lib/server/oauth/issuer";
import { OAUTH_CORS_HEADERS } from "@/lib/server/oauth/cors";

/**
 * Authorization Server Metadata (RFC 8414). The issuer has no path, so the
 * flat form is canonical; the catch-all absorbs clients that wrongly append
 * `/api/mcp`.
 *
 * The issuer comes from the environment, not from the request: `getPublicOrigin`
 * reads it from `x-forwarded-host`, a value the caller chooses.
 */
export function GET() {
  return Response.json(buildAuthorizationServerMetadata(oauthIssuer()), {
    headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "public, max-age=3600" },
  });
}

export const OPTIONS = metadataCorsOptionsRequestHandler();
