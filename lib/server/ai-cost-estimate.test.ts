import { describe, expect, it, vi } from "vitest";

/**
 * The cost of a shared-AI call whose provider returns no price (MIN-852):
 * computed from its tokens at the prices OpenRouter publishes for that
 * provider's model, or unknown when nobody publishes one.
 */

vi.mock("server-only", () => ({}));
const getOpenRouterModelInfo = vi.fn();
vi.mock("@/lib/server/agent/openrouter-index", () => ({ getOpenRouterModelInfo }));

const { computeCallCost, costFromPrices } = await import("./ai-cost-estimate");

const tokens = (partial: Partial<Parameters<typeof costFromPrices>[0]>) => ({
  promptTokens: null,
  completionTokens: null,
  cachedTokens: null,
  cacheWriteTokens: null,
  ...partial,
});

describe("costFromPrices", () => {
  it("prices input, cache reads, cache writes and output apart", () => {
    const usd = costFromPrices(
      tokens({ promptTokens: 1_000_000, cachedTokens: 400_000, cacheWriteTokens: 100_000, completionTokens: 200_000 }),
      { inputUsdPerMTok: 2, outputUsdPerMTok: 8 },
      { readUsdPerMTok: 0.5, writeUsdPerMTok: 2.5 },
    );
    // 500k fresh × $2 + 400k read × $0.5 + 100k written × $2.5 + 200k out × $8.
    expect(usd).toBeCloseTo(1 + 0.2 + 0.25 + 1.6, 6);
  });

  it("charges cached tokens at the input price when no cache price is published", () => {
    expect(costFromPrices(tokens({ promptTokens: 1_000, cachedTokens: 1_000 }), { inputUsdPerMTok: 3, outputUsdPerMTok: 9 }, null))
      .toBe(0.003);
  });
});

describe("computeCallCost", () => {
  it("looks the native model up under its provider's namespace", async () => {
    getOpenRouterModelInfo.mockResolvedValue({ pricing: { inputUsdPerMTok: 1, outputUsdPerMTok: 4 }, cachePricing: null });
    await expect(computeCallCost("openai", "gpt-5.2-mini", tokens({ promptTokens: 1_000, completionTokens: 500 })))
      .resolves.toBe(0.003);
    expect(getOpenRouterModelInfo).toHaveBeenCalledWith("openai/gpt-5.2-mini");
  });

  it("leaves the cost unknown for a model nobody prices, or a call without tokens", async () => {
    getOpenRouterModelInfo.mockResolvedValue(null);
    await expect(computeCallCost("openai", "gpt-unlisted", tokens({ promptTokens: 10 }))).resolves.toBeNull();
    getOpenRouterModelInfo.mockClear();
    await expect(computeCallCost("openai", "gpt-5.2", tokens({}))).resolves.toBeNull();
    expect(getOpenRouterModelInfo).not.toHaveBeenCalled();
  });
});
