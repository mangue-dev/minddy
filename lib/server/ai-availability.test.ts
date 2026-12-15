import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * Whether an account has AI (MIN-851), on an in-memory database: decided per
 * account from its own routed keys, or for everyone by the plan's managed AI
 * on minddy Cloud.
 */

type Row = Record<string, unknown>;
const h = vi.hoisted(() => ({
  tables: { user_ai_keys: [] as Row[], user_ai_usage_routes: [] as Row[] } as Record<string, Row[]>,
  managed: false,
  instance: false,
  instanceRoles: ["llm", "embedding", "transcription"] as string[],
  plans: {} as Record<string, { aiAccess: boolean } | Error>,
  // Accounts whose routed key cannot name a model (a generic endpoint without one).
  noModel: new Set<string>(),
}));

function table(name: string) {
  const filters: Array<[string, unknown]> = [];
  const rows = () => (h.tables[name] ?? []).filter((row) =>
    filters.every(([key, value]) => row[key] === value));
  const query = {
    select: () => query,
    eq: (key: string, value: unknown) => { filters.push([key, value]); return query; },
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(resolve),
  };
  return query;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ from: table }) }));
vi.mock("@/lib/managed-services", () => {
  const sharedAiSource = () => (h.instance ? "instance" : h.managed ? "cloud_plan" : null);
  return {
    isManagedAiEnabled: () => h.managed,
    sharedAiSource,
    sharedAiRoles: () => (h.instance ? h.instanceRoles : h.managed ? ["llm", "embedding", "transcription"] : []),
    isSharedAiEnabled: () => sharedAiSource() !== null,
  };
});
vi.mock("@/lib/server/instance-usage-plans", () => ({
  effectiveInstanceUsagePlan: async (userId: string) => {
    const plan = h.plans[userId];
    if (plan instanceof Error) throw plan;
    return plan ?? null;
  },
}));
vi.mock("@/lib/server/byok-usage", () => ({
  usesByokForSurface: async (userId: string) => !h.noModel.has(userId),
}));
vi.mock("@/lib/server/ai-runtime", () => ({
  ManagedAiUnavailableError: class ManagedAiUnavailableError extends Error {},
}));

const { aiAvailabilityFor, assertAiAvailable, hasAi } = await import("./ai-availability");

const key = (userId: string, provider: string, extra: Row = {}): Row => ({
  id: `${userId}-${provider}`, user_id: userId, provider, validated_at: "2026-10-01T00:00:00Z", ...extra,
});
const route = (userId: string, usageKey: string, provider: string): Row => ({
  user_id: userId, usage_key: usageKey, ai_key_id: `${userId}-${provider}`,
});

beforeEach(() => {
  h.managed = false;
  h.instance = false;
  h.instanceRoles = ["llm", "embedding", "transcription"];
  h.plans = {};
  h.noModel = new Set();
  h.tables = {
    // Alice has her own Anthropic key for the LLM; Bob, on the same instance, has none.
    user_ai_keys: [key("alice", "anthropic")],
    user_ai_usage_routes: [route("alice", "assistant_model", "anthropic")],
  };
});

describe("aiAvailabilityFor", () => {
  it("gives AI to the account with its own key, and only to it", async () => {
    expect(await aiAvailabilityFor("alice")).toBe("own_key");
    expect(await aiAvailabilityFor("bob")).toBe("none");
    await expect(assertAiAvailable("bob")).rejects.toThrow();
    await expect(assertAiAvailable("alice")).resolves.toBeUndefined();
  });

  it("answers per role: an LLM key does not transcribe", async () => {
    expect(await hasAi("alice", "transcription")).toBe(false);
    h.tables.user_ai_keys!.push(key("alice", "openai"));
    h.tables.user_ai_usage_routes!.push(route("alice", "transcription_model", "openai"));
    expect(await hasAi("alice", "transcription")).toBe(true);
  });

  it("does not count a key that was never validated or is not routed", async () => {
    h.tables.user_ai_keys = [key("alice", "anthropic", { validated_at: null })];
    expect(await aiAvailabilityFor("alice")).toBe("none");
    h.tables.user_ai_keys = [key("alice", "anthropic")];
    h.tables.user_ai_usage_routes = [];
    expect(await aiAvailabilityFor("alice")).toBe("none");
  });

  it("does not count a routed key that names no model for the role", async () => {
    h.tables.user_ai_keys = [key("alice", "generic")];
    h.tables.user_ai_usage_routes = [route("alice", "assistant_model", "generic")];
    h.noModel.add("alice");
    expect(await aiAvailabilityFor("alice")).toBe("none");
    h.noModel.clear();
    expect(await aiAvailabilityFor("alice")).toBe("own_key");
  });

  it("gives every account AI when the administrator shares an instance AI (MIN-860)", async () => {
    h.instance = true;
    expect(await aiAvailabilityFor("bob")).toBe("instance");
    expect(await aiAvailabilityFor("alice", "transcription")).toBe("instance");
    await expect(assertAiAvailable("bob")).resolves.toBeUndefined();
  });

  it("counts the instance AI only for the roles its providers run (MIN-1182)", async () => {
    h.instance = true;
    h.instanceRoles = ["llm"];
    expect(await aiAvailabilityFor("bob")).toBe("instance");
    expect(await aiAvailabilityFor("bob", "transcription")).toBe("none");
    expect(await aiAvailabilityFor("bob", "embedding")).toBe("none");
    // An account's own key still serves what the instance AI does not.
    h.tables.user_ai_keys!.push(key("alice", "openai"));
    h.tables.user_ai_usage_routes!.push(route("alice", "transcription_model", "openai"));
    expect(await aiAvailabilityFor("alice", "transcription")).toBe("own_key");
  });

  it("takes the instance AI from an account whose usage plan gives no access (MIN-864)", async () => {
    h.instance = true;
    h.plans = { alice: { aiAccess: false }, bob: { aiAccess: false } };
    // Alice keeps her own key; Bob has nothing left.
    expect(await aiAvailabilityFor("alice")).toBe("own_key");
    expect(await aiAvailabilityFor("bob")).toBe("none");
    h.plans = { bob: { aiAccess: true } };
    expect(await aiAvailabilityFor("bob")).toBe("instance");
  });

  it("keeps the instance AI when the usage plan cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.instance = true;
    h.plans = { bob: new Error("database down") };
    expect(await aiAvailabilityFor("bob")).toBe("instance");
  });

  it("gives every account AI on minddy Cloud's plan", async () => {
    h.managed = true;
    expect(await aiAvailabilityFor("bob")).toBe("plan");
    expect(await aiAvailabilityFor("alice")).toBe("plan");
  });
});
