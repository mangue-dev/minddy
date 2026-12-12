import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { auth } from "@modelcontextprotocol/client";
import { mcpFetch } from "./mcp-http";
import {
  McpClientNotApprovedError,
  McpLocalCallbackRejectedError,
  McpOAuthAppRequiredError,
  startMcpOAuth,
  completeMcpOAuth,
  initialMcpOAuth,
  isDesktopMcpOAuthState,
  mcpClientMetadataDocument,
  openMcpOAuth,
} from "./mcp-oauth";
import { decryptMcpToken, encryptMcpToken } from "./mcp-credentials";
import { mcpSettingsUpdate } from "./mcp-settings";
import type { McpConnectionRow } from "./mcp-client";
import { getMcpConnection } from "./mcp-client";
import { decodeMcpAttempt, decodeMcpConnection,
  protectMcpConnection } from "./mcp-content";
import { EncryptedStore } from "./encryption/store";
import { randomBytes } from "node:crypto";

const GMAIL = "https://gmailmcp.googleapis.com/mcp/v1";
const state = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  requests: [] as Array<{
    url: string;
    body: string;
    method: string;
    headers: Headers;
  }>,
  failSave: false,
  challenge: null as string | null,
  challengeOnly: false,
  postOnly: false,
  streaming: false,
  canceled: 0,
  session: false,
  rejectRegistration: false,
  google: false,
  vercel: false,
  cimd: false,
  origin: "https://minddy.test",
  store: null as EncryptedStore | null,
}));
vi.mock("./encryption/registry", () => ({ getEncryptedStore: () => state.store }));
vi.mock("./app-origin", () => ({
  canonicalAppOrigin: () => state.origin,
  oauthAppOrigin: () => state.origin,
}));
vi.mock("./safe-fetch", () => ({
  assertPublicHttpUrl: async (url: URL) => ({ url, address: "1.1.1.1" }),
  safeFetchResponse: async (url: string, init: RequestInit) => {
    state.requests.push({
      url,
      body: String(init.body ?? ""),
      method: init.method ?? "GET",
      headers: new Headers(init.headers),
    });
    if (url === "https://mcp.example.com/mcp") {
      if (init.method === "DELETE")
        return new Response(null, { status: 204 });
      if (state.postOnly && init.method === "GET")
        return new Response(null, { status: 405 });
      if (state.session)
        return Response.json({}, { headers: { "mcp-session-id": "probe-session" } });
      if (state.challenge || state.streaming)
        return new Response(
          new ReadableStream({
            cancel() { state.canceled += 1; },
          }),
          {
            status: state.challenge ? 401 : 200,
            headers: state.challenge
              ? { "WWW-Authenticate": state.challenge }
              : { "Content-Type": "text/event-stream" },
          },
        );
    }
    // Google Workspace: advertises every scope, has no registration endpoint.
    if (state.google && url.includes("oauth-protected-resource"))
      return Response.json({
        resource: GMAIL,
        authorization_servers: ["https://accounts.google.com/"],
        scopes_supported: [
          "https://mail.google.com/",
          "https://www.googleapis.com/auth/gmail.readonly",
          "https://www.googleapis.com/auth/gmail.compose",
          "https://www.googleapis.com/auth/gmail.send",
        ],
      });
    if (state.google && url.includes("oauth-authorization-server"))
      return Response.json({
        issuer: "https://accounts.google.com",
        authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
        token_endpoint: "https://oauth2.googleapis.com/token",
        response_types_supported: ["code"],
        code_challenge_methods_supported: ["S256"],
      });
    // Vercel: rejects unreviewed registrations, accepts a metadata document.
    if (state.vercel && url.includes("oauth-protected-resource"))
      return Response.json({
        resource: "https://mcp.example.com/mcp",
        authorization_servers: ["https://vercel.com"],
      });
    if (state.vercel && url.includes("oauth-authorization-server"))
      return Response.json({
        issuer: "https://vercel.com",
        authorization_endpoint: "https://vercel.com/oauth/authorize",
        token_endpoint: "https://vercel.com/api/login/oauth/token",
        registration_endpoint: "https://vercel.com/api/login/oauth/register",
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none"],
        client_id_metadata_document_supported: true,
      });
    if (state.challengeOnly && url.includes("oauth-protected-resource"))
      return new Response(null, { status: 404 });
    if (
      url.includes("oauth-protected-resource") ||
      url === "https://mcp.example.com/auth/resource"
    )
      return Response.json({
        resource: "https://mcp.example.com/mcp",
        authorization_servers: ["https://auth.example.com"],
        scopes_supported: ["tools:read", "tools:write"],
      });
    if (url.includes("oauth-authorization-server"))
      return Response.json({
        issuer: "https://auth.example.com",
        authorization_endpoint: "https://auth.example.com/authorize",
        token_endpoint: "https://auth.example.com/token",
        registration_endpoint: "https://auth.example.com/register",
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
        ...(state.cimd ? { client_id_metadata_document_supported: true } : {}),
      });
    if (url.endsWith("/register") && state.rejectRegistration)
      return Response.json(
        {
          error: "invalid_redirect_uri",
          error_description:
            "The provided redirect URIs are not approved for use by this authorization server.",
        },
        { status: 400 },
      );
    if (url.endsWith("/register"))
      return Response.json({
        ...JSON.parse(String(init.body)),
        client_id: "registered-client",
      });
    if (url.endsWith("/token"))
      return Response.json({
        access_token: "private-access-token",
        token_type: "Bearer",
        refresh_token: "private-refresh-token",
        expires_in: 3600,
      });
    return new Response(null, { status: 404 });
  },
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const filters: Array<(row: Record<string, unknown>) => boolean> = [];
      let operation = "read";
      let values: Record<string, unknown> = {};
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => {
          filters.push((row) => row[key] === value);
          return query;
        },
        gt: (key: string, value: string) => {
          filters.push((row) => String(row[key]) > value);
          return query;
        },
        or: () => {
          filters.push(
            (row) =>
              !row.oauth_lock_until ||
              String(row.oauth_lock_until) < new Date().toISOString(),
          );
          return query;
        },
        insert: (input: Record<string, unknown>) => {
          operation = "insert";
          values = input;
          return query;
        },
        update: (input: Record<string, unknown>) => {
          operation = "update";
          values = input;
          return query;
        },
        delete: () => {
          operation = "delete";
          return query;
        },
        maybeSingle: async () => {
          const result = execute();
          return { ...result, data: result.data[0] ?? null };
        },
        then: (resolve: (result: ReturnType<typeof execute>) => void) =>
          resolve(execute()),
      };
      function execute() {
        const rows = state.tables[table] ?? [];
        const matching = rows.filter((row) =>
          filters.every((filter) => filter(row)),
        );
        if (state.failSave && operation === "update")
          return { data: [], error: "failed" };
        if (operation === "insert")
          rows.push({
            expires_at: new Date(Date.now() + 600000).toISOString(),
            ...values,
          });
        if (operation === "update")
          matching.forEach((row) => Object.assign(row, values));
        state.tables[table] =
          operation === "delete"
            ? rows.filter((row) => !matching.includes(row))
            : rows;
        return { data: matching.map((row) => ({ ...row })), error: null };
      }
      return query;
    },
  }),
}));
const connection: McpConnectionRow = {
  id: "33b8b032-d967-4f06-aabd-dc165e988335",
  user_id: "alice",
  name: "Tools",
  url: "https://mcp.example.com/mcp",
  enabled: true,
  created_at: "2026-09-04",
  token_encrypted: null,
  headers_encrypted: null,
  oauth_encrypted: null,
  transport: "http",
  auth_mode: "oauth",
  oauth_connected: false,
};
beforeEach(() => {
  vi.stubEnv(
    "AI_KEY_ENCRYPTION_SECRET",
    "test-secret-with-at-least-thirty-two-characters",
  );
  state.tables = {
    user_mcp_connections: [{ ...connection }],
    user_mcp_oauth_attempts: [],
  };
  state.requests = [];
  state.failSave = false;
  state.challenge = null;
  state.challengeOnly = false;
  state.postOnly = false;
  state.streaming = false;
  state.canceled = 0;
  state.session = false;
  state.rejectRegistration = false;
  state.google = false;
  state.vercel = false;
  state.cimd = false;
  state.origin = "https://minddy.test";
  const key = randomBytes(32);
  state.store = new EncryptedStore({
    current: async () => ({ version: 1, bytes: Buffer.from(key) }),
    byVersion: async () => ({ version: 1, bytes: Buffer.from(key) }),
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("generic MCP OAuth", () => {
  it("reports a provider that refuses to register minddy as a client", async () => {
    // Vercel answers its registration endpoint this way (MIN-828).
    state.rejectRegistration = true;
    const started = startMcpOAuth(connection);
    await expect(started).rejects.toBeInstanceOf(McpClientNotApprovedError);
    await expect(started).rejects.toMatchObject({ status: 400 });
    expect(state.tables.user_mcp_oauth_attempts).toHaveLength(0);
  });
  it("says when a provider refuses the callback of an instance on this computer", async () => {
    // A local instance announces a loopback callback (MIN-861); the same
    // refusal then names localhost, not minddy.
    state.origin = "http://localhost:6463";
    state.rejectRegistration = true;
    const started = startMcpOAuth(connection);
    await expect(started).rejects.toBeInstanceOf(McpLocalCallbackRejectedError);
    const registration = state.requests.find((request) => request.url.endsWith("/register"));
    expect(JSON.parse(registration!.body).redirect_uris).toEqual([
      "http://localhost:6463/api/account/mcp-connections/oauth/callback",
    ]);
    expect(state.tables.user_mcp_oauth_attempts).toHaveLength(0);
  });
  it("registers a local instance's loopback callback where the provider accepts it", async () => {
    state.origin = "http://localhost:6463";
    const url = new URL(await startMcpOAuth(connection));
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:6463/api/account/mcp-connections/oauth/callback",
    );
  });
  it("identifies itself to Vercel with its metadata document instead of registering", async () => {
    state.vercel = true;
    state.rejectRegistration = true;
    const url = new URL(await startMcpOAuth(connection));
    expect(url.origin + url.pathname).toBe("https://vercel.com/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe(
      "https://minddy.test/api/account/mcp-connections/oauth/client",
    );
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://minddy.test/api/account/mcp-connections/oauth/callback",
    );
    expect(
      state.requests.some((request) => request.url.endsWith("/register")),
    ).toBe(false);
    const attempt = await decodeMcpAttempt(
      state.tables.user_mcp_oauth_attempts[0] as never,
    );
    expect(JSON.parse(attempt.payload_encrypted).client.client_id).toBe(
      "https://minddy.test/api/account/mcp-connections/oauth/client",
    );
  });
  it("keeps dynamic registration with other providers that accept a metadata document", async () => {
    state.cimd = true;
    const url = new URL(await startMcpOAuth(connection));
    expect(url.searchParams.get("client_id")).toBe("registered-client");
  });
  it("drops a metadata-document client served from another origin", async () => {
    state.vercel = true;
    const stale = {
      ...connection,
      oauth_encrypted: encryptMcpToken(JSON.stringify({
        client: {
          client_id: "https://old.example/api/account/mcp-connections/oauth/client",
          issuer: "https://vercel.com",
        },
      })),
    };
    const url = new URL(await startMcpOAuth(stale));
    expect(url.searchParams.get("client_id")).toBe(
      "https://minddy.test/api/account/mcp-connections/oauth/client",
    );
  });
  it("publishes a metadata document that matches what minddy sends", () => {
    expect(mcpClientMetadataDocument()).toEqual({
      client_id: "https://minddy.test/api/account/mcp-connections/oauth/client",
      client_name: "Minddy Numo",
      client_uri: "https://minddy.test",
      logo_uri: "https://minddy.test/web-app-manifest-192x192.png",
      redirect_uris: [
        "https://minddy.test/api/account/mcp-connections/oauth/callback",
      ],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    });
  });
  it("asks for an OAuth app when the provider cannot register clients", async () => {
    state.google = true;
    const gmail = { ...connection, url: GMAIL };
    state.tables.user_mcp_connections = [{ ...gmail }];
    const started = startMcpOAuth(gmail);
    await expect(started).rejects.toBeInstanceOf(McpOAuthAppRequiredError);
    expect(state.tables.user_mcp_oauth_attempts).toHaveLength(0);
  });
  it("requests Google's documented scopes with offline access", async () => {
    state.google = true;
    const gmail = {
      ...connection,
      url: GMAIL,
      oauth_encrypted: initialMcpOAuth("client.apps.googleusercontent.com", "secret"),
    };
    state.tables.user_mcp_connections = [{ ...gmail }];
    const url = new URL(await startMcpOAuth(gmail));
    expect(url.origin + url.pathname).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    expect(url.searchParams.get("client_id")).toBe(
      "client.apps.googleusercontent.com",
    );
    expect(url.searchParams.get("scope")?.split(" ")).toEqual([
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.compose",
    ]);
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("prompt")).toBe("consent");
  });
  it("leaves other providers' authorization requests untouched", async () => {
    const url = new URL(await startMcpOAuth(connection));
    expect(url.searchParams.get("access_type")).toBeNull();
    expect(url.searchParams.get("prompt")).toBeNull();
    expect(url.searchParams.get("scope")).toBe("tools:read tools:write");
  });
  it("keeps other authorization failures generic", async () => {
    state.challengeOnly = true;
    state.challenge = 'Bearer resource_metadata="https://mcp.example.com/missing"';
    const started = startMcpOAuth(connection);
    await expect(started).rejects.toThrow();
    await expect(started).rejects.not.toBeInstanceOf(McpClientNotApprovedError);
  });
  it("keeps the callback attempt and refreshed connection sealed", async () => {
    state.tables.mcp_content_scope = [{ id: true }];
    const protectedColumns = await protectMcpConnection({ ...connection,
      oauth_encrypted: encryptMcpToken("{}"),
      encryption_version: 0, encrypted_content: null });
    state.tables.user_mcp_connections = [{ ...connection,
      ...protectedColumns, content_revision: 0 }];
    const current = await getMcpConnection("alice", connection.id);
    expect(current?.url).toBe(connection.url);
    const authorization = new URL(await startMcpOAuth(current!));
    const attempt = state.tables.user_mcp_oauth_attempts[0];
    expect(attempt.endpoint).toBeNull();
    expect(attempt.payload_encrypted).toBeNull();
    expect(JSON.stringify(attempt)).not.toContain("verifier");
    const opened = await decodeMcpAttempt(attempt as never);
    expect(opened.endpoint).toBe(connection.url);
    await completeMcpOAuth("alice", authorization.searchParams.get("state")!, "code");
    const stored = state.tables.user_mcp_connections[0];
    for (const column of ["name", "url", "oauth_encrypted"])
      expect(stored[column]).toBeNull();
    expect(JSON.stringify(stored)).not.toContain("private-refresh-token");
    const decoded = await decodeMcpConnection(stored as McpConnectionRow);
    expect(decoded.oauth_encrypted).toContain("private-refresh-token");
  });
  it.each(["http", "sse"] as const)("follows %s challenges and preserves the challenged scope", async (transport) => {
    state.challengeOnly = true;
    state.challenge = 'Bearer resource_metadata="https://mcp.example.com/auth/resource", scope="tools:read"';
    const url = new URL(await startMcpOAuth({ ...connection, transport }));
    expect(url.origin).toBe("https://auth.example.com");
    expect(url.searchParams.get("scope")).toBe("tools:read");
    expect(state.requests[0].url).toBe(connection.url);
    expect(state.requests.some((request) =>
      request.url.includes("oauth-protected-resource"),
    )).toBe(false);
    await vi.waitFor(() => expect(state.canceled).toBe(1));
    const payload = JSON.parse(decryptMcpToken(
      String(state.tables.user_mcp_oauth_attempts[0].payload_encrypted),
    )!);
    expect(payload).toMatchObject({
      scope: "tools:read",
      discovery: { resourceMetadataUrl: "https://mcp.example.com/auth/resource" },
    });
    const registration = state.requests.find((request) =>
      request.url.endsWith("/register"),
    )!;
    expect(JSON.parse(registration.body).scope).toBe("tools:read");
    await completeMcpOAuth("alice", url.searchParams.get("state")!, "code");
    expect(state.tables.user_mcp_connections[0].oauth_connected).toBe(true);
  });
  it("reads a POST-only challenge when Streamable HTTP rejects GET", async () => {
    state.postOnly = true;
    state.challengeOnly = true;
    state.challenge = 'Bearer resource_metadata="https://mcp.example.com/auth/resource", scope="tools:read"';
    const url = new URL(await startMcpOAuth(connection));
    expect(url.searchParams.get("scope")).toBe("tools:read");
    const requests = state.requests.filter((request) =>
      request.url === connection.url,
    );
    expect(requests.map((request) => request.method)).toEqual(["GET", "POST"]);
    expect(JSON.parse(requests[1].body)).toMatchObject({ method: "initialize" });
    expect(requests[1].headers.get("content-type")).toBe("application/json");
    await vi.waitFor(() => expect(state.canceled).toBe(1));
  });
  it("closes an unchallenged SSE stream before falling back to well-known discovery", async () => {
    state.streaming = true;
    const url = new URL(await startMcpOAuth({ ...connection, transport: "sse" }));
    expect(url.origin).toBe("https://auth.example.com");
    expect(url.searchParams.get("scope")).toBe("tools:read tools:write");
    await vi.waitFor(() => expect(state.canceled).toBe(1));
    expect(state.requests.filter((request) =>
      request.url === connection.url,
    )).toHaveLength(1);
  });
  it("closes a probe session and keeps custom headers on the resource server", async () => {
    state.postOnly = true;
    state.session = true;
    await startMcpOAuth({
      ...connection,
      headers_encrypted: encryptMcpToken(JSON.stringify({ "X-API-Key": "private-header" })),
    });
    const resourceRequests = state.requests.filter((request) =>
      request.url === connection.url,
    );
    expect(resourceRequests.map((request) => request.method)).toEqual(["GET", "POST", "DELETE"]);
    expect(resourceRequests[2].headers.get("mcp-session-id")).toBe("probe-session");
    for (const request of state.requests) {
      expect(request.headers.get("x-api-key")).toBe(
        request.url === connection.url ? "private-header" : null,
      );
    }
  });
  it("discovers and registers with the actual SDK, persists PKCE, and exchanges a single-use callback", async () => {
    const url = new URL(await startMcpOAuth(connection));
    expect(url.origin).toBe("https://auth.example.com");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://minddy.test/api/account/mcp-connections/oauth/callback",
    );
    const attempt = state.tables.user_mcp_oauth_attempts[0];
    expect(String(attempt.payload_encrypted)).not.toContain("verifier");
    const payload = JSON.parse(
      decryptMcpToken(String(attempt.payload_encrypted))!,
    );
    expect(payload.verifier).toBeTruthy();
    expect(payload.discovery).toBeTruthy();
    await completeMcpOAuth(
      "alice",
      url.searchParams.get("state")!,
      "code",
      "https://auth.example.com",
    );
    const saved = state.tables.user_mcp_connections[0];
    expect(saved.oauth_connected).toBe(true);
    expect(saved.oauth_lock_token).toBeNull();
    expect(
      JSON.parse(decryptMcpToken(String(saved.oauth_encrypted))!).tokens
        .refresh_token,
    ).toBe("private-refresh-token");
    const tokenRequest = new URLSearchParams(
      state.requests.find((request) => request.url.endsWith("/token"))?.body,
    );
    expect(tokenRequest.get("code_verifier")).toBe(payload.verifier);
    await expect(
      completeMcpOAuth("alice", url.searchParams.get("state")!, "code"),
    ).rejects.toThrow("expired or already used");
  });
  it("refreshes an authorized account without another browser redirect", async () => {
    const url = new URL(await startMcpOAuth(connection));
    await completeMcpOAuth("alice", url.searchParams.get("state")!, "code");
    const oauth = await openMcpOAuth(connection);
    try {
      expect(
        await auth(oauth.provider, {
          serverUrl: connection.url,
          fetchFn: mcpFetch(AbortSignal.timeout(1000)),
        }),
      ).toBe("AUTHORIZED");
      const requests = state.requests.filter((request) =>
        request.url.endsWith("/token"),
      );
      expect(requests).toHaveLength(2);
      expect(requests[1].body).toContain("grant_type=refresh_token");
      expect(requests[1].body).toContain("refresh_token=private-refresh-token");
      expect(oauth.secrets()).toContain("private-access-token");
    } finally {
      await oauth.release();
    }
  });
  it("rejects foreign accounts and expired states before exchanging a code", async () => {
    const url = new URL(await startMcpOAuth(connection));
    const nonce = url.searchParams.get("state")!;
    await expect(completeMcpOAuth("bob", nonce, "code")).rejects.toThrow();
    state.tables.user_mcp_oauth_attempts[0].expires_at = "2000-01-01T00:00:00Z";
    await expect(completeMcpOAuth("alice", nonce, "code")).rejects.toThrow();
    expect(
      state.requests.some((request) => request.url.endsWith("/token")),
    ).toBe(false);
  });
  it("marks a desktop flow in its state and redeems it only for its own account", async () => {
    const web = new URL(await startMcpOAuth(connection)).searchParams.get("state")!;
    expect(isDesktopMcpOAuthState(web)).toBe(false);
    const desktop = new URL(
      await startMcpOAuth(connection, { desktop: true }),
    ).searchParams.get("state")!;
    expect(isDesktopMcpOAuthState(desktop)).toBe(true);
    expect(isDesktopMcpOAuthState(`d${"z".repeat(64)}`)).toBe(false);
    // A web state is random hex, so one in sixteen begins with "d".
    expect(isDesktopMcpOAuthState(`d${"0".repeat(63)}`)).toBe(false);
    // The app that redeems the code must hold the session that started it.
    await expect(completeMcpOAuth("bob", desktop, "code")).rejects.toThrow();
    await completeMcpOAuth("alice", desktop, "code");
    expect(state.tables.user_mcp_oauth_attempts).toHaveLength(0);
  });
  it("rejects callback issuer mismatches and changed or deleted connections", async () => {
    let url = new URL(await startMcpOAuth(connection));
    await expect(
      completeMcpOAuth(
        "alice",
        url.searchParams.get("state")!,
        "code",
        "https://attacker.example",
      ),
    ).rejects.toThrow();
    expect(
      state.requests.some((request) => request.url.endsWith("/token")),
    ).toBe(false);
    url = new URL(await startMcpOAuth(connection));
    state.tables.user_mcp_connections[0].url = "https://different.example/mcp";
    await expect(
      completeMcpOAuth("alice", url.searchParams.get("state")!, "code"),
    ).rejects.toThrow("changed");
  });
  it("supports pre-registered clients and keeps their secrets encrypted", async () => {
    const configured = {
      ...connection,
      oauth_encrypted: initialMcpOAuth("custom-client", "custom-secret"),
    };
    const url = new URL(await startMcpOAuth(configured));
    expect(url.searchParams.get("client_id")).toBe("custom-client");
    expect(
      state.requests.some((request) => request.url.endsWith("/register")),
    ).toBe(false);
    expect(configured.oauth_encrypted).not.toContain("custom-secret");
  });
  it("re-registers a dynamically registered client bound to another origin", async () => {
    // The callback moved (preview ↔ production, domain change): the provider
    // would reject "redirect_uri is not registered for this client". The
    // stale registration is dropped and discovery registers a fresh client.
    const stale = {
      ...connection,
      oauth_encrypted: encryptMcpToken(JSON.stringify({
        client: {
          client_id: "stale-client",
          redirect_uris: [
            "https://old.example/api/account/mcp-connections/oauth/callback",
          ],
        },
      })),
    };
    const url = new URL(await startMcpOAuth(stale));
    expect(url.searchParams.get("client_id")).toBe("registered-client");
    const registration = state.requests.find((request) =>
      request.url.endsWith("/register"),
    );
    expect(registration).toBeTruthy();
    expect(
      JSON.parse(String(registration?.body)).redirect_uris,
    ).toEqual(["https://minddy.test/api/account/mcp-connections/oauth/callback"]);
  });
  it("keeps a dynamically registered client bound to the current callback", async () => {
    const current = {
      ...connection,
      oauth_encrypted: encryptMcpToken(JSON.stringify({
        client: {
          client_id: "known-client",
          redirect_uris: [
            "https://minddy.test/api/account/mcp-connections/oauth/callback",
          ],
        },
      })),
    };
    const url = new URL(await startMcpOAuth(current));
    expect(url.searchParams.get("client_id")).toBe("known-client");
    expect(
      state.requests.some((request) => request.url.endsWith("/register")),
    ).toBe(false);
  });
  it("serializes refreshes and refuses writes after credentials are edited", async () => {
    const oauth = await openMcpOAuth(connection);
    await expect(openMcpOAuth(connection)).rejects.toThrow("busy or changed");
    state.tables.user_mcp_connections[0].oauth_lock_token = null;
    await expect(
      oauth.provider.saveTokens({
        access_token: "new-token",
        token_type: "Bearer",
      }),
    ).rejects.toThrow("changed");
    await oauth.release();
    expect(state.tables.user_mcp_connections[0].oauth_encrypted).toBeNull();
  });
  it("clears credentials on endpoint changes and encrypts custom headers", () => {
    const current = {
      ...connection,
      auth_mode: "bearer" as const,
      token_encrypted: "old",
      headers_encrypted: "old-headers",
    };
    const renamed = mcpSettingsUpdate({ name: "Renamed" }, current);
    expect(renamed).not.toHaveProperty("token_encrypted");
    const changed = mcpSettingsUpdate(
      { url: "https://other.example/mcp" },
      current,
    );
    expect(changed).toMatchObject({
      token_encrypted: null,
      headers_encrypted: null,
      oauth_connected: false,
    });
    const custom = mcpSettingsUpdate(
      { headers: { "X-API-Key": "secret-header" } },
      current,
    );
    expect(custom.headers_encrypted).not.toContain("secret-header");
    expect(decryptMcpToken(custom.headers_encrypted ?? null)).toBe(
      '{"X-API-Key":"secret-header"}',
    );
  });
});
