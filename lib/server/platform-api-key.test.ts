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
}));

vi.mock("@/lib/managed-services", () => ({
  sharedAiSource: () => h.source,
  managedAiKeyMode: () => h.keyMode,
}));
vi.mock("@/lib/platform-key", () => ({ readPlatformApiKey: () => h.key }));
vi.mock("@/lib/server/managed-ai-key", () => ({
  resolveUserAiKey: async (userId: string) => `sk-or-user-${userId}`,
  resolvePublicAiKey: async () => "sk-or-public",
}));

const { resolvePlatformApiKey, sharedPlatformApiKey } = await import("./platform-api-key");

beforeEach(() => {
  h.source = null;
  h.keyMode = "per_user";
  h.key = "sk-or-shared";
});

describe("resolvePlatformApiKey", () => {
  it("pays nothing on an instance without shared AI, even with a key in the environment", async () => {
    expect(await resolvePlatformApiKey("user-1")).toBeNull();
    expect(sharedPlatformApiKey()).toBeNull();
  });

  it("pays the instance AI with the administrator's key, for accounts only", async () => {
    h.source = "instance";
    h.keyMode = "shared";
    expect(await resolvePlatformApiKey("user-1")).toEqual({ apiKey: "sk-or-shared" });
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
});
