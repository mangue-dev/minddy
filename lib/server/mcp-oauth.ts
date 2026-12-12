import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import {
  auth,
  extractWWWAuthenticateParams,
  LATEST_PROTOCOL_VERSION,
  RegistrationRejectedError,
  type OAuthClientProvider,
} from "@modelcontextprotocol/client";
import { mcpPresetForUrl } from "@/lib/mcp-catalog";
import { isLoopbackOrigin } from "@/lib/local-owner-admin";
import { getServiceClient } from "@/lib/supabase-service";
import { oauthAppOrigin } from "./app-origin";
import { assertPublicHttpUrl } from "./safe-fetch";
import { encryptMcpToken, decryptMcpToken } from "./mcp-credentials";
import { decodeMcpAttempt, decodeMcpConnection, mcpAttemptWrite,
  mcpOAuthWrite, mcpSecret } from "./mcp-content";
import { mcpFetch, MCP_TIMEOUT_MS } from "./mcp-http";
import type { McpConnectionRow } from "./mcp-client";

type OAuthData = {
  client?: Awaited<ReturnType<OAuthClientProvider["clientInformation"]>>;
  tokens?: Awaited<ReturnType<OAuthClientProvider["tokens"]>>;
  discovery?: Awaited<
    ReturnType<NonNullable<OAuthClientProvider["discoveryState"]>>
  >;
  verifier?: string;
  scope?: string;
};
/**
 * The authorization server refused to register minddy as a client. Some
 * providers (Figma) only accept MCP clients they have reviewed, so
 * retrying or checking credentials cannot help: the user needs the provider's
 * approval or an OAuth app of their own.
 */
export class McpClientNotApprovedError extends Error {
  constructor(readonly status: number) {
    super("The OAuth provider refused to register minddy as a client");
    this.name = "McpClientNotApprovedError";
  }
}

/**
 * The authorization server has no registration endpoint, so minddy cannot
 * register itself: the user must create an OAuth app with the provider and
 * save its client ID and secret on the connection. Google Workspace MCP
 * servers work this way (MIN-911).
 */
export class McpOAuthAppRequiredError extends Error {
  constructor() {
    super("The OAuth provider requires a client ID registered in advance");
    this.name = "McpOAuthAppRequiredError";
  }
}

/**
 * The authorization server refused the callback of an instance that runs on
 * this computer (`http://localhost:…`). Every provider of the catalog that
 * registers clients accepts a loopback callback (measured for MIN-861), but a
 * provider that only allows HTTPS callbacks cannot be reached from a local
 * instance: the user needs a token, or a minddy served over HTTPS.
 */
export class McpLocalCallbackRejectedError extends Error {
  constructor(readonly status: number) {
    super("The OAuth provider refused the local instance's callback");
    this.name = "McpLocalCallbackRejectedError";
  }
}

/** Whether OAuth providers send the browser back to this computer. */
export function mcpOAuthCallbackIsLocal(): boolean {
  return isLoopbackOrigin(oauthAppOrigin());
}

/** Whether a registration refusal names the redirect URI (RFC 7591 §3.2.2). */
function rejectsRedirectUri(body: string): boolean {
  let error: { error?: unknown; error_description?: unknown };
  try {
    error = JSON.parse(body) as typeof error;
  } catch {
    return /redirect/i.test(body);
  }
  if (error?.error === "invalid_redirect_uri") return true;
  return error?.error === "invalid_client_metadata" &&
    typeof error.error_description === "string" &&
    /redirect/i.test(error.error_description);
}

/** Google only issues a refresh token for offline access, and only on a
 * consent prompt once the user has already granted the app. */
const GOOGLE_AUTHORIZATION_HOST = "accounts.google.com";

/**
 * Marks the state of a flow the desktop app started (MIN-912). The provider
 * sends the browser to the callback, where no minddy session may exist: the
 * marker tells the callback to hand the result back to the app, which redeems
 * it with the session that started the flow. It only steers a redirect; the
 * exchange still requires that session.
 */
const DESKTOP_STATE_PREFIX = "d";
const STATE_PATTERN = /^d?[a-f0-9]{64}$/;
// A web state is 64 hex characters and starts with "d" one time in sixteen,
// so only the full 65-character form marks a desktop flow.
const DESKTOP_STATE_PATTERN = /^d[a-f0-9]{64}$/;

/** Whether this OAuth state belongs to a flow started in the desktop app. */
export function isDesktopMcpOAuthState(state: string): boolean {
  return DESKTOP_STATE_PATTERN.test(state);
}

export const mcpOAuthCallback = () =>
  `${oauthAppOrigin()}/api/account/mcp-connections/oauth/callback`;

const MCP_CLIENT_METADATA_PATH = "/api/account/mcp-connections/oauth/client";

/**
 * The URL of minddy's Client ID Metadata Document, which is also its OAuth
 * `client_id` wherever that document is used. Served by
 * `app/api/account/mcp-connections/oauth/client/route.ts`.
 */
export const mcpClientMetadataUrl = () =>
  `${oauthAppOrigin()}${MCP_CLIENT_METADATA_PATH}`;

/**
 * Authorization servers that get the metadata document instead of dynamic
 * registration. Vercel refuses dynamic registration from clients it has not
 * reviewed (MIN-828) but accepts any client identified by a metadata document
 * since 2026-11-02 (MIN-835). Other providers that advertise
 * `client_id_metadata_document_supported` (Notion, Linear, Sentry…) keep
 * dynamic registration, which already works for them and does not require
 * the provider to reach minddy's origin.
 */
const CLIENT_METADATA_DOCUMENT_ISSUERS = new Set(["https://vercel.com"]);

/** What minddy declares about itself, at registration and in its document. */
function mcpClientMetadata(tokenEndpointAuthMethod: "none" | "client_secret_post") {
  return {
    client_name: "Minddy Numo",
    redirect_uris: [mcpOAuthCallback()],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: tokenEndpointAuthMethod,
  };
}

/**
 * minddy's Client ID Metadata Document (draft-ietf-oauth-client-id-metadata-document):
 * a public client whose `client_id` is the document's own URL. Vercel shows
 * the name, the logo (a PNG under 100 KB) and the serving host on its consent
 * screen.
 */
export function mcpClientMetadataDocument() {
  const origin = oauthAppOrigin();
  return {
    client_id: mcpClientMetadataUrl(),
    ...mcpClientMetadata("none"),
    client_uri: origin,
    logo_uri: `${origin}/web-app-manifest-192x192.png`,
  };
}

function readData(encrypted: string | null, version = 0): OAuthData {
  return encrypted
    ? (JSON.parse(version ? encrypted : decryptMcpToken(encrypted)!) as OAuthData)
    : {};
}
export function initialMcpOAuth(
  clientId?: string,
  clientSecret?: string,
): string {
  return encryptMcpToken(initialMcpOAuthData(clientId, clientSecret))!;
}

export function initialMcpOAuthData(clientId?: string, clientSecret?: string): string {
  return JSON.stringify(
      clientId
        ? {
            client: {
              client_id: clientId,
              ...(clientSecret ? { client_secret: clientSecret } : {}),
              token_endpoint_auth_method: clientSecret
                ? "client_secret_post"
                : "none",
            },
          }
        : {},
    );
}

/** The SDK owns discovery, issuer validation, PKCE, token exchange and refresh. */
function providerFor(
  data: OAuthData,
  persist: () => Promise<void>,
  redirect: (url: URL) => Promise<void>,
  state?: string,
): OAuthClientProvider {
  return {
    redirectUrl: mcpOAuthCallback(),
    clientMetadata: mcpClientMetadata(
      data.client?.client_secret ? "client_secret_post" : "none",
    ),
    // Read by the SDK after discovery and only when no client is stored yet;
    // it then uses the URL as `client_id` when the server advertises
    // `client_id_metadata_document_supported`. A provider can only fetch the
    // document over HTTPS, so a local origin keeps dynamic registration.
    get clientMetadataUrl() {
      const issuer = data.discovery?.authorizationServerMetadata?.issuer;
      const url = mcpClientMetadataUrl();
      return issuer &&
        CLIENT_METADATA_DOCUMENT_ISSUERS.has(issuer.replace(/\/+$/, "")) &&
        url.startsWith("https://")
        ? url
        : undefined;
    },
    state: () => {
      if (!state) throw new Error("Reconnect MCP from account settings");
      return state;
    },
    clientInformation: () => data.client,
    saveClientInformation: async (client) => {
      data.client = client;
      await persist();
    },
    tokens: () => data.tokens,
    saveTokens: async (tokens) => {
      data.tokens = tokens;
      await persist();
    },
    saveCodeVerifier: async (verifier) => {
      data.verifier = verifier;
      await persist();
    },
    codeVerifier: () => {
      if (!data.verifier) throw new Error("Missing OAuth verifier");
      return data.verifier;
    },
    saveDiscoveryState: async (discovery) => {
      data.discovery = discovery;
      await persist();
    },
    discoveryState: () => data.discovery,
    redirectToAuthorization: redirect,
    invalidateCredentials: async (scope) => {
      if (scope === "all" || scope === "tokens") delete data.tokens;
      if (scope === "all" || scope === "client") delete data.client;
      if (scope === "all" || scope === "discovery") delete data.discovery;
      if (scope === "all" || scope === "verifier") delete data.verifier;
      await persist();
    },
  };
}

/** A database lease prevents concurrent refreshes from consuming a rotating token twice. */
export async function openMcpOAuth(connection: McpConnectionRow) {
  const service = getServiceClient();
  const lease = randomUUID();
  const now = new Date();
  let claim = service
    .from("user_mcp_connections")
    .update({
      oauth_lock_token: lease,
      oauth_lock_until: new Date(
        now.getTime() + MCP_TIMEOUT_MS + 10_000,
      ).toISOString(),
    })
    .eq("id", connection.id)
    .eq("user_id", connection.user_id)
    .eq("auth_mode", "oauth")
    .or(`oauth_lock_until.is.null,oauth_lock_until.lt.${now.toISOString()}`);
  claim = connection.content_revision === undefined
    ? claim.eq("url", connection.url)
    : claim.eq("content_revision", connection.content_revision);
  const { data: claimed, error } = await claim.select("*").maybeSingle();
  if (error || !claimed)
    throw new Error("MCP authorization is busy or changed");
  const release = async () => {
    await service
      .from("user_mcp_connections")
      .update({ oauth_lock_token: null, oauth_lock_until: null })
      .eq("id", connection.id)
      .eq("user_id", connection.user_id)
      .eq("oauth_lock_token", lease);
  };
  try {
    let current = await decodeMcpConnection(claimed as McpConnectionRow);
    const data = readData(current.oauth_encrypted, current.encryption_version);
    const persist = async () => {
      let save = service
        .from("user_mcp_connections")
        .update({ ...await mcpOAuthWrite(current, JSON.stringify(data)),
          oauth_connected: !!data.tokens })
        .eq("id", connection.id)
        .eq("user_id", connection.user_id)
        .eq("oauth_lock_token", lease);
      if (current.content_revision !== undefined)
        save = save.eq("content_revision", current.content_revision);
      const { data: saved, error: saveError } = await save.select("*").maybeSingle();
      if (saveError || !saved) throw new Error("MCP connection changed");
      current = await decodeMcpConnection(saved as McpConnectionRow);
    };
    const provider = providerFor(data, persist, async () => {
      throw new Error("Reconnect MCP from account settings");
    });
    return {
      provider,
      release,
      secrets: () =>
        [
          data.tokens?.access_token,
          data.tokens?.refresh_token,
          data.client?.client_secret,
        ].filter((value): value is string => !!value),
    };
  } catch (err) {
    await release();
    throw err;
  }
}

export async function startMcpOAuth(
  connection: McpConnectionRow,
  { desktop = false }: { desktop?: boolean } = {},
): Promise<string> {
  if (connection.auth_mode !== "oauth") throw new Error("OAuth is not enabled");
  const state =
    (desktop ? DESKTOP_STATE_PREFIX : "") + randomBytes(32).toString("hex");
  const data = readData(connection.oauth_encrypted, connection.encryption_version);
  delete data.tokens;
  delete data.verifier;
  delete data.discovery;
  // A dynamically registered client is bound to the redirect_uris it was
  // registered with. When the app origin moved since (preview ↔ production,
  // domain change), the provider rejects the next authorization with
  // "redirect_uri is not registered for this client" — drop the client so
  // discovery registers a fresh one bound to the current callback. A
  // hand-configured client (pasted app credentials) carries no redirect_uris
  // and is kept.
  const registeredRedirects = (
    data.client as { redirect_uris?: unknown } | undefined
  )?.redirect_uris;
  if (
    Array.isArray(registeredRedirects) &&
    !registeredRedirects.includes(mcpOAuthCallback())
  )
    delete data.client;
  // A client identified by minddy's metadata document is bound to the origin
  // that served it: the provider fetches that URL and checks its redirect URIs.
  const clientId = data.client?.client_id;
  if (
    clientId?.endsWith(MCP_CLIENT_METADATA_PATH) &&
    clientId !== mcpClientMetadataUrl()
  )
    delete data.client;
  const fetchFn = mcpFetch(AbortSignal.timeout(MCP_TIMEOUT_MS));
  const headers = new Headers(
    connection.headers_encrypted
      ? JSON.parse(mcpSecret(connection, "headers_encrypted")!)
      : undefined,
  );
  headers.set("Accept", "application/json, text/event-stream");
  let response = await fetchFn(connection.url, { headers });
  // Streamable HTTP servers may expose their challenge only on POST.
  if (response.status === 405 && connection.transport === "http") {
    await response.body?.cancel();
    headers.set("Content-Type", "application/json");
    response = await fetchFn(connection.url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 0,
        method: "initialize",
        params: {
          protocolVersion: LATEST_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: "minddy-numo", version: "1.0.0" },
        },
      }),
    });
  }
  let challenge: ReturnType<typeof extractWWWAuthenticateParams> = {};
  try {
    if (response.status === 401 || response.status === 403)
      challenge = extractWWWAuthenticateParams(response);
  } finally {
    // Only the headers are needed; in particular, do not consume an SSE stream.
    await response.body?.cancel();
    const sessionId = response.headers.get("mcp-session-id");
    if (response.ok && connection.transport === "http" && sessionId) {
      // An unprotected initialization may still allocate a remote session.
      const cleanupHeaders = new Headers(headers);
      cleanupHeaders.set("mcp-session-id", sessionId);
      cleanupHeaders.delete("Content-Type");
      try {
        const cleanup = await fetchFn(connection.url, {
          method: "DELETE",
          headers: cleanupHeaders,
          signal: AbortSignal.timeout(1000),
        });
        await cleanup.body?.cancel();
      } catch {
        // Remote cleanup must not prevent authorization from continuing.
      }
    }
  }
  // Without a server challenge, a provider that documents narrower scopes
  // than it advertises gets those rather than every `scopes_supported`.
  data.scope =
    challenge.scope ?? mcpPresetForUrl(connection.url)?.scopes?.join(" ");
  let authorizationUrl: string | undefined;
  const provider = providerFor(
    data,
    async () => {},
    async (url) => {
      if (url.protocol !== "https:" || url.username || url.password)
        throw new Error("Invalid OAuth authorization endpoint");
      await assertPublicHttpUrl(url);
      if (url.hostname === GOOGLE_AUTHORIZATION_HOST) {
        url.searchParams.set("access_type", "offline");
        url.searchParams.set("prompt", "consent");
      }
      authorizationUrl = url.toString();
    },
    state,
  );
  try {
    await auth(provider, {
      serverUrl: connection.url,
      resourceMetadataUrl: challenge.resourceMetadataUrl,
      scope: data.scope,
      fetchFn,
      forceReauthorization: true,
    });
  } catch (err) {
    if (err instanceof RegistrationRejectedError) {
      // On a local instance a refused redirect URI is about `localhost`, not
      // about minddy: the same provider may accept minddy served over HTTPS.
      if (mcpOAuthCallbackIsLocal() && rejectsRedirectUri(err.body))
        throw new McpLocalCallbackRejectedError(err.status);
      throw new McpClientNotApprovedError(err.status);
    }
    // Discovery is saved before registration is attempted, so its metadata
    // tells a missing registration endpoint apart from any other failure.
    // The provider's callbacks set it; control flow still sees the delete above.
    const saved: OAuthData = data;
    const metadata = saved.discovery?.authorizationServerMetadata;
    if (!data.client && metadata && !metadata.registration_endpoint)
      throw new McpOAuthAppRequiredError();
    throw err;
  }
  if (!authorizationUrl || !data.verifier || !data.discovery)
    throw new Error("OAuth discovery failed");
  const service = getServiceClient();
  const { error: cleanupError } = await service
    .from("user_mcp_oauth_attempts")
    .delete()
    .eq("user_id", connection.user_id);
  if (cleanupError) throw new Error("Could not replace OAuth transaction");
  const attemptValues = await mcpAttemptWrite({
    state,
    user_id: connection.user_id,
    connection_id: connection.id,
    endpoint: connection.url,
    payload_encrypted: JSON.stringify(data),
  });
  const { error } = await service.from("user_mcp_oauth_attempts")
    .insert(attemptValues as Parameters<ReturnType<typeof service.from>["insert"]>[0]);
  if (error) throw new Error("Could not save OAuth transaction");
  return authorizationUrl;
}

export async function completeMcpOAuth(
  userId: string,
  state: string,
  code: string,
  iss?: string,
): Promise<void> {
  if (!STATE_PATTERN.test(state) || !code || code.length > 4096)
    throw new Error("Invalid OAuth callback");
  const service = getServiceClient();
  // Atomic consumption binds the transaction to this user and makes replay impossible.
  const { data: attempt, error } = await service
    .from("user_mcp_oauth_attempts")
    .delete()
    .eq("state", state)
    .eq("user_id", userId)
    .gt("expires_at", new Date().toISOString())
    .select("*")
    .maybeSingle();
  if (error || !attempt)
    throw new Error("OAuth transaction expired or already used");
  const decodedAttempt = await decodeMcpAttempt(attempt);
  const { data: current } = await service
    .from("user_mcp_connections")
    .select("*")
    .eq("id", decodedAttempt.connection_id)
    .eq("user_id", userId)
    .eq("auth_mode", "oauth")
    .maybeSingle();
  if (!current) throw new Error("MCP connection changed");
  const decodedCurrent = await decodeMcpConnection(current as McpConnectionRow);
  if (decodedCurrent.url !== decodedAttempt.endpoint)
    throw new Error("MCP connection changed");
  const oauth = await openMcpOAuth(decodedCurrent);
  try {
    const data = JSON.parse(decodedAttempt.payload_encrypted) as OAuthData;
    const provider = providerFor(
      data,
      async () => {},
      async () => {
        throw new Error("Unexpected OAuth redirect");
      },
    );
    const result = await auth(provider, {
      serverUrl: decodedAttempt.endpoint,
      authorizationCode: code,
      iss,
      scope: data.scope,
      fetchFn: mcpFetch(AbortSignal.timeout(MCP_TIMEOUT_MS)),
    });
    if (result !== "AUTHORIZED" || !data.tokens)
      throw new Error("OAuth authorization failed");
    // Persist through the leased provider; a deleted or edited connection cannot be resurrected.
    if (data.client) await oauth.provider.saveClientInformation?.(data.client);
    if (data.discovery)
      await oauth.provider.saveDiscoveryState?.(data.discovery);
    await oauth.provider.saveTokens(data.tokens);
  } finally {
    await oauth.release();
  }
}
