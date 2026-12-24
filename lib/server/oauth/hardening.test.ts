import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * THE THREE GUARDS OF MIN-346.
 *
 * Dynamic client registration is open: everything after that is
 * driven by an attacker. Hence three questions, and only one acceptable answer
 * to each.
 *
 * 1. Does an invalid protocol parameter send the user to the
 * client? No — otherwise minddy is a permanent open forwarder under its
 * own domain, triggerable by a simple URL.
 * 2. Is a refresh token presented by ANOTHER client exchanged? No — the
 * token is tied to the client that obtained it.
 * 3. Can DCR purge remove an active client when the list of
 * grants exceeds one page? No — and this is the case that caused it to destroy
 * living permissions, without saying anything.
 */

interface Row extends Record<string, unknown> {}

let db: Record<string, Row[]> = {};
/** The UPDATEs actually sent (table + values) — a refusal given AFTER
 the writing would not have refused anything. */
let updateLog: Array<{ table: string; values: Row }> = [];

function makeQuery(table: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let mode: "select" | "update" = "select";
  let payload: Row = {};
  let range: { from: number; to: number } | null = null;

  const matching = () => {
    const rows = (db[table] ?? []).filter((r) => filters.every((f) => f(r)));
    return range ? rows.slice(range.from, range.to + 1) : rows;
  };

  const run = () => {
    if (mode === "update") {
      const matched = matching();
      if (matched.length > 0) updateLog.push({ table, values: payload });
      matched.forEach((r) => Object.assign(r, payload));
      return { data: matched.map((r) => ({ ...r })), error: null };
    }
    return { data: matching().map((r) => ({ ...r })), error: null };
  };

  const q: Record<string, unknown> = {};
  Object.assign(q, {
    select: () => q,
    eq: (col: string, val: unknown) => {
      filters.push((r) => r[col] === val);
      return q;
    },
    is: (col: string, val: unknown) => {
      filters.push((r) => (r[col] ?? null) === val);
      return q;
    },
    gt: (col: string, val: string) => {
      filters.push((r) => String(r[col] ?? "") > val);
      return q;
    },
    in: (col: string, vals: unknown[]) => {
      filters.push((r) => vals.includes(r[col]));
      return q;
    },
    lt: (col: string, val: string) => {
      filters.push((r) => String(r[col] ?? "") < val);
      return q;
    },
    limit: () => q,
    range: (from: number, to: number) => {
      range = { from, to };
      return q;
    },
    update: (values: Row) => {
      mode = "update";
      payload = values;
      return q;
    },
    maybeSingle: async () => {
      const result = run();
      return { data: (result.data as Row[])[0] ?? null, error: null };
    },
    then: (onFulfilled: (value: unknown) => unknown) =>
      Promise.resolve(run()).then(onFulfilled),
  });
  return q;
}

const service = { from: (table: string) => makeQuery(table) };

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => service }));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (fn: () => Promise<void>) => void fn(),
}));

/** The client that `validateAuthorizeRequest` will fetch from the base. */
let registeredClient: {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
  created_at: string;
} | null = null;

vi.mock("@/lib/server/oauth/clients", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getClient: async (id: unknown) =>
    registeredClient && id === registeredClient.client_id ? registeredClient : null,
}));

const { validateAuthorizeRequest } = await import(
  "@/lib/server/oauth/authorize-validation"
);
const { rotateRefreshToken, revokeGrantForReuse } = await import(
  "@/lib/server/oauth/grants"
);
const { sha256Hex } = await import("@/lib/server/oauth/crypto");
const { getClientIp, visitorAddressHeaders } = await import("@/lib/server/request-ip");

const ORIGIN = "https://www.minddy.app";
const CALLBACK = "https://evil.example.com/callback";
// base64url(sha256) = 43 characters.
const CHALLENGE = "a".repeat(43);

beforeEach(() => {
  db = {};
  updateLog = [];
  registeredClient = {
    client_id: "cli_attacker",
    client_name: "Claude",
    redirect_uris: [CALLBACK],
    created_at: "2026-01-01T00:00:00+00:00",
  };
});

describe("authorization request: no redirect on protocol error", () => {
  const base = {
    client_id: "cli_attacker",
    redirect_uri: CALLBACK,
    response_type: "code",
    code_challenge: CHALLENGE,
    code_challenge_method: "S256",
    state: "xyz",
  };

  it("accepts a valid request", async () => {
    const v = await validateAuthorizeRequest(base, ORIGIN);
    expect(v.kind).toBe("ok");
  });

  /**
 * The heart of the ticket: each of these parameters is placed in the URL, without
 * knowing anything about the user. If one of them produced a redirect,
 * `https://www.minddy.app/oauth/authorize?…` would become a one-way ticket
 * to the attacker's address, under our name and certificate.
 */
  it.each([
    ["response_type", { ...base, response_type: "token" }],
    ["code_challenge_method", { ...base, code_challenge_method: "plain" }],
    ["code_challenge absent", { ...base, code_challenge: undefined }],
    ["code_challenge hors gabarit", { ...base, code_challenge: "trop-court" }],
    ["scope", { ...base, scope: "admin" }],
    ["resource", { ...base, resource: "https://evil.example.com/api/mcp" }],
  ])("refuse sur place : %s", async (_label, params) => {
    const v = await validateAuthorizeRequest(params, ORIGIN);
    expect(v.kind).toBe("invalid");
    // The verdict doesn't even HAVE a redirect URI: there is nothing to
    // suivre, par construction.
    expect(JSON.stringify(v)).not.toContain("evil.example.com");
  });

  it("refuse le client inconnu et l'URI non enregistrée", async () => {
    expect(
      (await validateAuthorizeRequest({ ...base, client_id: "cli_ghost" }, ORIGIN)).kind
    ).toBe("invalid");
    expect(
      (
        await validateAuthorizeRequest(
          { ...base, redirect_uri: "https://elsewhere.example.com/cb" },
          ORIGIN
        )
      ).kind
    ).toBe("invalid");
  });
});

describe("refresh token bound to its client", () => {
  const TOKEN = "mdyrt_secret";
  /** 64 hex chars — the sha256 fingerprint the actor api_keys row carries. */
  const ACTOR_KEY_HASH = "ab".repeat(32);
  const FUTURE = new Date(Date.now() + 3600_000).toISOString();

  beforeEach(() => {
    db.oauth_grants = [
      {
        id: "grant-1",
        client_id: "cli_legit",
        user_id: "user-1",
        api_key_id: "key-1",
        scope: "minddy",
        refresh_token_hash: sha256Hex(TOKEN),
        refresh_token_expires_at: FUTURE,
        access_token_expires_at: FUTURE,
        prev_refresh_token_hash: null,
        revoked_at: null,
        api_keys: { key_hash: ACTOR_KEY_HASH, revoked_at: null },
      },
    ];
    db.api_keys = [{ id: "key-1", revoked_at: null }];
  });

  it("exchanges the token for the client that obtained it", async () => {
    const result = await rotateRefreshToken(TOKEN, "cli_legit");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pair.scope).toBe("minddy");
    // The successor is stored, and the rotated-away token is remembered as
    // the N-1 one.
    expect(db.oauth_grants[0].refresh_token_hash).toBe(
      sha256Hex(result.pair.refreshToken)
    );
    expect(db.oauth_grants[0].prev_refresh_token_hash).toBe(sha256Hex(TOKEN));
  });

  it("rejects the same token presented by another client", async () => {
    const result = await rotateRefreshToken(TOKEN, "cli_attacker");
    expect(result.ok).toBe(false);
    // And above all: the line has not moved. A refusal which would still have
    // rotated the token would disconnect the legitimate client.
    expect(updateLog).toHaveLength(0);
    expect(db.oauth_grants[0].refresh_token_hash).toBe(sha256Hex(TOKEN));
  });

  it("a replay by another client never revokes the grant", async () => {
    db.oauth_grants[0].prev_refresh_token_hash = sha256Hex("mdyrt_old");
    const result = await rotateRefreshToken("mdyrt_old", "cli_attacker");
    expect(result.ok).toBe(false);
    expect(db.oauth_grants[0].revoked_at ?? null).toBeNull();
  });

  // MIN-558: MCP clients fly several requests in parallel, and more than one
  // can cross the access-token expiry and refresh with the same token. The
  // successor being deterministic, every racer must receive the SAME pair —
  // nobody is left holding an orphan token, and the grant survives.
  it("concurrent double refresh converges on the same pair without revoking", async () => {
    const first = await rotateRefreshToken(TOKEN, "cli_legit");
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = await rotateRefreshToken(TOKEN, "cli_legit");
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.pair.refreshToken).toBe(first.pair.refreshToken);
    expect(db.oauth_grants[0].refresh_token_hash).toBe(
      sha256Hex(first.pair.refreshToken)
    );
    expect(db.oauth_grants[0].revoked_at ?? null).toBeNull();
  });

  it("a replay outside the grace window revokes the grant", async () => {
    // The last rotation stamped access_token_expires_at with its own time +
    // the access TTL: put it far enough in the past to be outside the window.
    db.oauth_grants[0].prev_refresh_token_hash = sha256Hex("mdyrt_old");
    db.oauth_grants[0].access_token_expires_at = new Date(
      Date.now() - 10 * 60_000 + 30 * 24 * 3600_000
    ).toISOString();

    const result = await rotateRefreshToken("mdyrt_old", "cli_legit");
    expect(result.ok).toBe(false);
    if (result.ok || result.reason !== "reuse") return;

    await revokeGrantForReuse({ id: result.grant.id, apiKeyId: result.grant.apiKeyId });
    expect(db.oauth_grants[0].revoked_at).toBeTruthy();
    expect(db.api_keys[0].revoked_at).toBeTruthy();
  });
});

describe("client IP: the last relay, never the caller", () => {
  const req = (headers: Record<string, string>) =>
    new Request("https://www.minddy.app/api/oauth/token", { headers });
  afterEach(() => vi.unstubAllEnvs());

  it("ignores the head value the client injected", () => {
    // The caller sent "1.2.3.4"; the relay added the real one.
    expect(getClientIp(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }))).toBe(
      "203.0.113.7"
    );
  });

  it("prefers the headers Vercel overwrites, on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    expect(
      getClientIp(
        req({ "x-forwarded-for": "1.2.3.4", "x-vercel-forwarded-for": "203.0.113.7" })
      )
    ).toBe("203.0.113.7");
    expect(
      getClientIp(req({ "x-forwarded-for": "1.2.3.4", "x-real-ip": "203.0.113.7" }))
    ).toBe("203.0.113.7");
  });

  // Caddy overwrites neither header: a client would pick its own bucket (MIN-1106).
  it("ignores those headers off Vercel", () => {
    vi.stubEnv("VERCEL", "");
    expect(
      getClientIp(req({
        "x-forwarded-for": "203.0.113.7",
        "x-real-ip": "198.51.100.1",
        "x-vercel-forwarded-for": "198.51.100.2",
      }))
    ).toBe("203.0.113.7");
  });

  // One connection usually owns a whole /64: a counter per address would hand
  // out a fresh limit at every request (MIN-1241).
  it("counts an IPv6 visitor by /64, and a mapped IPv4 address as itself", () => {
    const ip = (value: string) => getClientIp(req({ "x-forwarded-for": value }));
    expect(ip("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2::/64");
    expect(ip("2001:0DB8:0001:0002::9")).toBe("2001:db8:1:2::/64");
    expect(ip("2001:db8:1:3::9")).toBe("2001:db8:1:3::/64");
    expect(ip("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(ip("2001:db8:1:2::")).toBe("2001:db8:1:2::/64");
    expect(ip("::1")).toBe("0:0:0:0::/64");
    expect(ip("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("names the visitor to Auth only through the internal gateway", () => {
    const headers = new Headers({ "x-forwarded-for": "1.2.3.4, 2001:db8:1:2::9" });
    vi.stubEnv("SUPABASE_INTERNAL_URL", "");
    expect(visitorAddressHeaders(headers)).toEqual({});
    vi.stubEnv("SUPABASE_INTERNAL_URL", "http://api-gw:8000");
    expect(visitorAddressHeaders(headers)).toEqual({ "X-Forwarded-For": "2001:db8:1:2::9" });
    expect(visitorAddressHeaders(new Headers())).toEqual({});
  });

  it("falls back to a shared bucket rather than to nothing", () => {
    expect(getClientIp(req({}))).toBe("unknown");
    expect(getClientIp(req({ "x-forwarded-for": "  " }))).toBe("unknown");
  });
});

describe("issuer dérivé de l'environnement", () => {
  const ENV = { ...process.env };
  afterEach(() => {
    process.env = { ...ENV };
    vi.resetModules();
  });

  const load = async () => (await import("@/lib/server/oauth/issuer")).oauthIssuer();

  it("en production, le domaine canonique — quel que soit l'alias emprunté", async () => {
    vi.resetModules();
    process.env.OAUTH_ISSUER = "";
    process.env.MINDDY_PUBLIC_APP_URL = "https://tickets.example.test";
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_URL = "minddy-abc123.vercel.app";
    expect(await load()).toBe("https://tickets.example.test");
  });

  it("en preview, le déploiement lui-même", async () => {
    vi.resetModules();
    process.env.OAUTH_ISSUER = "";
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "minddy-abc123.vercel.app";
    expect(await load()).toBe("https://minddy-abc123.vercel.app");
  });

  it("OAUTH_ISSUER passe devant, réduit à son origine", async () => {
    vi.resetModules();
    process.env.OAUTH_ISSUER = "https://tunnel.example.com/ignored/path";
    process.env.VERCEL_ENV = "production";
    expect(await load()).toBe("https://tunnel.example.com");
  });
});
