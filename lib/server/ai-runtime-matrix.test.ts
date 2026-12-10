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
