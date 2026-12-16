import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

const listOpenRouterIndex = vi.fn();
vi.mock("@/lib/server/agent/openrouter-index", () => ({ listOpenRouterIndex }));

const { dictationFailureResponse } = await import("@/lib/server/dictation-failure");
const { ProviderRequestError } = await import("@/lib/server/ai-provider-errors");
const { PlanLimitError } = await import("@/lib/server/plan-limit-error");
const { dictationFailureMessage } = await import("@/lib/dictation-failure-message");
const { unservedModelKeys } = await import("@/lib/server/model-availability");

const rejection = (status: number) =>
  new ProviderRequestError({ provider: "openrouter", model: "vendor/model", status, providerMessage: "no" });

describe("dictation failures (MIN-1193)", () => {
  it("names the reasons a person can act on, and keeps the rest generic", async () => {
    const throttled = await dictationFailureResponse(rejection(429), "platform");
    expect(throttled.status).toBe(503);
    expect(await dictationFailureMessage(throttled)).toBe("dictationRateLimited");

    const ownModelGone = await dictationFailureResponse(rejection(404), "byok");
    expect(await ownModelGone.json()).toMatchObject({ code: "model_unavailable" });

    // The shared AI's model already fell back: a 404 left is not the user's to fix.
    for (const generic of [
      await dictationFailureResponse(rejection(404), "platform"),
      await dictationFailureResponse(rejection(500), "byok"),
      await dictationFailureResponse(new Error("Empty LLM response"), "byok"),
    ]) {
      expect(generic.status).toBe(502);
      expect(await dictationFailureMessage(generic)).toBeNull();
    }
  });

  it("keeps the usage budget's own message", async () => {
    const response = await dictationFailureResponse(new PlanLimitError("usage_budget_exceeded"), "platform");
    expect(response.status).toBe(403);
    expect(await dictationFailureMessage(response)).toBe("usageBudgetExceeded");
  });
});

describe("unservedModelKeys (MIN-1193)", () => {
  beforeEach(() => {
    listOpenRouterIndex.mockReset();
    process.env.OPENROUTER_API_KEY = "platform-key";
  });

  it("flags a saved model OpenRouter no longer lists, a withdrawn free variant included", async () => {
    listOpenRouterIndex.mockResolvedValue([{ id: "meta/muse-ember-1.1" }, { id: "vendor/kept" }]);
    await expect(unservedModelKeys({
      llm_model_light: "meta/muse-ember-1.1:free",
      llm_model_standard: "vendor/kept:nitro",
      llm_model_complex: null,
    })).resolves.toEqual(["llm_model_light"]);
  });

  it("flags nothing when the catalog cannot be read", async () => {
    listOpenRouterIndex.mockResolvedValue([]);
    await expect(unservedModelKeys({ llm_model_light: "vendor/gone" })).resolves.toEqual([]);
  });
});
