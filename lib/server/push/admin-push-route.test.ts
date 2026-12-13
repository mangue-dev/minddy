import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * `/api/admin/push` (MIN-856): the Web Push row of Administration → Instance.
 * It reports where the VAPID pair comes from without ever returning a key,
 * and regenerates the instance's own pair behind a fresh second factor.
 */

const h = vi.hoisted(() => ({
  auth: vi.fn(),
  config: new Map<string, string>(),
  notify: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/server/admin", async () => {
  const { hasFreshAal2Verification } = await vi.importActual<typeof import("@/lib/server/reauth")>("@/lib/server/reauth");
  return {
    getAuthedAdmin: (request: unknown) => h.auth(request),
    hasFreshAdminFactor: (claims: Record<string, unknown>) => hasFreshAal2Verification(claims),
  };
});
vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValue: vi.fn(async (key: string) => h.config.get(key) ?? null),
  insertAppConfigValueIfAbsent: vi.fn(async (key: string, value: string) => {
    if (!h.config.has(key)) h.config.set(key, value);
  }),
  setAppConfigValue: vi.fn(async (key: string, value: string) => void h.config.set(key, value)),
}));
vi.mock("@/lib/server/instance-variable-notify", () => ({ notifyInstanceConfigChange: h.notify }));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: (run: () => Promise<void>) => void run() }));

const { GET, POST } = await import("@/app/api/admin/push/route");
const { hydrateInstanceVapid, instanceVapidPair } = await import("@/lib/server/push/instance-vapid");

const now = Math.floor(Date.now() / 1000);
const freshClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 60 }] };
const staleClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 3600 }] };
const user = { id: "admin-1", email: "ops@example.test", app_metadata: {} };
const get = () => GET(new NextRequest("http://localhost/api/admin/push"));
const regenerate = () =>
  POST(new NextRequest("http://localhost/api/admin/push", {
    method: "POST",
    body: JSON.stringify({ action: "regenerate" }),
  }));

beforeEach(async () => {
  vi.clearAllMocks();
  h.config.clear();
  delete (globalThis as Record<symbol, unknown>)[Symbol.for("minddy.instanceVapid")];
  delete process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY;
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  vi.stubEnv("MINDDY_PUBLIC_APP_URL", "https://minddy.example.test");
  vi.stubEnv("MINDDY_PUBLIC_VAPID_PUBLIC_KEY", "");
  vi.stubEnv("VAPID_PRIVATE_KEY", "");
  vi.stubEnv("VAPID_SUBJECT", "");
  h.auth.mockResolvedValue({ ok: true, user, claims: freshClaims });
  await hydrateInstanceVapid();
});

afterEach(() => {
  vi.unstubAllEnvs();
  delete process.env.MINDDY_INSTANCE_VAPID_PUBLIC_KEY;
});

describe("/api/admin/push", () => {
  it("reports the instance's own pair without returning a key", async () => {
    const response = await get();
    const body = await response.json();

    expect(body).toMatchObject({
      source: "instance",
      ready: true,
      subject: "https://minddy.example.test",
      subjectSource: "address",
      canRegenerate: true,
    });
    const text = JSON.stringify(body);
    expect(text).not.toContain(instanceVapidPair()!.privateKey);
    expect(text).not.toContain(instanceVapidPair()!.publicKey);
  });

  it("says why browsers get nothing without HTTPS", async () => {
    vi.stubEnv("MINDDY_PUBLIC_APP_URL", "http://192.168.1.50:3000");
    expect(await (await get()).json()).toMatchObject({ ready: false, subjectProblem: "needs_https" });
  });

  it("is not offered on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    expect((await get()).status).toBe(404);
    expect((await regenerate()).status).toBe(404);
  });

  it("regenerates the pair and tells the other administrators", async () => {
    const before = instanceVapidPair()!.publicKey;
    const response = await regenerate();

    expect(response.status).toBe(200);
    expect(instanceVapidPair()!.publicKey).not.toBe(before);
    expect(h.notify).toHaveBeenCalledWith("admin-1");
  });

  it("asks for a fresh second factor before regenerating", async () => {
    h.auth.mockResolvedValue({ ok: true, user, claims: staleClaims });
    const before = instanceVapidPair()!.publicKey;
    const response = await regenerate();

    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("reauth_required");
    expect(instanceVapidPair()!.publicKey).toBe(before);
  });

  it("refuses to regenerate the environment file's pair", async () => {
    vi.stubEnv("MINDDY_PUBLIC_VAPID_PUBLIC_KEY", "file-public");
    vi.stubEnv("VAPID_PRIVATE_KEY", "file-private");
    const response = await regenerate();

    expect(response.status).toBe(409);
    expect((await response.json()).code).toBe("file_keys");
    expect(await (await get()).json()).toMatchObject({ source: "file", canRegenerate: false });
  });
});
