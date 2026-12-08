import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  route: "minddy",
  runtime: vi.fn(),
  catalog: vi.fn(),
  conversationModels: vi.fn(),
  defaultReasoning: vi.fn(),
  providerReasoning: vi.fn(async (_provider: string, _tier: string): Promise<string | null> => null),
  defaultModel: vi.fn(async (_user: string, _provider: string): Promise<string | null> => null),
  accountReasoning: null as string | null,
  tiers: null as null | Record<string, { model: string | null; reasoningLevel: string | null }>,
  route_: vi.fn(),
}));

vi.mock("@/lib/server/assistant/model-preferences", () => ({
  getNumoProvider: vi.fn(async () => h.route),
  // The account's choice, the same on every tier (MIN-1097).
  getNumoProviderTiers: vi.fn(async (user: string, provider: string) => {
    if (h.tiers) return h.tiers;
    const preference = { model: await h.defaultModel(user, provider), reasoningLevel: h.accountReasoning };
    return { light: preference, standard: preference, complex: preference };
  }),
  numoModelIsInstanceDefined: (provider: string | null | undefined) => provider === "minddy",
}));
vi.mock("@/lib/server/ai-runtime", () => ({
  resolveAiRuntime: h.runtime,
  ManagedAiUnavailableError: class extends Error {},
}));
vi.mock("@/lib/server/agent/models-catalog", () => ({
  getAssistantModelsForUser: h.catalog,
  getOpenRouterConversationModels: h.conversationModels,
}));
vi.mock("@/lib/server/ai-router", () => ({ routeAutoTask: h.route_ }));
vi.mock("@/lib/server/assistant/reasoning", () => ({
  getAssistantReasoningLevel: h.defaultReasoning,
  getByokDefaultReasoningLevel: h.providerReasoning,
}));

const { ChosenProviderUnavailableError } = await import("@/lib/server/ai-provider-errors");
const { assertNumoChoiceAllowed, resolveNumoTurnConfiguration } = await import("./conversation-config");

const ADMIN_MODEL = "account-default";

beforeEach(() => {
  vi.clearAllMocks();
  h.route = "minddy";
  h.defaultModel.mockResolvedValue(null);
  h.accountReasoning = null;
  h.tiers = null;
  // Minddy Cloud runs on the platform key; a personal provider on its own key.
  h.runtime.mockImplementation(async (input: { modelOverride?: string | null; provider?: string | null; managedOnly?: boolean }) => {
    const provider = input.managedOnly ? "minddy" : input.provider ?? h.route;
    return {
      apiKey: "key",
      mode: provider === "minddy" ? "platform" as const : "byok" as const,
      provider: "openrouter" as const,
      baseUrl: "https://openrouter.ai/api/v1",
      model: input.modelOverride || ADMIN_MODEL,
      requestProfile: { outputTokenField: "max_tokens" as const },
    };
  });
  h.conversationModels.mockResolvedValue([
    { id: "chosen-model", name: "Chosen", reasoning: { efforts: ["low", "high"], mandatory: true } },
    { id: ADMIN_MODEL, name: "Default", reasoning: { efforts: ["low", "medium"], mandatory: false } },
  ]);
  h.catalog.mockImplementation(async () => ({ models: await h.conversationModels() }));
  h.defaultReasoning.mockResolvedValue("medium");
  h.providerReasoning.mockResolvedValue(null);
});

describe("Numo on the instance's provider (MIN-954)", () => {
  it("runs the administrator's model and reasoning, ignoring a choice stored on the conversation", async () => {
    const resolved = await resolveNumoTurnConfiguration({
      userId: "user", model: "chosen-model", reasoningLevel: "high",
    });
    expect(resolved).toMatchObject({
      modelLocked: true,
      model: ADMIN_MODEL,
      reasoningLevel: "medium",
      persistedModel: null,
      persistedReasoningLevel: null,
    });
    expect(h.runtime).toHaveBeenCalledWith(expect.objectContaining({ modelOverride: null }));
    // A personal default saved for Minddy Cloud before MIN-954 is not read.
    expect(h.defaultModel).not.toHaveBeenCalled();
  });

  it("also locks a conversation pinned to minddy while the account routes Numo elsewhere", async () => {
    h.route = "anthropic";
    await expect(resolveNumoTurnConfiguration({ userId: "user", provider: "minddy", model: "chosen-model" }))
      .resolves.toMatchObject({ modelLocked: true, model: ADMIN_MODEL, persistedProvider: "minddy" });
  });

  it("refuses a new model or level, and accepts clearing them", async () => {
    const resolved = await resolveNumoTurnConfiguration({ userId: "user" });
    expect(() => assertNumoChoiceAllowed(resolved, { model: "chosen-model" }))
      .toThrow(expect.objectContaining({ code: "model_locked", status: 422 }));
    expect(() => assertNumoChoiceAllowed(resolved, { reasoningLevel: "high" }))
      .toThrow(expect.objectContaining({ code: "model_locked" }));
    expect(() => assertNumoChoiceAllowed(resolved, { model: null, reasoningLevel: null })).not.toThrow();
  });

  it("keeps the documentation help on the managed provider", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", managedOnly: true }))
      .resolves.toMatchObject({ modelLocked: true, model: ADMIN_MODEL });
    expect(h.runtime).toHaveBeenCalledWith(expect.objectContaining({ managedOnly: true, applicationModelDefault: true }));
  });

  it("maps the administrator's reasoning onto the levels the model offers", async () => {
    h.runtime.mockResolvedValue({
      apiKey: "key", mode: "platform", provider: "openrouter", baseUrl: "", model: "z-ai/glm-5.3-flash",
      requestProfile: { outputTokenField: "max_tokens" },
    });
    h.conversationModels.mockResolvedValue([
      { id: "z-ai/glm-5.3-flash", reasoning: { efforts: ["max", "high", "low"], mandatory: true } },
    ]);
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ model: "z-ai/glm-5.3-flash", reasoningLevel: "low" });
    expect(h.catalog).not.toHaveBeenCalled();
  });
});

describe("Numo on a personal key", () => {
  beforeEach(() => { h.route = "openrouter"; });

  it("keeps an explicit model and validates it against the provider catalog", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: "chosen-model", reasoningLevel: "high" }))
      .resolves.toMatchObject({ modelLocked: false, model: "chosen-model", reasoningLevel: "high", persistedModel: "chosen-model" });
    const resolved = await resolveNumoTurnConfiguration({ userId: "user", model: "chosen-model" });
    expect(() => assertNumoChoiceAllowed(resolved, { model: "chosen-model" })).not.toThrow();
  });

  it("rejects an unavailable model instead of falling back to the default", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: "missing-model" }))
      .rejects.toMatchObject({ code: "model_unavailable", status: 422 });
  });

  it("runs Off at the lowest level of a model that must reason (MIN-826)", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: "chosen-model", reasoningLevel: "off" }))
      .resolves.toMatchObject({ model: "chosen-model", reasoningLevel: "low" });
  });

  it("rejects a level the model does not offer", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: ADMIN_MODEL, reasoningLevel: "high" }))
      .rejects.toMatchObject({ code: "reasoning_unsupported" });
  });

  it("inherits the provider's saved default without freezing it onto the conversation", async () => {
    h.defaultModel.mockResolvedValue("chosen-model");
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ model: "chosen-model", persistedModel: null });
    expect(h.defaultModel).toHaveBeenCalledWith("user", "openrouter");
  });

  it("lets an explicit conversation model override the saved default", async () => {
    h.defaultModel.mockResolvedValue(ADMIN_MODEL);
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: "chosen-model" }))
      .resolves.toMatchObject({ model: "chosen-model" });
  });

  it("runs the account's reasoning level instead of the instance's", async () => {
    h.accountReasoning = "low";
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ model: ADMIN_MODEL, reasoningLevel: "low", persistedReasoningLevel: null });
  });

  it("runs the administrator's level for a native key's tier before the instance's (MIN-1097)", async () => {
    h.route = "anthropic";
    const native = h.runtime.getMockImplementation()!;
    h.runtime.mockImplementation(async (input) => ({ ...(await native(input)), provider: "anthropic" as const }));
    h.providerReasoning.mockResolvedValue("low");
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ reasoningLevel: "low", persistedReasoningLevel: null });
    expect(h.providerReasoning).toHaveBeenCalledWith("anthropic", "standard");

    // The member's own level still wins.
    h.accountReasoning = "medium";
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ reasoningLevel: "medium" });
  });

  it("keeps the instance's level on an OpenRouter key, whatever a provider default says", async () => {
    h.providerReasoning.mockResolvedValue("low");
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ reasoningLevel: "medium" });
    expect(h.providerReasoning).not.toHaveBeenCalled();
  });

  it("places the account's level on the nearest one the model offers", async () => {
    // The default model offers low and medium, not high.
    h.accountReasoning = "high";
    await expect(resolveNumoTurnConfiguration({ userId: "user" }))
      .resolves.toMatchObject({ reasoningLevel: "medium" });
  });

  it("refuses a removed saved default instead of silently replacing it", async () => {
    h.defaultModel.mockResolvedValue("removed-model");
    await expect(resolveNumoTurnConfiguration({ userId: "user" })).rejects.toMatchObject({ code: "model_unavailable" });
  });

  it("runs a conversation's provider with that provider's saved model (MIN-826)", async () => {
    h.defaultModel.mockResolvedValue("chosen-model");
    const resolved = await resolveNumoTurnConfiguration({ userId: "user", provider: "anthropic" });
    expect(h.defaultModel).toHaveBeenCalledWith("user", "anthropic");
    expect(h.runtime).toHaveBeenCalledWith(expect.objectContaining({ provider: "anthropic", modelOverride: "chosen-model" }));
    expect(resolved).toMatchObject({ persistedProvider: "anthropic", model: "chosen-model" });
  });

  it("follows the instance when the personal route falls back to it", async () => {
    // The route's key no longer serves: the runtime pays with the platform key.
    h.runtime.mockImplementation(async (input: { modelOverride?: string | null }) => ({
      apiKey: "key", mode: "platform", provider: "openrouter", baseUrl: "",
      model: input.modelOverride || ADMIN_MODEL, requestProfile: { outputTokenField: "max_tokens" },
    }));
    await expect(resolveNumoTurnConfiguration({ userId: "user", model: "chosen-model", reasoningLevel: "high" }))
      .resolves.toMatchObject({ modelLocked: true, model: ADMIN_MODEL, reasoningLevel: "medium", persistedModel: null });
    expect(h.runtime).toHaveBeenLastCalledWith(expect.objectContaining({ modelOverride: null }));
  });

  it("reports a chosen provider whose key is gone instead of paying elsewhere", async () => {
    h.runtime.mockRejectedValue(new ChosenProviderUnavailableError("anthropic"));
    await expect(resolveNumoTurnConfiguration({ userId: "user", provider: "anthropic", model: "chosen-model" }))
      .rejects.toMatchObject({ code: "provider_unavailable" });
  });

  it("sorts the request and runs the account's model and level for its tier (MIN-1097)", async () => {
    h.route_.mockResolvedValue({ tier: "complex", routedBy: "model" });
    h.tiers = {
      light: { model: ADMIN_MODEL, reasoningLevel: "low" },
      standard: { model: ADMIN_MODEL, reasoningLevel: "medium" },
      complex: { model: "chosen-model", reasoningLevel: "high" },
    };
    h.runtime.mockImplementation(async (input: { modelOverride?: string | null; routing?: unknown }) => ({
      apiKey: "key", mode: "byok", provider: "openrouter", baseUrl: "",
      model: input.modelOverride || ADMIN_MODEL, requestProfile: { outputTokenField: "max_tokens" },
      routing: input.routing,
    }));
    const resolved = await resolveNumoTurnConfiguration({
      userId: "user", routing: { signals: { text: "Plan the next release", surface: "chat" } },
    });
    expect(h.route_).toHaveBeenCalled();
    expect(h.runtime).toHaveBeenCalledWith(expect.objectContaining({
      modelOverride: "chosen-model", routing: { tier: "complex", routedBy: "model" },
    }));
    expect(h.defaultReasoning).toHaveBeenCalledWith("complex");
    expect(resolved).toMatchObject({
      model: "chosen-model", reasoningLevel: "high", routing: { tier: "complex", routedBy: "model" },
    });
  });

  it("does not sort a request whose conversation pins a model", async () => {
    const resolved = await resolveNumoTurnConfiguration({
      userId: "user", model: "chosen-model", routing: { signals: { text: "Plan the next release", surface: "chat" } },
    });
    expect(h.route_).not.toHaveBeenCalled();
    expect(resolved.routing).toBeNull();
  });

  it("rejects an unknown provider", async () => {
    await expect(resolveNumoTurnConfiguration({ userId: "user", provider: "nope" }))
      .rejects.toMatchObject({ code: "invalid_provider" });
  });
});
