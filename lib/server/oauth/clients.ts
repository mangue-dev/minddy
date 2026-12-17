import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { generateClientId } from "@/lib/server/oauth/crypto";
import { decodeOAuthClientContent, encodeOAuthClientContent,
  shouldProtectOAuthClients, type StoredOAuthClient } from "./client-content";

/**
 * Dynamically registered OAuth clients (RFC 7591). Public clients
 * only (token_endpoint_auth_method "none") — no secrets exist,
 * security relies on PKCE + strict validation of redirect_uris.
 */

export interface OAuthClient {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
  created_at: string;
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Schemes that execute script or read disk where the callback is
 followed by — `Location:` of the browser, `href` of the success interstitial. A
 client which registers one does not request a callback, it requests a stored XSS
: categorical refusal, before even looking at the rest. */
const DANGEROUS_SCHEMES = new Set([
  "javascript:",
  "data:",
  "vbscript:",
  "file:",
  "blob:",
  "about:",
  "filesystem:",
]);

/** Private native application schema (RFC 8252 §7.1): `cursor:`, `vscode:`… */
const PRIVATE_SCHEME = /^[a-z][a-z0-9+.-]*:$/;

/** https required, except loopback http (CLI clients, RFC 8252 §7.3) and
 native app private schema (RFC 8252 §7.1). Forbidden fragment
 (RFC 6749 §3.1.2).

 The private schema is NOT a gift: it is the only callback that a desktop app
 can receive, and without it Cursor cannot authenticate from
 at all — it registers `cursor://anysphere.cursor-mcp/oauth/callback`, was refused registration, and connection failed on
 “Redirect URI must be https”. What's protecting here is PKCE plus strict validation of the registered URI, not the scheme. */
export function isAllowedRedirectUri(uri: unknown): boolean {
  if (typeof uri !== "string" || uri.length > 2000) return false;
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    return false;
  }
  if (parsed.hash) return false;
  if (DANGEROUS_SCHEMES.has(parsed.protocol)) return false;
  if (parsed.protocol === "https:") return true;
  if (parsed.protocol === "http:") return LOOPBACK_HOSTS.has(parsed.hostname);
  return PRIVATE_SCHEME.test(parsed.protocol);
}

export async function registerClient({
  clientId = generateClientId(),
  clientName,
  redirectUris,
  logoUri,
  clientUri,
}: {
  /** Set only for the clients minddy registers itself (`code-agent.ts`). */
  clientId?: string;
  clientName: string;
  redirectUris: string[];
  logoUri?: string | null;
  clientUri?: string | null;
}): Promise<OAuthClient | null> {
  const service = getServiceClient();
  const content = { client_name: clientName, redirect_uris: redirectUris,
    logo_uri: logoUri ?? null, client_uri: clientUri ?? null };
  const protectedWrite = await shouldProtectOAuthClients();
  const stored = protectedWrite
    ? { client_id: clientId, client_name: null, redirect_uris: null,
        logo_uri: null, client_uri: null,
        ...await encodeOAuthClientContent(clientId, content) }
    : { client_id: clientId, ...content };
  const { data, error } = await service
    .from("oauth_clients")
    .insert(stored as never)
    .select("client_id, created_at")
    .single();
  if (error) {
    console.error("[oauth/clients] register failed:", error.message);
    return null;
  }
  return { client_id: clientId, client_name: clientName,
    redirect_uris: redirectUris, created_at: data.created_at as string };
}

export async function getClient(clientId: unknown): Promise<OAuthClient | null> {
  if (typeof clientId !== "string" || !clientId) return null;
  const { data } = await getServiceClient()
    .from("oauth_clients")
    .select("*")
    .eq("client_id", clientId)
    .maybeSingle();
  if (!data) return null;
  const content = await decodeOAuthClientContent(data as StoredOAuthClient);
  return { client_id: data.client_id as string, client_name: content.client_name,
    redirect_uris: content.redirect_uris, created_at: data.created_at as string };
}

/**
 * DCR hygiene: deletes clients registered more than 7 days ago that never got
 * a grant (registration spam). The database picks them in one anti-join, so
 * a client in use is never condemned on a partial read, and each run reaches
 * the next orphans instead of rereading the same rows (MIN-1106). Callers run
 * it through `afterOrNow`.
 */
export async function cleanupOrphanClients(): Promise<void> {
  const { error } = await getServiceClient().rpc("delete_orphan_oauth_clients", { p_limit: 500 });
  if (error) console.error("[oauth/clients] cleanup:", error.message);
}
