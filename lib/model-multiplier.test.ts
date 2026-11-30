import { describe, expect, it } from "vitest";
import {
  formatMultiplier,
  modelCostMultiplier,
  roundMultiplier,
  type ModelPricing,
} from "./model-multiplier";

/**
 * The multiplier displayed in the model picker, and the plan cap that
 * relies on it. What matters here: that the screen and the server decide
 * IDENTICALLY — a model shown as authorized which would be refused at
 * launch would be worse than no multiplier at all.
 */

const priced = (input: number, output: number): ModelPricing => ({
  inputUsdPerMTok: input,
  outputUsdPerMTok: output,
});

/** Minddy's default of the moment: average 1 USD/Mtok — the origin of the scale. */
const BASELINE = priced(0.5, 1.5);

describe("modelCostMultiplier", () => {
  it("situe le baseline à ×1, quel que soit son prix", () => {
    expect(modelCostMultiplier(BASELINE, BASELINE)).toBe(1);
    expect(modelCostMultiplier(priced(30, 60), priced(30, 60))).toBe(1);
  });

  it("moyenne l'entrée et la sortie", () => {
    // (3 + 15) / 2 = 9, against 1 for the baseline.
    expect(modelCostMultiplier(priced(3, 15), BASELINE)).toBe(9);
  });

  it("descend sous 1 pour un modèle moins cher", () => {
    expect(modelCostMultiplier(priced(0.1, 0.3), BASELINE)).toBe(0.2);
  });

  it("rend null quand il ne veut rien dire", () => {
    // Prices unknown (provider BYOK, model not included) or free baseline: on
    // does not make up a cipher, and the caller does not forbid anything about it.
    expect(modelCostMultiplier(null, BASELINE)).toBeNull();
    expect(modelCostMultiplier(BASELINE, null)).toBeNull();
    expect(modelCostMultiplier(BASELINE, priced(0, 0))).toBeNull();
  });
});

describe("roundMultiplier", () => {
  it("s'arrondit plus grossièrement à mesure qu'il grandit", () => {
    expect(roundMultiplier(12.4)).toBe(12);
    expect(roundMultiplier(2.44)).toBe(2.4);
    expect(roundMultiplier(0.043)).toBe(0.04);
  });

});

describe("formatMultiplier", () => {
  it("suit la locale pour la décimale", () => {
    expect(formatMultiplier(1.5, "fr")).toBe("×1,5");
    expect(formatMultiplier(1.5, "en")).toBe("×1.5");
  });

  it("n'écrit pas de décimale inutile", () => {
    expect(formatMultiplier(1, "en")).toBe("×1");
    expect(formatMultiplier(12, "fr")).toBe("×12");
  });
});
