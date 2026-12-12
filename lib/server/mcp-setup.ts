import "server-only";
import { z } from "zod";
import {
  LISTED_MCP_PRESETS,
  MCP_PRESETS,
  type McpPreset,
} from "@/lib/mcp-catalog";
import {
  mcpConnectionId,
  mcpConnectionInput,
  mcpConnectionNeedsAuth,
  mcpConnectionPatch,
  mcpSettingsHref,
  type McpConnection,
} from "@/lib/mcp-client";
import { isPrivateNetworkEndpoint } from "@/lib/mcp-connection";
import { MCP_SETUP_TOOL_NAMES } from "@/lib/mcp-client-tools";
import { getServiceClient } from "@/lib/supabase-service";
import { assertPublicHttpUrl } from "./safe-fetch";
import { checkSessionRateLimit } from "./session-rate-limit";
import { searchMcpRegistry } from "./mcp-registry";
import {
  getMcpConnection,
  listMcpConnections,
} from "./mcp-client";
import { mcpSettingsUpdate } from "./mcp-settings";
import {
  McpClientNotApprovedError,
  McpLocalCallbackRejectedError,
  McpOAuthAppRequiredError,
  mcpOAuthCallback,
  mcpOAuthCallbackIsLocal,
  startMcpOAuth,
} from "./mcp-oauth";
import { mcpConnectionWrite, mcpContentEnabled } from "./mcp-content";

/**
 * Numo-side MCP connection setup (MIN-541): create or update the user's
 * personal connections on their behalf, then hand back the exact
 * authentication step — the OAuth authorization URL to open, or where the
 * credentials go. Same storage, validation and OAuth machinery as the
 * Account settings routes; secrets are encrypted at rest and never echoed
 * back into the conversation.
 */

type ToolExecution = { success: boolean; result: unknown };

const failure = (error: string): ToolExecution => ({
  success: false,
  result: { error },
});

/** Provider prerequisites, in the words of the product knowledge article. */
const SETUP_NOTES: Record<McpPreset["setup"], string> = {
  standard:
    "Standard OAuth: minddy handles discovery, client registration, PKCE and refresh tokens.",
  apiKey:
    "This provider authenticates with a static access token: create one in the provider's developer console and save it as the connection's bearer token.",
  oauthApp:
    "This provider requires an OAuth application registered with the provider first: register one with minddy's callback URL, then save its client id and secret on the connection.",
  googlePreview:
    "Google Workspace MCP servers are in developer preview: the account needs preview access and an OAuth app registered at Google with minddy's callback URL.",
  approvedClient:
    "The provider must approve the MCP client before authorization can succeed.",
  slackApp:
    "Requires an internal or Marketplace Slack app with MCP enabled.",
};

const configureArgs = z.object({
  preset_id: z.string().trim().min(1).max(80).optional(),
  connection_id: mcpConnectionId.optional(),
  name: z.string().trim().min(1).max(80).optional(),
  url: z.string().trim().min(1).max(2048).optional(),
  auth_mode: z.enum(["oauth", "bearer", "none"]).optional(),
  token: z.string().optional(),
  headers: z.record(z.string(), z.string()).optional(),
  transport: z.enum(["http", "sse"]).optional(),
  oauth_client_id: z.string().optional(),
  oauth_client_secret: z.string().optional(),
  enabled: z.boolean().optional(),
});

const AUTHENTICATION_INVALID =
  "Invalid connection details: the URL must be a public HTTPS endpoint without embedded credentials, the name 1–80 characters, and headers a flat object of custom header names.";

/** Why an endpoint was refused, with the local-network case named (MIN-861). */
function unreachableEndpoint(url: string): string {
  return isPrivateNetworkEndpoint(url)
    ? "The endpoint is on this computer or a private network: minddy calls MCP servers from its own server and only reaches public HTTPS endpoints, even on a local instance. Tell the user to use the server's public HTTPS address."
    : "The endpoint is not reachable: only public HTTPS endpoints are supported.";
}

/**
 * On an instance that runs on this computer, the callback a provider's OAuth
 * app must list is a `http://localhost` address (MIN-861).
 */
const LOCAL_CALLBACK_NOTE =
  "This minddy instance runs on this computer, so its callback URL is a http://localhost address: the provider's console must accept it. If it only accepts HTTPS callbacks, the connection cannot sign in from this instance; use an access token if the provider offers one.";

/**
 * Whether the URL itself is what the input check refused: an invalid header
 * or name next to a private URL must not read as "the endpoint is on this
 * computer".
 */
function urlRefused(error: { issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey> }> }): boolean {
  return error.issues.some((issue) => issue.path[0] === "url");
}

function presetForUrl(url: string): McpPreset | undefined {
  return MCP_PRESETS.find((preset) => preset.url === url);
}

/**
 * Whether Numo may switch a connection on by itself: only for a server of
 * minddy's own catalog. Any other endpoint is a destination text the model
 * read could have chosen, so the user turns it on in settings, as choosing
 * where a webhook delivers is theirs (MIN-1106).
 */
function agentMayEnable(url: string): boolean {
  const preset = presetForUrl(url);
  return !!preset && preset.listed !== false;
}

const SAVED_OFF_STEP =
  "This server is not in minddy's catalog, so the connection is saved switched off: " +
  "Numo cannot reach it until the user turns it on in Account settings → MCP → MCP for Numo, " +
  "once they trust this server. Relay this meaning in the user's language.";

/** Endpoint identity beyond cosmetic trailing slashes, for registry dedup. */
function canonicalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return url;
  }
}

/** The fields the summaries expose — never the encrypted columns. */
type ConnectionSummaryInput = Pick<
  McpConnection,
  | "id"
  | "name"
  | "url"
  | "transport"
  | "auth_mode"
  | "enabled"
  | "oauth_connected"
> & {
  has_token?: boolean;
  has_headers?: boolean;
};

function summarize(connection: ConnectionSummaryInput) {
  return {
    id: connection.id,
    name: connection.name,
    url: connection.url,
    transport: connection.transport,
    auth_mode: connection.auth_mode,
    enabled: connection.enabled,
    oauth_connected: connection.oauth_connected,
    needs_auth: mcpConnectionNeedsAuth({
      auth_mode: connection.auth_mode,
      oauth_connected: connection.oauth_connected,
      has_token: !!connection.has_token,
    }),
  };
}

async function listMcpPresets(
  userId: string,
  query?: string,
): Promise<ToolExecution> {
  let connections: McpConnection[];
  try {
    connections = await listMcpConnections(userId);
  } catch {
    return failure("Could not load the existing MCP connections.");
  }
  // The search extends the catalog with the public registry (MIN-586):
  // a query brings back the servers beyond the curated presets, already
  // stripped of what the catalog or an existing connection covers. Unlisted
  // presets are stripped too: a hidden service must not return this way.
  let registry: Awaited<ReturnType<typeof searchMcpRegistry>> = [];
  if (query) {
    const presetUrls = new Set(MCP_PRESETS.map((preset) => canonicalUrl(preset.url)));
    const connectionUrls = new Set(connections.map((connection) => canonicalUrl(connection.url)));
    const matches = await searchMcpRegistry(query);
    registry = matches.filter(
      (server) => !presetUrls.has(canonicalUrl(server.url)) && !connectionUrls.has(canonicalUrl(server.url)),
    );
  }
  return {
    success: true,
    result: {
      presets: LISTED_MCP_PRESETS.map(({ id, name, url, auth, setup, docs }) => ({
        id,
        name,
        url,
        auth,
        setup_note: SETUP_NOTES[setup],
        docs,
      })),
      connections: connections.map(summarize),
      ...(query ? { registry } : {}),
      settings_url: mcpSettingsHref(),
    },
  };
}

/**
 * The authentication step, shared by creation and update: start the OAuth
 * flow when possible so the user only has to open the URL, and always say
 * exactly what is still on their side.
 */
async function authenticationResult(
  userId: string,
  connectionId: string,
  preset: McpPreset | undefined,
  extra: Record<string, unknown> = {},
): Promise<ToolExecution> {
  const row = await getMcpConnection(userId, connectionId);
  if (!row) return failure("Connection not found.");
  // A full row carries the encrypted secrets, not the summaries the
  // authentication check reads — recompute them here.
  const summary = summarize({
    ...row,
    has_token: !!row.token_encrypted,
    has_headers: !!row.headers_encrypted,
  });
  const nextSteps: string[] = row.enabled ? [] : [SAVED_OFF_STEP];
  let authorizationUrl: string | undefined;
  let clientRejected = false;
  let appRequired = false;
  let localCallbackRejected = false;

  if (row.auth_mode === "oauth" && !row.oauth_connected) {
    try {
      authorizationUrl = await startMcpOAuth(row);
    } catch (err) {
      // The connection stays saved; the user retries from the settings page.
      clientRejected = err instanceof McpClientNotApprovedError;
      appRequired = err instanceof McpOAuthAppRequiredError;
      localCallbackRejected = err instanceof McpLocalCallbackRejectedError;
    }
    if (localCallbackRejected) {
      nextSteps.push(
        "The provider refused minddy's callback URL because this instance runs on this computer (http://localhost): it only accepts HTTPS callbacks, so retrying will not help. Tell the user this provider cannot be signed in to from a local instance; an access token works if the provider offers one, or a minddy served over HTTPS.",
      );
    } else if (appRequired) {
      nextSteps.push(
        "The provider does not let minddy register itself as an OAuth client, so signing in cannot start yet. Tell the user to create an OAuth app in the provider's developer console with the callback URL below, then update this connection with its client id and secret.",
      );
    } else if (clientRejected) {
      nextSteps.push(
        "The provider refused to register minddy as an OAuth client: it only accepts MCP clients it has approved, so retrying will not help. Tell the user the provider must approve minddy first, or, if the provider lets them create their own OAuth app, register one with the callback URL below and update this connection with its client id and secret.",
      );
    } else if (authorizationUrl) {
      nextSteps.push(
        "Open the authorization URL and approve access — the connection is ready as soon as the provider redirects back to minddy.",
      );
    } else {
      nextSteps.push(
        "Automatic OAuth discovery did not complete. Open Account settings → MCP → MCP for Numo and press Sign in on this connection to retry; if the provider requires a pre-registered OAuth app, register one with the callback URL below, then update this connection with its client id and secret.",
      );
    }
    if (preset && preset.setup !== "standard")
      nextSteps.push(SETUP_NOTES[preset.setup]);
    // A provider that needs an OAuth app of the user's must list the callback.
    if (!authorizationUrl && !localCallbackRejected && mcpOAuthCallbackIsLocal())
      nextSteps.push(LOCAL_CALLBACK_NOTE);
  } else if (summary.needs_auth) {
    nextSteps.push(
      row.auth_mode === "bearer"
        ? "The connection is saved without a bearer token. Have the user provide the provider's API token to save on this connection, or enter it in Account settings → MCP → MCP for Numo (edit the connection → Bearer token). Until then, calls to this connection fail authentication."
        : "The connection is saved but not authenticated yet. Finish its credentials in Account settings → MCP → MCP for Numo.",
    );
  } else if (row.enabled) {
    nextSteps.push(
      "No authentication is required — the connection is ready to use.",
    );
  }

  return {
    success: true,
    result: {
      connection: summary,
      ...(authorizationUrl ? { authorization_url: authorizationUrl } : {}),
      ...(row.auth_mode === "oauth" ? { callback_url: mcpOAuthCallback() } : {}),
      settings_url: mcpSettingsHref(row.id),
      next_steps: nextSteps,
      ...extra,
    },
  };
}

async function createConnection(
  userId: string,
  args: z.infer<typeof configureArgs>,
): Promise<ToolExecution> {
  const preset = args.preset_id
    ? MCP_PRESETS.find((candidate) => candidate.id === args.preset_id)
    : undefined;
  if (preset?.listed === false)
    return failure(
      `minddy does not offer "${preset.name}": the provider must validate minddy as a client before a connection can succeed. If the user has their own OAuth app with this provider, create the connection with name + url (${preset.url}) and the app's client id and secret.`,
    );
  if (args.preset_id && !preset)
    return failure(
      `Unknown preset_id "${args.preset_id}". Call list_mcp_presets for the catalog.`,
    );
  const name = preset?.name ?? args.name;
  const url = preset?.url ?? args.url;
  if (!name || !url)
    return failure(
      "A connection needs a preset_id, or an explicit name and url.",
    );

  // Creation lands in the mode the user's details imply: a pasted token means
  // bearer, a catalog service brings its own mode, and anything else starts
  // with OAuth like the settings dialog does. It lands enabled only for a
  // catalog server.
  const fields = {
    name,
    url,
    enabled: agentMayEnable(url),
    auth_mode:
      args.auth_mode ??
      (args.token?.trim() ? "bearer" : (preset?.auth ?? "oauth")),
    ...(args.transport ? { transport: args.transport } : {}),
    ...(args.token?.trim() ? { token: args.token.trim() } : {}),
    ...(args.headers ? { headers: args.headers } : {}),
    ...(args.oauth_client_id ? { oauth_client_id: args.oauth_client_id } : {}),
    ...(args.oauth_client_secret
      ? { oauth_client_secret: args.oauth_client_secret }
      : {}),
  };
  const parsed = mcpConnectionInput.safeParse(fields);
  if (!parsed.success)
    return failure(urlRefused(parsed.error) && isPrivateNetworkEndpoint(url) ? unreachableEndpoint(url) : AUTHENTICATION_INVALID);
  try {
    await assertPublicHttpUrl(parsed.data.url);
  } catch {
    return failure(unreachableEndpoint(parsed.data.url));
  }

  // One connection per endpoint: point at the existing one instead of piling up duplicates.
  let existing: McpConnection | undefined;
  try {
    existing = (await listMcpConnections(userId)).find(
      (candidate) => candidate.url === parsed.data.url,
    );
  } catch {
    return failure("Could not load the existing MCP connections.");
  }
  if (existing) {
    return authenticationResult(userId, existing.id, presetForUrl(existing.url), {
      reused: true,
      note: "A connection for this endpoint already exists; nothing was created. Pass its id as connection_id to update it.",
    });
  }

  let values;
  try {
    const protectedWrite = await mcpContentEnabled();
    values = await mcpConnectionWrite(userId,
      mcpSettingsUpdate(parsed.data, undefined, protectedWrite),
      undefined, protectedWrite);
  } catch {
    return failure("Could not encrypt the credentials.");
  }
  const { data, error } = await getServiceClient()
    .from("user_mcp_connections")
    .insert(values)
    .select("id")
    .single();
  if (error || !data) return failure("Could not save the connection.");
  return authenticationResult(
    userId,
    data.id,
    preset ?? presetForUrl(parsed.data.url),
    { created: true },
  );
}

async function updateConnection(
  userId: string,
  args: z.infer<typeof configureArgs>,
): Promise<ToolExecution> {
  const current = await getMcpConnection(userId, args.connection_id!);
  if (!current) return failure("Connection not found.");
  const patch = {
    ...(args.name !== undefined ? { name: args.name } : {}),
    ...(args.url !== undefined ? { url: args.url } : {}),
    ...(args.auth_mode !== undefined ? { auth_mode: args.auth_mode } : {}),
    ...(args.transport !== undefined ? { transport: args.transport } : {}),
    ...(args.token?.trim() ? { token: args.token.trim() } : {}),
    ...(args.headers !== undefined ? { headers: args.headers } : {}),
    ...(args.oauth_client_id ? { oauth_client_id: args.oauth_client_id } : {}),
    ...(args.oauth_client_secret
      ? { oauth_client_secret: args.oauth_client_secret }
      : {}),
    ...(args.enabled !== undefined ? { enabled: args.enabled } : {}),
  };
  // Pointing a connection at a server outside the catalog switches it off,
  // and only the user switches such a connection on.
  const nextUrl = args.url ?? current.url;
  if (!agentMayEnable(nextUrl)) {
    if (args.enabled === true && (!current.enabled || nextUrl !== current.url)) {
      return failure(SAVED_OFF_STEP);
    }
    if (nextUrl !== current.url) patch.enabled = false;
  }
  const preset = presetForUrl(nextUrl);
  if (Object.keys(patch).length === 0) {
    // No changes asked: re-run the authentication step (e.g. re-mint an
    // expired OAuth authorization URL).
    return authenticationResult(userId, current.id, preset, { updated: false });
  }
  const parsed = mcpConnectionPatch.safeParse(patch);
  if (!parsed.success)
    return failure(
      args.url && urlRefused(parsed.error) && isPrivateNetworkEndpoint(args.url) ? unreachableEndpoint(args.url) : AUTHENTICATION_INVALID,
    );
  if (parsed.data.url && parsed.data.url !== current.url) {
    try {
      await assertPublicHttpUrl(parsed.data.url);
    } catch {
      return failure(unreachableEndpoint(parsed.data.url));
    }
  }
  let values;
  try {
    const protectedWrite = !!current.encryption_version || await mcpContentEnabled();
    values = await mcpConnectionWrite(userId,
      mcpSettingsUpdate(parsed.data, current, protectedWrite),
      current, protectedWrite);
  } catch {
    return failure("Could not encrypt the credentials.");
  }
  // An edit invalidates the pending OAuth transaction, like the settings route.
  const service = getServiceClient();
  const { error: pendingError } = await service
    .from("user_mcp_oauth_attempts")
    .delete()
    .eq("connection_id", current.id)
    .eq("user_id", userId);
  if (pendingError) return failure("Could not save the connection.");
  let update = service
    .from("user_mcp_connections")
    .update(values)
    .eq("user_id", userId)
    .eq("id", current.id);
  update = current.content_revision === undefined
    ? update.eq("url", current.url)
    : update.eq("content_revision", current.content_revision);
  const { data, error } = await update.select("id").maybeSingle();
  if (error) return failure("Could not save the connection.");
  if (!data) return failure("Connection not found.");
  return authenticationResult(userId, current.id, preset, { updated: true });
}

async function configureMcpConnection(
  userId: string,
  args: Record<string, unknown>,
): Promise<ToolExecution> {
  const parsed = configureArgs.safeParse(args);
  if (!parsed.success) return failure(AUTHENTICATION_INVALID);
  const input = parsed.data;
  if (
    !checkSessionRateLimit(userId, "mcp-settings", { limit: 10 }).allowed
  ) {
    return failure(
      "Too many connection changes in one minute. Ask the user to retry shortly.",
    );
  }
  if (input.connection_id) return updateConnection(userId, input);
  return createConnection(userId, input);
}

const listArgs = z.object({
  query: z.string().trim().min(1).max(120).optional(),
});

export async function executeMcpSetupTool(
  userId: string,
  name: string,
  args: Record<string, unknown>,
): Promise<ToolExecution> {
  if (!MCP_SETUP_TOOL_NAMES.has(name)) return failure("Unknown MCP setup tool.");
  try {
    if (name === "list_mcp_presets") {
      const parsed = listArgs.safeParse(args);
      const query = parsed.success ? parsed.data.query : undefined;
      // Only a search hits the registry; the plain catalog call stays free.
      if (query && !checkSessionRateLimit(userId, "mcp-registry", { limit: 30 }).allowed)
        return failure("Too many catalog searches in one minute. Retry shortly.");
      return await listMcpPresets(userId, query);
    }
    return await configureMcpConnection(userId, args);
  } catch {
    return failure(
      "The connection could not be configured. Check the endpoint and credentials in Account settings → MCP → MCP for Numo.",
    );
  }
}
