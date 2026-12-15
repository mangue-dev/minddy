import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The read of minddy Cloud's recommended models (MIN-1184): off on minddy
 * Cloud and when the operator empties its URL, cached for 6 hours, and never
 * trusted beyond the models file's own parser.
 */

vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (work: () => unknown) => void work(),
}));

const {
  DEFAULT_RECOMMENDED_MODELS_URL,
  RECOMMENDED_MODELS_TTL_MS,
  loadRecommendedModelValues,
  recommendedModelValues,
  recommendedModelsUrl,
  recommendedValuesFromFile,
  resetRecommendedModelsCache,
} = await import("./recommended-models-remote");

const FILE = {
  format: "minddy.instance-models",
  version: 4,
  exportedAt: "2026-12-15T00:00:00.000Z",
  tasks: {
    llm_model_light: { model: "openai/gpt-5.5-mini" },
    issue_embedding_model: { model: "text-embedding-4-small", provider: "openai" },
  },
  reasoningLevels: { light: "high" },
  decisionEngine: "llm",
  providerDefaults: { byok_default_anthropic_llm_model_light: "claude-haiku-5-5" },
};

const answer = (body: unknown, init?: ResponseInit) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), init);

beforeEach(() => {
  resetRecommendedModelsCache();
  vi.stubEnv("MINDDY_EDITION", "self-hosted");
  vi.stubEnv("MINDDY_RECOMMENDED_MODELS_URL", DEFAULT_RECOMMENDED_MODELS_URL);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("recommendedModelsUrl", () => {
  it("reads minddy Cloud by default, and nothing once the operator empties it", () => {
    expect(recommendedModelsUrl({})).toBe(DEFAULT_RECOMMENDED_MODELS_URL);
    expect(recommendedModelsUrl({ MINDDY_RECOMMENDED_MODELS_URL: "" })).toBeNull();
    expect(recommendedModelsUrl({ MINDDY_RECOMMENDED_MODELS_URL: " off " })).toBeNull();
    expect(recommendedModelsUrl({ MINDDY_RECOMMENDED_MODELS_URL: "ftp://example.com/models" })).toBeNull();
    expect(recommendedModelsUrl({ MINDDY_RECOMMENDED_MODELS_URL: "https://models.example.com/api/recommended-models" }))
      .toBe("https://models.example.com/api/recommended-models");
  });

  it("is off on minddy Cloud, which never reads its own file", () => {
    vi.stubEnv("MINDDY_EDITION", "cloud");
    expect(recommendedModelsUrl({})).toBeNull();
  });
});

describe("recommendedValuesFromFile", () => {
  it("keeps the models and their providers, never the reasoning levels or the decision engine", () => {
    expect(recommendedValuesFromFile(FILE)).toEqual({
      llm_model_light: "openai/gpt-5.5-mini",
      issue_embedding_model: "text-embedding-4-small",
      issue_embedding_model_provider: "openai",
      byok_default_anthropic_llm_model_light: "claude-haiku-5-5",
    });
  });

  it("reads an Anthropic default exported with a dot in Anthropic's own spelling", () => {
    const dotted = { ...FILE, providerDefaults: { byok_default_anthropic_llm_model_standard: "claude-sonnet-5.5" } };
    expect(recommendedValuesFromFile(dotted)?.byok_default_anthropic_llm_model_standard).toBe("claude-sonnet-5-5");
  });

  it("refuses what is not a models file", () => {
    expect(recommendedValuesFromFile("<html>")).toBeNull();
    expect(recommendedValuesFromFile({ ...FILE, version: 99 })).toBeNull();
  });
});

describe("loadRecommendedModelValues", () => {
  it("reads once, then answers from the cache for 6 hours", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const http = vi.fn(async () => answer(FILE));
    expect((await loadRecommendedModelValues(http))).toMatchObject({ llm_model_light: "openai/gpt-5.5-mini" });
    await loadRecommendedModelValues(http);
    expect(recommendedModelValues(http)).toMatchObject({ llm_model_light: "openai/gpt-5.5-mini" });
    expect(http).toHaveBeenCalledTimes(1);
    expect(http).toHaveBeenCalledWith(DEFAULT_RECOMMENDED_MODELS_URL, expect.objectContaining({ redirect: "error" }));

    vi.setSystemTime(Date.now() + RECOMMENDED_MODELS_TTL_MS + 1);
    await loadRecommendedModelValues(http);
    expect(http).toHaveBeenCalledTimes(2);
  });

  it("keeps the last valid file when a later read fails", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const http = vi.fn(async () => answer(FILE));
    await loadRecommendedModelValues(http);
    vi.setSystemTime(Date.now() + RECOMMENDED_MODELS_TTL_MS + 1);
    http.mockImplementation(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await loadRecommendedModelValues(http)).toMatchObject({ llm_model_light: "openai/gpt-5.5-mini" });
  });

  it("answers nothing offline, so the built-in fallbacks apply, and does not retry at once", async () => {
    const http = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await loadRecommendedModelValues(http)).toEqual({});
    expect(await loadRecommendedModelValues(http)).toEqual({});
    expect(http).toHaveBeenCalledTimes(1);
  });

  it("refuses an invalid or oversized answer", async () => {
    expect(await loadRecommendedModelValues(vi.fn(async () => answer({ format: "something-else" })))).toEqual({});
    resetRecommendedModelsCache();
    const huge = JSON.stringify({ ...FILE, padding: "x".repeat(70 * 1024) });
    expect(await loadRecommendedModelValues(vi.fn(async () => answer(huge)))).toEqual({});
    resetRecommendedModelsCache();
    expect(await loadRecommendedModelValues(vi.fn(async () => answer(FILE, { status: 503 })))).toEqual({});
  });

  it("sends no request at all once the operator empties the URL", async () => {
    vi.stubEnv("MINDDY_RECOMMENDED_MODELS_URL", "");
    const http = vi.fn(async () => answer(FILE));
    expect(await loadRecommendedModelValues(http)).toEqual({});
    expect(recommendedModelValues(http)).toEqual({});
    expect(http).not.toHaveBeenCalled();
  });

  it("forgets what the previous source said when the URL changes", async () => {
    await loadRecommendedModelValues(vi.fn(async () => answer(FILE)));
    vi.stubEnv("MINDDY_RECOMMENDED_MODELS_URL", "off");
    expect(recommendedModelValues()).toEqual({});
  });
});
