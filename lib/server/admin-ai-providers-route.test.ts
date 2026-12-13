import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * `/api/admin/ai-providers` (MIN-852): the instance AI's providers, added in
 * Administration → AI with the same checks as an account's own keys, stored
 * sealed in `app_config`, and read by the runtime from this process.
 */

const h = vi.hoisted(() => ({
  auth: vi.fn(),
  config: new Map<string, string>(),
  probe: vi.fn(),
  notify: vi.fn(),
  summarize: vi.fn(),
  publicUrl: vi.fn(),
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
  getAppConfigValues: vi.fn(async (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, h.config.get(key) ?? null]))),
  setAppConfigValue: vi.fn(async (key: string, value: string) => void h.config.set(key, value)),
  clearAppConfigValue: vi.fn(async (key: string) => void h.config.delete(key)),
}));
vi.mock("@/lib/server/agent/byok-validate", () => ({
  BYOK_PROBE_RETRY_AFTER_SECONDS: 60,
  probeByokKey: h.probe,
}));
vi.mock("@/lib/server/safe-fetch", () => ({ assertPublicHttpUrl: h.publicUrl }));
vi.mock("@/lib/server/instance-ai-key-check", () => ({
  summarizeInstanceAiProvider: h.summarize,
  rolesOnMissingProviders: async () => [],
}));
vi.mock("@/lib/server/agent/models-catalog", () => ({ clearPlatformModelCatalog: vi.fn() }));
vi.mock("@/lib/server/instance-variable-notify", () => ({ notifyInstanceConfigChange: h.notify }));
vi.mock("@/lib/server/after-safe", () => ({ afterOrNow: (run: () => Promise<void>) => void run() }));

const { GET, POST, DELETE } = await import("@/app/api/admin/ai-providers/route");
const credentials = await import("@/lib/server/instance-ai-credentials");

const now = Math.floor(Date.now() / 1000);
const freshClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 60 }] };
const staleClaims = { aal: "aal2", amr: [{ method: "totp", timestamp: now - 3600 }] };
const user = { id: "admin-1", email: "ops@example.test", app_metadata: {} };
const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/admin/ai-providers", { method: "POST", body: JSON.stringify(body) }));
const remove = (provider: string) =>
  DELETE(new NextRequest(`http://localhost/api/admin/ai-providers?provider=${provider}`, { method: "DELETE" }));
const list = async () => (await (await GET(new NextRequest("http://localhost/api/admin/ai-providers"))).json()) as {
  providers: Array<{ provider: string; key_prefix: string; source: string; base_url: string | null }>;
};

beforeEach(async () => {
  vi.clearAllMocks();
  h.config.clear();
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  // Built at runtime so the secret scan does not read a fixture as a key.
  vi.stubEnv("AI_KEY_ENCRYPTION_SECRET", "s".repeat(64));
  vi.stubEnv("OPENROUTER_API_KEY", "");
  h.auth.mockResolvedValue({ ok: true, user, claims: freshClaims });
  h.probe.mockResolvedValue("valid");
  h.publicUrl.mockResolvedValue(undefined);
  h.summarize.mockResolvedValue({ provider: "anthropic", models: {}, needsOtherKey: [] });
  await credentials.hydrateInstanceAiCredentials();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/admin/ai-providers", () => {
  it("checks a key with its provider, then stores it sealed and serves it to the runtime", async () => {
    const response = await post({ provider: "anthropic", key: "sk-ant-api03-instance-key" });
    expect(response.status).toBe(200);
    expect(h.probe).toHaveBeenCalledWith(expect.objectContaining({
      provider: "anthropic", apiKey: "sk-ant-api03-instance-key", rateLimitKey: "admin:admin-1",
    }));
    const stored = h.config.get("instance_ai_provider:anthropic")!;
    expect(stored).not.toContain("sk-ant-api03-instance-key");
    expect(credentials.instanceAiCredential("anthropic")).toEqual({
      apiKey: "sk-ant-api03-instance-key", baseUrl: "https://api.anthropic.com/v1",
    });
    expect(process.env.MINDDY_INSTANCE_AI_PROVIDERS).toBe("anthropic");
    expect(h.notify).toHaveBeenCalledWith("admin-1");
    const body = await response.json();
    expect(JSON.stringify(body)).not.toContain("instance-key");
    expect(body.providers).toEqual([expect.objectContaining({ provider: "anthropic", key_prefix: "sk-ant-api03…", source: "app" })]);
  });

  it("stores nothing for a key the provider refuses", async () => {
    h.probe.mockResolvedValue("invalid");
    const response = await post({ provider: "openai", key: "sk-dead" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "aiKeyRejected" });
    expect(h.config.size).toBe(0);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it("holds a generic endpoint to the public-address guard", async () => {
    h.publicUrl.mockRejectedValue(new Error("private address"));
    expect((await post({ provider: "generic", key: "sk-local", base_url: "http://192.168.1.50:8000/v1" })).status).toBe(400);
    h.publicUrl.mockResolvedValue(undefined);
    expect((await post({ provider: "generic", key: "sk-local", base_url: "https://llm.example.com/v1/" })).status).toBe(200);
    expect(credentials.instanceAiCredential("generic")).toEqual({ apiKey: "sk-local", baseUrl: "https://llm.example.com/v1" });
  });

  it("refuses a provider an account could not connect", async () => {
    expect((await post({ provider: "lmstudio", key: "x" })).status).toBe(400);
  });

  it("asks for a recent second factor", async () => {
    h.auth.mockResolvedValue({ ok: true, user, claims: staleClaims });
    const response = await post({ provider: "openai", key: "sk-new" });
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: "reauth_required" });
    expect(h.probe).not.toHaveBeenCalled();
  });

  it("does not exist on minddy Cloud", async () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    expect((await post({ provider: "openai", key: "sk-new" })).status).toBe(404);
  });
});

describe("the providers of the instance AI", () => {
  it("lists the environment file's OpenRouter key, and lets a saved one replace it", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-v1-from-the-file");
    expect((await list()).providers).toEqual([expect.objectContaining({ provider: "openrouter", source: "file" })]);
    expect(credentials.instanceAiCredential("openrouter")?.apiKey).toBe("sk-or-v1-from-the-file");
    const tabKey = ["sk", "or", "tab"].join("-");
    await post({ provider: "openrouter", key: tabKey });
    expect(credentials.instanceAiCredential("openrouter")?.apiKey).toBe(tabKey);
    expect((await remove("openrouter")).status).toBe(200);
    expect(credentials.instanceAiCredential("openrouter")?.apiKey).toBe("sk-or-v1-from-the-file");
  });

  it("reads the OpenRouter key an administrator set in the Instance tab before the AI tab", async () => {
    h.config.set("instance_variable:OPENROUTER_API_KEY", "sk-or-v1-legacy-override");
    await credentials.hydrateInstanceAiCredentials();
    expect(credentials.instanceAiCredential("openrouter")?.apiKey).toBe("sk-or-v1-legacy-override");
    // Saving or removing OpenRouter in the AI tab retires that row.
    await remove("openrouter");
    expect(h.config.has("instance_variable:OPENROUTER_API_KEY")).toBe(false);
    expect(credentials.instanceAiCredential("openrouter")).toBeNull();
  });

  it("removes a provider", async () => {
    await post({ provider: "google", key: "AIza-instance" });
    expect((await remove("google")).status).toBe(200);
    expect(credentials.instanceAiCredential("google")).toBeNull();
    expect(process.env.MINDDY_INSTANCE_AI_PROVIDERS).toBeUndefined();
  });
});
