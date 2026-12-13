import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * Which key a shared-AI call pays with (MIN-761, MIN-860): the instance AI of
 * a self-hosted instance pays with the administrator's key for its accounts
 * only, while Minddy Cloud keeps its per-account keys.
 */
const h = vi.hoisted(() => ({
  source: null as "cloud_plan" | "instance" | null,
  keyMode: "per_user" as "per_user" | "shared",
  key: "sk-or-shared" as string | undefined,
  /** The credentials the AI tab stored (MIN-852), by provider. */
  stored: {} as Record<string, { apiKey: string; baseUrl: string }>,
  providers: ["openrouter"] as string[],
}));

vi.mock("@/lib/managed-services", () => ({
  sharedAiSource: () => h.source,
  sharedAiProviders: () => (h.source ? h.providers : []),
  managedAiKeyMode: () => h.keyMode,
}));
vi.mock("@/lib/platform-key", () => ({
  readPlatformApiKey: () => h.key,
}));
vi.mock("@/lib/server/instance-ai-credentials", () => ({
  instanceAiCredential: (provider: string) => h.stored[provider] ?? null,
}));
vi.mock("@/lib/server/managed-ai-key", () => ({
  resolveUserAiKey: async (userId: string) => `sk-or-user-${userId}`,
  resolvePublicAiKey: async () => "sk-or-public",
}));

const { resolvePlatformApiKey, sharedPlatformApiKey } = await import("./platform-api-key");

beforeEach(() => {
  h.source = null;
  h.keyMode = "per_user";
  h.key = "sk-or-shared";
  h.stored = { openrouter: { apiKey: "sk-or-shared", baseUrl: "https://openrouter.ai/api/v1" } };
  h.providers = ["openrouter"];
});

describe("resolvePlatformApiKey", () => {
  it("pays nothing on an instance without shared AI, even with a key in the environment", async () => {
    expect(await resolvePlatformApiKey("user-1")).toBeNull();
    expect(sharedPlatformApiKey()).toBeNull();
  });

  it("pays the instance AI with the administrator's key, for accounts only", async () => {
    h.source = "instance";
    h.keyMode = "shared";
    expect(await resolvePlatformApiKey("user-1"))
      .toEqual({ apiKey: "sk-or-shared", baseUrl: "https://openrouter.ai/api/v1" });
    // The public dictation demo and FAQ answers bill no account.
    expect(await resolvePlatformApiKey(null)).toBeNull();
    expect(sharedPlatformApiKey()).toBe("sk-or-shared");
  });

  it("keeps Minddy Cloud's per-account and public keys", async () => {
    h.source = "cloud_plan";
    expect(await resolvePlatformApiKey("user-1"))
      .toEqual({ apiKey: "sk-or-user-user-1", managedKeyOwner: "user-1" });
    expect(await resolvePlatformApiKey(null)).toEqual({ apiKey: "sk-or-public", managedKeyOwner: "public" });
  });

  it("pays each provider of the instance AI with its own key (MIN-852)", async () => {
    h.source = "instance";
    h.keyMode = "shared";
    h.providers = ["generic"];
    h.key = undefined;
    h.stored = { generic: { apiKey: "sk-local", baseUrl: "https://llm.example.com/v1" } };
    // A provider that takes an endpoint is called at the one the AI tab stored.
    expect(await resolvePlatformApiKey("user-1", "generic"))
      .toEqual({ apiKey: "sk-local", baseUrl: "https://llm.example.com/v1" });
    // OpenRouter-only callers (web search, decision models) get nothing.
    expect(await resolvePlatformApiKey("user-1")).toBeNull();
    expect(sharedPlatformApiKey()).toBeNull();
    expect(sharedPlatformApiKey("generic")).toBe("sk-local");
  });
});
