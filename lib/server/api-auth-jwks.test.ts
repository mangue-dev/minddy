import { webcrypto } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// The real auth SDK verifies a session against a stubbed key endpoint.
const USER_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_ID = "22222222-2222-4222-8222-222222222222";
const START = Date.parse("2026-10-15T08:00:00.000Z");
const rpc = vi.fn();

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ rpc }) }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

const base64url = (value: string | Uint8Array) => Buffer.from(value).toString("base64url");
let keyFetches = 0;
let keyResponses = 0;
let fixture = 0;

const ALGORITHMS = {
  ES256: { namedCurve: "P-256", hash: "SHA-256" },
  ES384: { namedCurve: "P-384", hash: "SHA-384" },
} as const;

async function signedSession(alg: keyof typeof ALGORITHMS = "ES256") {
  const { namedCurve, hash } = ALGORITHMS[alg];
  const pair = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve }, true, ["sign", "verify"]);
  const jwk = { ...(await webcrypto.subtle.exportKey("jwk", pair.publicKey)), kid: "fixture-key", alg, use: "sig" };
  const header = base64url(JSON.stringify({ alg, kid: "fixture-key", typ: "JWT" }));
  const expiresAt = Math.floor(START / 1000) + 3600;
  const payload = base64url(JSON.stringify({ sub: USER_ID, session_id: SESSION_ID, aal: "aal1", amr: [],
    role: "authenticated", aud: "authenticated", exp: expiresAt, iat: Math.floor(START / 1000) }));
  const signature = new Uint8Array(await webcrypto.subtle.sign({ name: "ECDSA", hash },
    pair.privateKey, new TextEncoder().encode(`${header}.${payload}`)));
  const session = { access_token: `${header}.${payload}.${base64url(signature)}`, refresh_token: "synthetic-refresh",
    token_type: "bearer", expires_in: 3600, expires_at: expiresAt, user: { id: USER_ID, aud: "authenticated" } };
  return { jwk, session };
}

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(START);
  // A distinct project per test keeps the SDK's process-wide key cache apart.
  fixture += 1;
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_URL", `https://jwks-fixture-${fixture}.supabase.co`);
  vi.stubEnv("MINDDY_PUBLIC_SUPABASE_ANON_KEY", "synthetic-anon-key");
  rpc.mockReset();
  rpc.mockReturnValue({ abortSignal: async () => ({ data: { sessionActive: true, mfaAllowed: true }, error: null }) });
  keyFetches = 0;
  keyResponses = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("shares one key fetch between concurrent requests once the key set expires", async () => {
  const { jwk, session } = await signedSession();
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.endsWith("/auth/v1/.well-known/jwks.json")) throw new Error(`unexpected request ${url}`);
    keyFetches += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    keyResponses += 1;
    return Response.json({ keys: [jwk] });
  }));
  const { getAuthedUser } = await import("./api-auth");
  const cookie = `sb-jwks-fixture-${fixture}-auth-token=${encodeURIComponent(JSON.stringify(session))}`;
  const request = () => new NextRequest("https://www.minddy.app/api/projects", { headers: { cookie } });
  // Wait until every key response is delivered and consumed by its caller.
  const settle = async () => {
    while (keyResponses < keyFetches) await new Promise((resolve) => setTimeout(resolve, 1));
    for (let tick = 0; tick < 5; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  };

  expect((await getAuthedUser(request())).ok).toBe(true);
  await settle();

  keyFetches = 0;
  keyResponses = 0;
  vi.setSystemTime(START + 10 * 60 * 1000 + 1_000);
  const results = await Promise.all(Array.from({ length: 6 }, () => getAuthedUser(request())));
  expect(results.map((result) => result.ok)).toEqual(Array(6).fill(true));
  expect(keyFetches).toBe(1);

  keyFetches = 0;
  keyResponses = 0;
  vi.setSystemTime(START + 19 * 60 * 1000);
  const ahead = await Promise.all(Array.from({ length: 3 }, () => getAuthedUser(request())));
  expect(ahead.map((result) => result.ok)).toEqual(Array(3).fill(true));
  await settle();
  // Refreshed ahead of expiry, once, without delaying those requests.
  expect(keyFetches).toBe(1);
});

// P-256 signatures are disallowed after 2027: the application has to accept the
// next algorithm before Auth signs with it, or every request answers 503.
it("accepts an ES384 session, and refuses one altered after signing", async () => {
  const { jwk, session } = await signedSession("ES384");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ keys: [jwk] })));
  const { getAuthedUser } = await import("./api-auth");
  const authenticate = (accessToken: string) => {
    const value = encodeURIComponent(JSON.stringify({ ...session, access_token: accessToken }));
    return getAuthedUser(new NextRequest("https://www.minddy.app/api/projects", {
      headers: { cookie: `sb-jwks-fixture-${fixture}-auth-token=${value}` },
    }));
  };

  expect((await authenticate(session.access_token)).ok).toBe(true);

  const [header, payload, signature] = session.access_token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  const altered = base64url(JSON.stringify({ ...claims, sub: "33333333-3333-4333-8333-333333333333" }));
  expect((await authenticate(`${header}.${altered}.${signature}`)).ok).toBe(false);
});
