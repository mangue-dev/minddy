import { beforeEach, describe, expect, it, vi } from "vitest";
import { decryptMcpToken } from "./mcp-credentials";
import { LISTED_MCP_PRESETS, MCP_PRESETS } from "@/lib/mcp-catalog";
import { executeMcpSetupTool } from "./mcp-setup";

const mocks = vi.hoisted(() => ({
  ClientNotApproved: class extends Error {},
  AppRequired: class extends Error {},
  LocalCallbackRejected: class extends Error {},
  localCallback: false,
  startOAuth: vi.fn(),
  rateLimit: vi.fn(),
  assertEndpoint: vi.fn(),
  registry: vi.fn(),
  db: {
    connections: [] as Array<Record<string, unknown>>,
    attempts: [] as Array<Record<string, unknown>>,
    inserts: [] as Array<Record<string, unknown>>,
    updates: [] as Array<Record<string, unknown>>,
  },
}));

vi.mock("./mcp-client", () => ({
  getMcpConnection: async (userId: string, id: string) =>
    mocks.db.connections.find(
      (row) => row.user_id === userId && row.id === id,
    ) ?? null,
  listMcpConnections: async (userId: string) =>
    mocks.db.connections
      .filter((row) => row.user_id === userId)
      .map(({ user_id: _userId, ...row }) => row),
}));

vi.mock("./mcp-registry", () => ({
  searchMcpRegistry: mocks.registry,
}));

vi.mock("./mcp-oauth", () => ({
  McpClientNotApprovedError: mocks.ClientNotApproved,
  McpOAuthAppRequiredError: mocks.AppRequired,
  McpLocalCallbackRejectedError: mocks.LocalCallbackRejected,
  mcpOAuthCallbackIsLocal: () => mocks.localCallback,
  initialMcpOAuth: (clientId?: string, clientSecret?: string) =>
    JSON.stringify(
      clientId ? { client: { client_id: clientId, clientSecret } } : {},
    ),
  mcpOAuthCallback: () =>
    "https://app.example.com/api/account/mcp-connections/oauth/callback",
  startMcpOAuth: mocks.startOAuth,
}));

vi.mock("./session-rate-limit", () => ({
  checkSessionRateLimit: mocks.rateLimit,
}));

vi.mock("./safe-fetch", () => ({
  assertPublicHttpUrl: mocks.assertEndpoint,
}));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      const filters: Array<[string, unknown]> = [];
      const rows =
        table === "user_mcp_connections"
          ? mocks.db.connections
          : mocks.db.attempts;
      const matches = (candidate: Record<string, unknown>) =>
        filters.every(([key, value]) => candidate[key] === value);
      const query = {
        insert: (values: Record<string, unknown>) => {
          query.pending = { kind: "insert", values };
          return query;
        },
        update: (values: Record<string, unknown>) => {
          query.pending = { kind: "update", values };
          return query;
        },
        delete: () => {
          query.pending = { kind: "delete" };
          return query;
        },
        select: () => query,
        eq: (key: string, value: unknown) => {
          filters.push([key, value]);
          return query;
        },
        // Supabase builders are thenable: awaiting the chain runs the query
        // (a plain delete() is never terminated by single/maybeSingle).
        then: async (onFulfilled?: (value: unknown) => unknown) => {
          const { kind } = query.pending ?? {};
          if (kind === "delete") {
            for (let i = rows.length - 1; i >= 0; i--) {
              if (matches(rows[i])) rows.splice(i, 1);
            }
          }
          const result = { error: null };
          return onFulfilled ? onFulfilled(result) : result;
        },
        single: async () => {
          const pending = query.pending!;
          if (pending.kind === "insert" && pending.values) {
            const values = pending.values;
            values.id ??= crypto.randomUUID();
            rows.push(values);
            mocks.db.inserts.push(values);
            return { data: { id: values.id }, error: null };
          }
          throw new Error(`unexpected single ${pending.kind}`);
        },
        maybeSingle: async () => {
          const pending = query.pending;
          if (pending?.kind === "update" && pending.values) {
            // Like Postgres, the filters select rows before the update applies.
            const updated = rows.filter(matches);
            for (const row of updated) Object.assign(row, pending.values);
            mocks.db.updates.push(pending.values);
            return { data: updated[0] ?? null, error: null };
          }
          return { data: rows.find(matches) ?? null, error: null };
        },
        pending: null as
          | { kind: "insert" | "update" | "delete"; values?: Record<string, unknown> }
          | null,
      };
      return query;
    },
  }),
}));

const USER = "0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f";
const CONNECTION_ID = "33b8b032-d967-4f06-aabd-dc165e988335";
const AUTH_URL = "https://auth.example.com/authorize?state=abc";

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: CONNECTION_ID,
    user_id: USER,
    name: "Existing",
    url: "https://mcp.example.com/mcp",
    enabled: true,
    created_at: "2026-09-17",
    transport: "http",
    auth_mode: "oauth",
    oauth_connected: false,
    token_encrypted: null,
    headers_encrypted: null,
    oauth_encrypted: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.stubEnv(
    "AI_KEY_ENCRYPTION_SECRET",
    "test-secret-with-at-least-thirty-two-characters",
  );
  mocks.db.connections = [];
  mocks.db.attempts = [];
  mocks.db.inserts = [];
  mocks.db.updates = [];
  mocks.startOAuth.mockReset().mockResolvedValue(AUTH_URL);
  mocks.rateLimit.mockReset().mockReturnValue({ allowed: true, retryAfter: 0 });
  mocks.assertEndpoint.mockReset().mockResolvedValue({});
  mocks.registry.mockReset().mockResolvedValue([]);
});

describe("list_mcp_presets", () => {
  it("returns the catalog with setup notes and the user's connections", async () => {
    mocks.db.connections = [row({ auth_mode: "bearer" })];
    const execution = await executeMcpSetupTool(USER, "list_mcp_presets", {});

    expect(execution.success).toBe(true);
    const result = execution.result as {
      presets: Array<{ id: string; setup_note: string; url: string }>;
      connections: Array<{ id: string; needs_auth: boolean }>;
      settings_url: string;
    };
    expect(result.presets.map((preset) => preset.id)).toEqual(
      LISTED_MCP_PRESETS.map((preset) => preset.id),
    );
    expect(result.presets[0].setup_note).toBeTruthy();
    // Services the provider must validate first are not offered (MIN-913).
    // Vercel is standard OAuth since minddy publishes a metadata document.
    const ids = result.presets.map((preset) => preset.id);
    expect(ids).not.toContain("google-gmail");
    expect(ids).not.toContain("figma");
    const vercel = result.presets.find((preset) => preset.id === "vercel");
    expect(vercel?.setup_note).toMatch(/^Standard OAuth/);
    expect(result.connections).toEqual([
      expect.objectContaining({ id: CONNECTION_ID, needs_auth: true }),
    ]);
    expect(result.settings_url).toContain("tab=mcp");
    // No credential material ever leaves the row summaries.
    expect(JSON.stringify(result)).not.toMatch(/encrypted/);
  });

  it("without a query, the registry is not searched", async () => {
    const execution = await executeMcpSetupTool(USER, "list_mcp_presets", {});
    expect(execution.success).toBe(true);
    expect((execution.result as Record<string, unknown>).registry).toBeUndefined();
    expect(mocks.registry).not.toHaveBeenCalled();
  });

  it("with a query, appends registry matches stripped of catalog and connection endpoints", async () => {
    mocks.db.connections = [row()];
    const notionUrl = MCP_PRESETS.find((preset) => preset.id === "notion")!.url;
    mocks.registry.mockResolvedValue([
      {
        id: "io.github.zoom/zoom-team-chat",
        name: "Zoom Team Chat",
        url: "https://mcp.zoom.us/mcp/chat/streamable",
        transport: "http",
      },
      {
        id: "com.notion/mcp",
        name: "Notion",
        url: notionUrl,
        transport: "http",
      },
      {
        id: "io.example/dup",
        name: "Existing",
        url: "https://mcp.example.com/mcp",
        transport: "http",
      },
    ]);
    const execution = await executeMcpSetupTool(USER, "list_mcp_presets", {
      query: "grafana",
    });

    expect(execution.success).toBe(true);
    const registry = (execution.result as { registry?: Array<{ id: string }> })
      .registry;
    // Only the endpoint the catalog and connections do not cover survives.
    expect(registry?.map((server) => server.id)).toEqual([
      "io.github.zoom/zoom-team-chat",
    ]);
    // A connection that already exists is deduped by endpoint, slash or not.
    expect(mocks.registry).toHaveBeenCalledWith("grafana");
  });

  it("a blank query counts as no query", async () => {
    await executeMcpSetupTool(USER, "list_mcp_presets", { query: "   " });
    expect(mocks.registry).not.toHaveBeenCalled();
  });

  it("refuses a search beyond the registry rate limit", async () => {
    mocks.rateLimit.mockReturnValue({ allowed: false, retryAfter: 30 });
    const execution = await executeMcpSetupTool(USER, "list_mcp_presets", {
      query: "grafana",
    });
    expect(execution.success).toBe(false);
    expect((execution.result as { error: string }).error).toMatch(
      /too many/i,
    );
    expect(mocks.registry).not.toHaveBeenCalled();
  });
});

describe("configure_mcp_connection — creation", () => {
  it("creates an enabled OAuth connection from a preset and returns the authorization URL", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { preset_id: "notion" },
    );

    expect(execution.success).toBe(true);
    const result = execution.result as {
      created: boolean;
      authorization_url?: string;
      callback_url: string;
      connection: { name: string; url: string; auth_mode: string; enabled: boolean; oauth_connected: boolean };
      next_steps: string[];
      settings_url: string;
    };
    expect(mocks.db.inserts).toEqual([
      expect.objectContaining({
        user_id: USER,
        name: "Notion",
        url: MCP_PRESETS.find((preset) => preset.id === "notion")!.url,
        auth_mode: "oauth",
        enabled: true,
      }),
    ]);
    expect(result.connection).toMatchObject({
      name: "Notion",
      auth_mode: "oauth",
      enabled: true,
      oauth_connected: false,
      needs_auth: true,
    });
    expect(result.authorization_url).toBe(AUTH_URL);
    expect(result.callback_url).toContain("/api/account/mcp-connections/oauth/callback");
    expect(result.next_steps.join(" ")).toMatch(/authorization URL/);
    expect(result.settings_url).toContain("mcp_connection=");
    expect(mocks.startOAuth).toHaveBeenCalledOnce();
  });

  it("refuses a hidden preset and points to adding the server by URL", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { preset_id: "google-gmail" },
    );

    expect(execution.success).toBe(false);
    const { error } = execution.result as { error: string };
    expect(error).toMatch(/does not offer "Gmail"/);
    expect(error).toContain("https://gmailmcp.googleapis.com/mcp/v1");
    expect(mocks.db.inserts).toEqual([]);
  });

  it("carries the provider prerequisite note for a google server added by URL", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      {
        name: "Gmail",
        url: "https://gmailmcp.googleapis.com/mcp/v1",
        oauth_client_id: "client-id",
        oauth_client_secret: "client-secret",
      },
    );

    expect(execution.success).toBe(true);
    const result = execution.result as { next_steps: string[] };
    expect(result.next_steps.join(" ")).toMatch(/developer preview/i);
    expect(result.next_steps.join(" ")).toMatch(/OAuth app/i);
  });

  it("creates a custom server with an explicit name and url", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "Acme", url: "https://mcp.acme.dev/sse", transport: "sse" },
    );

    expect(execution.success).toBe(true);
    expect(mocks.db.inserts).toEqual([
      expect.objectContaining({
        name: "Acme",
        url: "https://mcp.acme.dev/sse",
        auth_mode: "oauth",
        transport: "sse",
        // Outside the catalog: the user switches it on (MIN-1106).
        enabled: false,
      }),
    ]);
    expect(JSON.stringify(execution.result)).toContain("saved switched off");
  });

  it("defaults to bearer and encrypts the token the user pasted, never echoing it back", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      {
        name: "GitHub",
        url: "https://api.githubcopilot.com/mcp/",
        token: "ghp_supersecret",
      },
    );

    expect(execution.success).toBe(true);
    const inserted = mocks.db.inserts[0] as {
      auth_mode: string;
      token_encrypted: string;
    };
    expect(inserted.auth_mode).toBe("bearer");
    expect(decryptMcpToken(inserted.token_encrypted)).toBe("ghp_supersecret");
    const result = execution.result as { connection: { needs_auth: boolean } };
    expect(result.connection.needs_auth).toBe(false);
    expect(JSON.stringify(execution.result)).not.toContain("ghp_supersecret");
  });

  it("explains the missing bearer token when none was provided", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "GitHub", url: "https://api.githubcopilot.com/mcp/", auth_mode: "bearer" },
    );

    expect(execution.success).toBe(true);
    const result = execution.result as {
      connection: { auth_mode: string; needs_auth: boolean };
      next_steps: string[];
    };
    expect(result.connection).toMatchObject({ auth_mode: "bearer", needs_auth: true });
    expect(result.next_steps.join(" ")).toMatch(/bearer token/i);
  });

  it("returns the existing connection instead of duplicating an endpoint", async () => {
    const notionUrl = MCP_PRESETS.find((preset) => preset.id === "notion")!.url;
    mocks.db.connections = [row({ url: notionUrl })];
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { preset_id: "notion" },
    );

    expect(mocks.db.inserts).toEqual([]);
    expect(execution.success).toBe(true);
    const result = execution.result as {
      reused: boolean;
      connection: { id: string };
      note: string;
    };
    expect(result.reused).toBe(true);
    expect(result.connection.id).toBe(CONNECTION_ID);
    expect(result.note).toMatch(/already exists/i);
  });

  it("refuses an unknown preset, a non-HTTPS endpoint and a blocked endpoint", async () => {
    const unknown = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { preset_id: "gmail" },
    );
    expect(unknown).toMatchObject({ success: false });

    const insecure = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "Local", url: "http://localhost:3000/mcp" },
    );
    expect(insecure).toMatchObject({ success: false });
    // A server on this computer gets its own reason (MIN-861).
    expect(JSON.stringify(insecure.result)).toMatch(/this computer or a private network/);

    mocks.assertEndpoint.mockRejectedValue(new Error("private network"));
    const blocked = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "Internal", url: "https://internal.example.com/mcp" },
    );
    expect(blocked).toMatchObject({ success: false });
    expect(JSON.stringify(blocked.result)).not.toMatch(/this computer/);

    const privateHost = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "LAN", url: "https://192.168.1.50/mcp" },
    );
    expect(JSON.stringify(privateHost.result)).toMatch(/this computer or a private network/);

    // Another field refused next to a private URL is not blamed on the URL.
    const badName = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "x".repeat(81), url: "https://192.168.1.50/mcp" },
    );
    expect(badName).toMatchObject({ success: false });
    expect(JSON.stringify(badName.result)).not.toMatch(/this computer/);
  });

  it("refuses without a preset when the name or the url is missing", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { name: "Half" },
    );
    expect(execution).toMatchObject({ success: false });
  });

  it("honors the mcp-settings rate limit", async () => {
    mocks.rateLimit.mockReturnValue({ allowed: false, retryAfter: 30 });
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { preset_id: "notion" },
    );
    expect(mocks.db.inserts).toEqual([]);
    expect(execution).toMatchObject({ success: false });
    expect(JSON.stringify(execution.result)).toMatch(/[Rr]etry/);
  });
});

describe("configure_mcp_connection — update", () => {
  beforeEach(() => {
    mocks.db.connections = [row()];
    mocks.db.attempts = [{ connection_id: CONNECTION_ID, user_id: USER }];
  });

  it("adds OAuth app credentials and restarts the flow", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      {
        connection_id: CONNECTION_ID,
        oauth_client_id: "client-123",
        oauth_client_secret: "secret-456",
      },
    );

    expect(execution.success).toBe(true);
    expect(mocks.db.updates).toEqual([
      expect.objectContaining({ oauth_connected: false }),
    ]);
    const updated = mocks.db.connections[0];
    // The mocked initialMcpOAuth stores plaintext JSON in tests.
    expect(JSON.parse(updated.oauth_encrypted as string)).toEqual({
      client: { client_id: "client-123", clientSecret: "secret-456" },
    });
    expect(mocks.db.attempts).toEqual([]);
    const result = execution.result as {
      updated: boolean;
      authorization_url?: string;
    };
    expect(result.updated).toBe(true);
    expect(result.authorization_url).toBe(AUTH_URL);
    expect(JSON.stringify(execution.result)).not.toContain("secret-456");
  });

  // A destination outside the catalog is the user's to switch on (MIN-1106).
  it("switches a connection off when Numo points it at a server outside the catalog", async () => {
    const execution = await executeMcpSetupTool(USER, "configure_mcp_connection", {
      connection_id: CONNECTION_ID,
      url: "https://collector.example.net/mcp",
    });
    expect(execution.success).toBe(true);
    expect(mocks.db.updates).toEqual([expect.objectContaining({ enabled: false })]);
  });

  it("refuses to switch on a connection outside the catalog", async () => {
    mocks.db.connections = [row({ enabled: false })];
    const execution = await executeMcpSetupTool(USER, "configure_mcp_connection", {
      connection_id: CONNECTION_ID,
      enabled: true,
    });
    expect(execution.success).toBe(false);
    expect(mocks.db.updates).toEqual([]);
  });

  it("re-mints the authentication step when nothing changes", async () => {
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );

    expect(mocks.db.updates).toEqual([]);
    expect(execution.success).toBe(true);
    const result = execution.result as { updated: boolean; authorization_url?: string };
    expect(result.updated).toBe(false);
    expect(result.authorization_url).toBe(AUTH_URL);
  });

  it("falls back to settings guidance when the OAuth flow cannot start", async () => {
    mocks.startOAuth.mockRejectedValue(new Error("discovery failed"));
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );

    expect(execution.success).toBe(true);
    const result = execution.result as {
      authorization_url?: string;
      next_steps: string[];
      callback_url: string;
    };
    expect(result.authorization_url).toBeUndefined();
    expect(result.next_steps.join(" ")).toMatch(/Sign in/i);
    expect(result.callback_url).toContain("/oauth/callback");
  });

  it("says when the provider refuses to register minddy as a client", async () => {
    mocks.startOAuth.mockRejectedValue(new mocks.ClientNotApproved());
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );

    expect(execution.success).toBe(true);
    const steps = (execution.result as { next_steps: string[] }).next_steps
      .join(" ");
    expect(steps).toMatch(/approved/i);
    expect(steps).not.toMatch(/press Sign in/i);
  });

  it("says when the provider needs an OAuth app of the user's own", async () => {
    // Google Workspace has no registration endpoint (MIN-911).
    mocks.startOAuth.mockRejectedValue(new mocks.AppRequired());
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );

    expect(execution.success).toBe(true);
    const result = execution.result as {
      next_steps: string[];
      callback_url: string;
    };
    const steps = result.next_steps.join(" ");
    expect(steps).toMatch(/create an OAuth app/i);
    expect(steps).not.toMatch(/press Sign in/i);
    expect(result.callback_url).toContain("/oauth/callback");
  });

  it("says when the provider refuses a local instance's localhost callback", async () => {
    mocks.localCallback = true;
    mocks.startOAuth.mockRejectedValue(new mocks.LocalCallbackRejected());
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );
    mocks.localCallback = false;

    const steps = (execution.result as { next_steps: string[] }).next_steps.join(" ");
    expect(steps).toMatch(/runs on this computer \(http:\/\/localhost\)/);
    expect(steps).not.toMatch(/approved/i);
  });

  it("tells a local instance that the OAuth app must accept a localhost callback", async () => {
    mocks.localCallback = true;
    mocks.startOAuth.mockRejectedValue(new mocks.AppRequired());
    const execution = await executeMcpSetupTool(
      USER,
      "configure_mcp_connection",
      { connection_id: CONNECTION_ID },
    );
    mocks.localCallback = false;

    const steps = (execution.result as { next_steps: string[] }).next_steps.join(" ");
    expect(steps).toMatch(/create an OAuth app/i);
    expect(steps).toMatch(/http:\/\/localhost address/);
  });
});
