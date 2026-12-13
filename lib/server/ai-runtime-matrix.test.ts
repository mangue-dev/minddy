import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const config = new Map<string, string>();
const getUserByok = vi.fn();
const getUserByokForProvider = vi.fn();
const numoDefaults = new Map<string, string>();

vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: vi.fn(async (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, config.get(key) ?? null])),
  ),
}));
vi.mock("@/lib/server/agent/model", () => ({ getUserByok, getUserByokForProvider }));
vi.mock("@/lib/server/assistant/model-preferences", () => ({
  getNumoDefaultModel: vi.fn(async (_userId: string, provider: string, tier: string) =>
    numoDefaults.get(`${provider}:${tier}`) ?? null),
}));
vi.mock("@/lib/server/managed-ai-key", () => ({
  resolveUserAiKey: vi.fn(async (userId: string) => `account-key-${userId}`),
  resolvePublicAiKey: vi.fn(async () => "public-key"),
  discardManagedAiKey: vi.fn(async () => {}),
}));
vi.mock("@/lib/server/ai-consent", () => ({ assertAiAllowedInBackground: vi.fn(async () => {}) }));

const { resolveAiRuntime } = await import("@/lib/server/ai-runtime");
const { resolveByokFeatureDefaultModel } = await import("@/lib/server/model-defaults");
const { AGENT_PROVIDERS } = await import("@/lib/agent-providers");
const { encryptUserAiKey } = await import("@/lib/server/agent/byok-credentials");
const { hydrateInstanceAiCredentials } = await import("@/lib/server/instance-ai-credentials");

const PROVIDERS = AGENT_PROVIDERS.map((provider) => provider.id);
const { BYOK_MODEL_KEYS: MODEL_KEYS } = await import("@/lib/ai-surfaces");
const TIERS = ["light", "standard", "complex", undefined] as const;

/** Only the conversational call type is routed by tier; the others run their own. */
function tiersOf(modelKey: string) {
  return modelKey === "assistant_model" ? TIERS : ([undefined] as const);
}
const OPTIONS = {
  none: {},
  override: { modelOverride: "override-model" },
  applicationDefault: { applicationModelDefault: true },
  managedOnly: { managedOnly: true },
  catalogOnly: { catalogOnly: true },
} as const;

function byokFor(provider: string) {
  return {
    provider,
    apiKey: `${provider}-key`,
    baseUrl: `https://${provider}.example.test/v1`,
    featureModels: { assistant_model: "account-assistant", transcription_model: "account-stt" },
  };
}

async function outcome(run: () => Promise<unknown>): Promise<string> {
  try {
    const runtime = (await run()) as { mode: string; provider: string; model: string; routing?: { tier: string } };
    return `${runtime.mode}/${runtime.provider}/${runtime.model}${runtime.routing ? `@${runtime.routing.tier}` : ""}`;
  } catch (err) {
    return `throws ${(err as Error).name}`;
  }
}

describe("resolveAiRuntime matrix", () => {
  beforeEach(() => {
    config.clear();
    numoDefaults.clear();
    getUserByok.mockReset();
    getUserByokForProvider.mockReset();
    process.env.MINDDY_EDITION = "cloud";
    process.env.OPENROUTER_API_KEY = "platform-key";
    process.env.MINDDY_MANAGED_AI = "1";
  });

  it.each(["unset", "configured"] as const)("keeps provider x call type x tier x option (%s config)", async (state) => {
    if (state === "configured") {
      config.set("llm_model_light", "platform/light");
      config.set("llm_model_standard", "platform/standard");
      config.set("llm_model_complex", "platform/complex");
      config.set("issue_embedding_model", "platform/embed");
      config.set("transcription_model", "platform/stt");
      config.set("byok_default_openai_llm_model_complex", "openai-admin-complex");
      config.set("byok_default_google_transcription_model", "google-admin-stt");
      numoDefaults.set("anthropic:light", "account-light");
    }
    const lines: string[] = [];
    for (const provider of [null, ...PROVIDERS]) {
      for (const modelKey of MODEL_KEYS) {
        for (const tier of tiersOf(modelKey)) {
          for (const [name, option] of Object.entries(OPTIONS)) {
            getUserByok.mockResolvedValue(provider ? byokFor(provider) : null);
            const label = `${provider ?? "no-byok"} ${modelKey} ${tier ?? "-"} ${name}`;
            lines.push(`${label} => ${await outcome(() =>
              resolveAiRuntime({
                userId: "u1",
                modelKey,
                ...option,
                routing: tier && modelKey === "assistant_model" ? { tier, routedBy: "model" } : undefined,
              }))}`);
          }
        }
      }
    }
    await expect(lines.join("\n") + "\n").toMatchFileSnapshot(`./__snapshots__/ai-runtime-matrix-${state}.txt`);
  });

  it("keeps an explicitly chosen provider", async () => {
    const lines: string[] = [];
    for (const provider of [...PROVIDERS, "minddy"] as const) {
      for (const stored of [null, byokFor(provider === "minddy" ? "openai" : provider)]) {
        getUserByokForProvider.mockResolvedValue(stored);
        lines.push(`${provider} ${stored ? "stored" : "missing"} => ${await outcome(() =>
          resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", provider }))}`);
      }
    }
    await expect(lines.join("\n") + "\n").toMatchFileSnapshot("./__snapshots__/ai-runtime-chosen-provider.txt");
  });

  it("keeps the displayable default of every provider and call type", async () => {
    config.set("byok_default_openai_llm_model_complex", "openai-admin-complex");
    config.set("assistant_model", "x");
    const lines: string[] = [];
    for (const provider of PROVIDERS) {
      for (const modelKey of MODEL_KEYS) {
        for (const tier of tiersOf(modelKey)) {
          lines.push(`${provider} ${modelKey} ${tier ?? "-"} => ${await resolveByokFeatureDefaultModel(provider, modelKey, tier)}`);
        }
      }
    }
    await expect(lines.join("\n") + "\n").toMatchFileSnapshot("./__snapshots__/ai-runtime-feature-defaults.txt");
  });
});

describe("the instance AI on its providers (MIN-852)", () => {
  /** Adds a provider the way Administration → AI stores it. */
  async function addProvider(provider: string, key: string, baseUrl: string | null = null) {
    config.set(`instance_ai_provider:${provider}`, JSON.stringify({
      key_encrypted: encryptUserAiKey(key), base_url: baseUrl, validated_at: null, updated_at: "2026-12-13T00:00:00Z",
    }));
    await hydrateInstanceAiCredentials();
  }

  beforeEach(async () => {
    config.clear();
    getUserByok.mockReset().mockResolvedValue(null);
    getUserByokForProvider.mockReset().mockResolvedValue(null);
    process.env.MINDDY_EDITION = "self-hosted";
    // Built at runtime so the secret scan does not read a fixture as a key.
    process.env.AI_KEY_ENCRYPTION_SECRET = "s".repeat(64);
    delete process.env.MINDDY_MANAGED_AI;
    delete process.env.OPENROUTER_API_KEY;
    await hydrateInstanceAiCredentials();
  });

  it("runs every call on a native provider's own endpoint and models when it is the only one", async () => {
    await addProvider("anthropic", "instance-anthropic-key");
    const runtime = await resolveAiRuntime({ userId: "member", modelKey: "smart_fill_model" });
    expect(runtime).toMatchObject({ mode: "platform", provider: "anthropic", apiKey: "instance-anthropic-key" });
    expect(runtime.model).not.toContain("/");
    expect(runtime.baseUrl).toContain("api.anthropic.com");
    // Anthropic serves no embeddings: that role has no provider here.
    await expect(resolveAiRuntime({ userId: "member", modelKey: "issue_embedding_model" })).rejects.toThrow();
  });

  it("calls a generic provider at the endpoint the AI tab stored", async () => {
    await addProvider("generic", "instance-local-key", "https://llm.example.com/v1");
    config.set("llm_provider", "generic");
    config.set("llm_model_light", "qwen-4");
    await expect(resolveAiRuntime({ userId: "member", modelKey: "smart_fill_model" })).resolves
      .toMatchObject({ provider: "generic", apiKey: "instance-local-key", baseUrl: "https://llm.example.com/v1", model: "qwen-4" });
  });

  it("keeps OpenRouter by default with several providers, and runs the language models on the one chosen", async () => {
    process.env.OPENROUTER_API_KEY = "instance-openrouter-key";
    await addProvider("openai", "instance-openai-key");
    await expect(resolveAiRuntime({ userId: "member", modelKey: "smart_fill_model" }))
      .resolves.toMatchObject({ provider: "openrouter", apiKey: "instance-openrouter-key" });

    config.set("llm_provider", "openai");
    config.set("llm_model_light", "gpt-5.2-mini");
    await expect(resolveAiRuntime({ userId: "member", modelKey: "smart_fill_model" }))
      .resolves.toMatchObject({ provider: "openai", apiKey: "instance-openai-key", model: "gpt-5.2-mini" });
    // The three tiers share the provider: the complex tier falls on OpenAI's default.
    const complex = await resolveAiRuntime({ userId: "member", modelKey: "assistant_model", routing: { tier: "complex", routedBy: "model" } });
    expect(complex.provider).toBe("openai");
    expect(complex.model).not.toContain("/");
  });

  it("runs a conversation's model on the provider of the language models", async () => {
    process.env.OPENROUTER_API_KEY = "instance-openrouter-key";
    await addProvider("openai", "instance-openai-key");
    await expect(resolveAiRuntime({ userId: "member", modelKey: "assistant_model", modelOverride: "anthropic/claude-haiku-5.5" }))
      .resolves.toMatchObject({ provider: "openrouter", model: "anthropic/claude-haiku-5.5" });
    config.set("llm_provider", "openai");
    await expect(resolveAiRuntime({ userId: "member", modelKey: "assistant_model", modelOverride: "gpt-5.2" }))
      .resolves.toMatchObject({ provider: "openai", model: "gpt-5.2" });
  });
});
