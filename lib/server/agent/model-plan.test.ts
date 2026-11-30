import { beforeEach, describe, expect, it, vi } from "vitest";

const { getOpenRouterModelInfo, getAppConfigValues } = vi.hoisted(() => ({
  getOpenRouterModelInfo: vi.fn(),
  getAppConfigValues: vi.fn(),
}));

vi.mock("./openrouter-index", () => ({ getOpenRouterModelInfo }));
vi.mock("@/lib/server/app-config", () => ({ getAppConfigValues }));

import { aiModelFallback, PRICING_BASELINE_CONFIG_KEY } from "@/lib/ai-model-config";
import { getBaselinePricing } from "./model-plan";

const PRICING = { inputUsdPerMTok: 1, outputUsdPerMTok: 1 };

beforeEach(() => {
  getAppConfigValues.mockReset();
  getAppConfigValues.mockResolvedValue({});
  getOpenRouterModelInfo.mockReset();
  getOpenRouterModelInfo.mockImplementation(async (model: string) =>
    model === aiModelFallback(PRICING_BASELINE_CONFIG_KEY)
      ? { pricing: PRICING }
      : { pricing: { inputUsdPerMTok: 2, outputUsdPerMTok: 2 } },
  );
});

describe("getBaselinePricing", () => {
  it("prices the scale on Numo's admin model, without its routing suffix", async () => {
    getAppConfigValues.mockResolvedValue({
      [PRICING_BASELINE_CONFIG_KEY]: "provider/admin-numo",
      [`${PRICING_BASELINE_CONFIG_KEY}_suffix`]: "nitro",
    });
    getOpenRouterModelInfo.mockImplementation(async (model: string) =>
      model === "provider/admin-numo" ? { pricing: { inputUsdPerMTok: 3, outputUsdPerMTok: 5 } } : null,
    );

    await expect(getBaselinePricing()).resolves.toEqual({ inputUsdPerMTok: 3, outputUsdPerMTok: 5 });
  });

  it("falls back to the code default when the admin row is unset", async () => {
    await expect(getBaselinePricing()).resolves.toEqual(PRICING);
  });
});
