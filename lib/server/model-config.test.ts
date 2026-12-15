import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanLimitError } from "@/lib/server/plan-limit-error";

/**
 * Resolving a template setting and collapsing its routing shortcut
 * (MIN-263).
 *
 * What matters: a shortcut is a COMFORT setting. If he does not find
 * provider, the call must restart on the bare model — never turn off the
 * functionality. And without a shortcut, nothing has to be replayed: the fallback is not
 * not a generic retry, it would charge twice for each network outage.
 */

const { config } = vi.hoisted(() => ({ config: new Map<string, string | null>() }));

vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: async (keys: string[]) =>
    Object.fromEntries(keys.map((k) => [k, config.get(k) ?? null])),
}));

const {
  fetchOpenRouterWithSuffixFallback,
  modelConfigKeys,
  resolveConfiguredModel,
  resolveFromValues,
  withModelSuffixFallback,
} = await import("./model-config");
const { aiModelFallback } = await import("@/lib/ai-model-config");

beforeEach(() => {
  config.clear();
  vi.restoreAllMocks();
});

describe("resolveConfiguredModel", () => {
  it("falls back to the tier's registry default when nothing is set", async () => {
    expect((await resolveConfiguredModel("smart_fill_model")).model).toBe(aiModelFallback("llm_model_light"));
    expect((await resolveConfiguredModel("brief_model")).model).toBe(aiModelFallback("llm_model_complex"));
  });

  it("ignores a routing shortcut row: the dashboard no longer sets one (MIN-954)", async () => {
    config.set("llm_model_light", "openai/gpt-5-mini");
    config.set("llm_model_light_suffix", "nitro");
    expect((await resolveConfiguredModel("smart_fill_model")).model).toBe("openai/gpt-5-mini");
  });

  it("sends an id typed with its shortcut as is", async () => {
    config.set("llm_model_standard", "openai/gpt-5-mini:floor");
    expect((await resolveConfiguredModel("assistant_model")).model).toBe("openai/gpt-5-mini:floor");
  });
});

describe("one model per task tier (MIN-954, MIN-1097)", () => {
  it("runs every text task on its tier's model, ignoring its own former row", async () => {
    config.set("llm_model_light", "anthropic/claude-haiku-5.5");
    config.set("llm_model_standard", "anthropic/claude-sonnet-5.5");
    config.set("smart_fill_model", "openai/gpt-5-mini");
    config.set("merge_message_model", "z-ai/glm-5.3");
    for (const key of ["smart_fill_model", "conversation_title_model", "dictate_model", "merge_message_model"]) {
      expect((await resolveConfiguredModel(key)).model).toBe("anthropic/claude-haiku-5.5");
    }
    expect((await resolveConfiguredModel("faq_ask_model")).model).toBe("anthropic/claude-sonnet-5.5");
  });

  it("runs the tier the router chose rather than the call type's own", async () => {
    config.set("llm_model_light", "anthropic/claude-haiku-5.5");
    config.set("llm_model_complex", "anthropic/claude-opus-5.5");
    expect((await resolveConfiguredModel("assistant_model", "complex")).model).toBe("anthropic/claude-opus-5.5");
    expect((await resolveConfiguredModel("assistant_model", "light")).model).toBe("anthropic/claude-haiku-5.5");
  });

  it("serves issue and feedback embeddings from one model", async () => {
    config.set("issue_embedding_model", "google/gemini-embedding-001");
    config.set("feedback_embedding_model", "openai/text-embedding-3-small");
    expect((await resolveConfiguredModel("feedback_embedding_model")).model).toBe("google/gemini-embedding-001");
  });

  it("reads a tier's row and its retired rows in one batch", () => {
    expect(modelConfigKeys("smart_fill_model").slice(0, 3)).toEqual(["llm_model_light", "assistant_model", "category_assistant_model"]);
    expect(modelConfigKeys("faq_ask_model")[0]).toBe("llm_model_standard");
    expect(modelConfigKeys("transcription_model")[0]).toBe("transcription_model");
    // The same batch reads the role's provider and each provider's default (MIN-852).
    expect(modelConfigKeys("smart_fill_model")).toEqual(expect.arrayContaining([
      "llm_provider",
      "byok_default_openai_llm_model_light",
    ]));
    expect(modelConfigKeys("transcription_model")).toContain("transcription_model_provider");
    expect(modelConfigKeys("jev_model")).toEqual(["jev_model"]);
  });

  it("keeps the former single model on the light tier while that tier is unset", async () => {
    config.set("category_assistant_model", "openai/gpt-5-mini");
    expect((await resolveConfiguredModel("home_brief_model")).model).toBe("openai/gpt-5-mini");
    config.set("assistant_model", "anthropic/claude-haiku-5");
    expect((await resolveConfiguredModel("home_brief_model")).model).toBe("anthropic/claude-haiku-5");
    config.set("llm_model_light", "anthropic/claude-haiku-5.5");
    expect((await resolveConfiguredModel("home_brief_model")).model).toBe("anthropic/claude-haiku-5.5");
    // The other tiers never inherit it: they start on their own defaults.
    expect((await resolveConfiguredModel("brief_model")).model).toBe(aiModelFallback("llm_model_complex"));
  });

  it("keeps the decision model apart from the language models", async () => {
    config.set("llm_model_light", "openai/gpt-5-mini");
    expect((await resolveConfiguredModel("jev_model")).model).toBe(aiModelFallback("jev_model"));
  });
});

describe("withModelSuffixFallback", () => {
  it("n'appelle qu'une fois quand ça marche", async () => {
    const run = vi.fn(async (m: string) => m);
    expect(await withModelSuffixFallback("openai/gpt-5:nitro", run)).toBe("openai/gpt-5:nitro");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("rejoue sur le modèle nu après une exception", async () => {
    const run = vi.fn(async (m: string) => {
      if (m.includes(":")) throw new Error("no endpoints");
      return "ok";
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await withModelSuffixFallback("openai/gpt-5:exacto", run)).toBe("ok");
    expect(run).toHaveBeenNthCalledWith(1, "openai/gpt-5:exacto");
    expect(run).toHaveBeenNthCalledWith(2, "openai/gpt-5");
  });

  it("rejoue aussi sur une valeur d'échec convenue (`ok`)", async () => {
    // `forcedToolCall` does not raise: it returns `null`. Without `ok`, this failure
    // would be seen as a success and the withdrawal would never go away.
    const run = vi.fn(async (m: string) => (m.includes(":") ? null : { fine: true }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = await withModelSuffixFallback("openai/gpt-5:nitro", run, {
      ok: (v) => v !== null,
    });
    expect(out).toEqual({ fine: true });
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("ne rejoue JAMAIS un modèle nu", async () => {
    const run = vi.fn(async () => {
      throw new Error("network down");
    });
    await expect(withModelSuffixFallback("openai/gpt-5", run)).rejects.toThrow("network down");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("ne rejoue pas une VARIANTE de modèle sur la variante payante", async () => {
    // `…:free` is not a routing shortcut: playing again without it is
    // change model and start paying, silently.
    const run = vi.fn(async () => {
      throw new Error("rate limited");
    });
    await expect(withModelSuffixFallback("qwen/qwen3-coder:free", run)).rejects.toThrow(
      "rate limited",
    );
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("rend le second échec plutôt que d'insister", async () => {
    const run = vi.fn(async () => null);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await withModelSuffixFallback("openai/gpt-5:floor", run, { ok: (v) => v !== null }),
    ).toBeNull();
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe("fetchOpenRouterWithSuffixFallback", () => {
  const URL_ = "https://openrouter.ai/api/v1/chat/completions";

  /** Minimal request body — only the template changes between two tries. */
  const request = (model: string) => ({ method: "POST", body: JSON.stringify({ model }) });

  function stubFetch(handler: (model: string) => { ok: boolean; status: number }) {
    return vi.spyOn(globalThis, "fetch").mockImplementation((async (
      _url: string,
      init: { body: string },
    ) => {
      const { model } = JSON.parse(init.body) as { model: string };
      return handler(model) as unknown as Response;
    }) as unknown as typeof fetch);
  }

  it("rend la réponse et le modèle du premier essai quand il passe", async () => {
    const fetchSpy = stubFetch(() => ({ ok: true, status: 200 }));
    const out = await fetchOpenRouterWithSuffixFallback(
      URL_,
      "openai/gpt-5:nitro",
      request,
      "[test]",
    );
    expect(out.model).toBe("openai/gpt-5:nitro");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("rejoue sur le modèle nu quand OpenRouter refuse, et le RETOURNE", async () => {
    // The rendered model is what the multi-round loops stick to:
    // without it, each turn would repay a refused request.
    const fetchSpy = stubFetch((model) => ({ ok: !model.includes(":"), status: 404 }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = await fetchOpenRouterWithSuffixFallback(
      URL_,
      "openai/gpt-5:exacto",
      request,
      "[test]",
    );
    expect(out.response.ok).toBe(true);
    expect(out.model).toBe("openai/gpt-5");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("ne rejoue pas l'échec d'un modèle nu", async () => {
    const fetchSpy = stubFetch(() => ({ ok: false, status: 500 }));
    const out = await fetchOpenRouterWithSuffixFallback(URL_, "openai/gpt-5", request, "[test]");
    expect(out.response.ok).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("ne bascule pas une variante gratuite sur la payante", async () => {
    const fetchSpy = stubFetch(() => ({ ok: false, status: 429 }));
    const out = await fetchOpenRouterWithSuffixFallback(
      URL_,
      "qwen/qwen3-coder:free",
      request,
      "[test]",
    );
    expect(out.model).toBe("qwen/qwen3-coder:free");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe("key refusals (MIN-761)", () => {
  const URL_ = "https://openrouter.ai/api/v1/chat/completions";
  const request = (model: string) => ({ method: "POST", body: JSON.stringify({ model }) });

  it.each([
    [401, "User not found"],
    [402, "Insufficient credits"],
    [403, "Key limit exceeded (total limit)"],
  ])("does not replay a refusal of the key itself (%i) on the bare model", async (status, body) => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status }));
    const out = await fetchOpenRouterWithSuffixFallback(URL_, "openai/gpt-5:exacto", request, "[test]");
    expect(out.response.status).toBe(status);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("does not replay a budget refusal on the bare model", async () => {
    const run = vi.fn(async () => {
      throw new PlanLimitError("usage_budget_exceeded");
    });
    await expect(withModelSuffixFallback("openai/gpt-5:exacto", run)).rejects.toBeInstanceOf(PlanLimitError);
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("the shared provider of a role (MIN-852)", () => {
  const openAiLight = aiModelFallback("byok_default_openai_llm_model_light");

  it("runs every role on OpenRouter when it is the only shared key", () => {
    expect(resolveFromValues("smart_fill_model", {}, null, ["openrouter"]))
      .toEqual({ model: aiModelFallback("llm_model_light"), provider: "openrouter" });
  });

  it("runs a role at its default on OpenAI's default model when OpenAI is the only shared key", () => {
    expect(resolveFromValues("smart_fill_model", {}, null, ["openai"])).toEqual({ model: openAiLight, provider: "openai" });
    expect(resolveFromValues("smart_fill_model", { byok_default_openai_llm_model_light: "gpt-5.2-nano" }, null, ["openai"]))
      .toEqual({ model: "gpt-5.2-nano", provider: "openai" });
  });

  it("keeps OpenRouter as the default with both keys, and follows a role set to OpenAI", () => {
    expect(resolveFromValues("smart_fill_model", {}, null, ["openrouter", "openai"]).provider).toBe("openrouter");
    expect(resolveFromValues(
      "smart_fill_model",
      { llm_model_light: "gpt-5.2-mini", llm_provider: "openai" },
      null,
      ["openrouter", "openai"],
    )).toEqual({ model: "gpt-5.2-mini", provider: "openai" });
  });

  it("reads a model saved without a provider as an OpenRouter id", () => {
    expect(resolveFromValues("smart_fill_model", { llm_model_light: "openai/gpt-5-mini" }, null, ["openrouter", "openai"]))
      .toEqual({ model: "openai/gpt-5-mini", provider: "openrouter" });
  });

  it("ignores an OpenRouter id saved without a provider on an instance without OpenRouter (MIN-1180)", () => {
    expect(resolveFromValues("smart_fill_model", { llm_model_light: "openai/gpt-5-mini" }, null, ["openai"]))
      .toEqual({ model: openAiLight, provider: "openai" });
    const anthropicLight = aiModelFallback("byok_default_anthropic_llm_model_light");
    for (const tier of ["light", "standard", "complex"] as const) {
      const resolved = resolveFromValues(
        "assistant_model",
        { llm_model_light: "deepseek/deepseek-v4-flash", llm_model_standard: "deepseek/deepseek-v4-flash", llm_model_complex: "openai/gpt-5.5" },
        tier,
        ["anthropic"],
      );
      expect(resolved.provider).toBe("anthropic");
      expect(resolved.model).not.toContain("/");
      expect(resolved.providerUnavailable).toBeUndefined();
    }
    expect(resolveFromValues("smart_fill_model", {}, null, ["anthropic"]))
      .toEqual({ model: anthropicLight, provider: "anthropic" });
  });

  it("moves a role whose provider lost its key to the default provider's default model", () => {
    expect(resolveFromValues(
      "smart_fill_model",
      { llm_model_light: "gpt-5.2-mini", llm_provider: "openai" },
      null,
      ["openrouter"],
    )).toEqual({ model: aiModelFallback("llm_model_light"), provider: "openrouter", providerUnavailable: true });
  });

  it("keeps the decision model on OpenRouter", () => {
    expect(resolveFromValues("jev_model", {}, null, ["openai"]).provider).toBe("openrouter");
  });

  it("shares one provider between the three language-model tiers", () => {
    const values = { llm_provider: "anthropic" };
    for (const tier of ["light", "standard", "complex"] as const) {
      expect(resolveFromValues("assistant_model", values, tier, ["openrouter", "anthropic"]).provider).toBe("anthropic");
    }
  });

  it("gives a role only to a provider that serves it", () => {
    // Anthropic lists no embedding model: embeddings stay on OpenRouter.
    expect(resolveFromValues("issue_embedding_model", {}, null, ["anthropic", "openrouter"]).provider).toBe("openrouter");
    expect(resolveFromValues("issue_embedding_model", { issue_embedding_model_provider: "anthropic" }, null, ["anthropic", "openrouter"]))
      .toMatchObject({ provider: "openrouter", providerUnavailable: true });
  });
});

describe("models minddy Cloud recommends (MIN-1184)", () => {
  const recommended = {
    llm_model_light: "openai/gpt-5.5-mini",
    issue_embedding_model: "openai/text-embedding-4-small",
    byok_default_anthropic_llm_model_light: "claude-haiku-5-5",
  };

  it("fills a role the administrator left empty, before the registry fallback", () => {
    expect(resolveFromValues("smart_fill_model", {}, null, ["openrouter"], recommended))
      .toEqual({ model: "openai/gpt-5.5-mini", provider: "openrouter" });
    expect(resolveFromValues("brief_model", {}, null, ["openrouter"], recommended).model)
      .toBe(aiModelFallback("llm_model_complex"));
  });

  it("never replaces the administrator's choice", () => {
    expect(resolveFromValues("smart_fill_model", { llm_model_light: "z-ai/glm-5.3" }, null, ["openrouter"], recommended).model)
      .toBe("z-ai/glm-5.3");
    expect(resolveFromValues(
      "smart_fill_model",
      { llm_provider: "anthropic", byok_default_anthropic_llm_model_light: "claude-sonnet-5-5" },
      null,
      ["anthropic"],
      recommended,
    ).model).toBe("claude-sonnet-5-5");
  });

  it("applies a recommended role model only on the provider it was recommended for", () => {
    // Anthropic alone: the OpenRouter id is not Anthropic's; its own recommended default is.
    expect(resolveFromValues("smart_fill_model", {}, null, ["anthropic"], recommended))
      .toEqual({ model: "claude-haiku-5-5", provider: "anthropic" });
  });

  it("is not available without a recommendation", () => {
    expect(resolveFromValues("smart_fill_model", {}, null, ["anthropic"], {}).model)
      .toBe(aiModelFallback("byok_default_anthropic_llm_model_light"));
  });
});
