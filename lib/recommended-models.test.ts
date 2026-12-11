import { describe, expect, it } from "vitest";

import { DEFAULT_RECOMMENDED_MODELS } from "@/lib/recommended-models";
import { aiModelFallback } from "@/lib/ai-model-config";
import { AI_TIER_MODEL_KEYS } from "@/lib/ai-router";
import { providerFromModel } from "@/lib/model-display";
import { hasProviderLogo } from "@/components/model-logo";

/**
 * The recommended selection, written in code: since MIN-954 the admin no
 * longer rewrites it.
 *
 * The fallback deserves its own assertions because it is an NOTICE written to the
 * hand, not derived data : nothing in the code catches it if it drifts.
 */

describe("the product list", () => {
  it("fits within what a picker can show at once", () => {
    // Around ten, say between 8 and 20: beyond that, open on the selection
    // recommended is no longer better than opening the catalog.
    expect(DEFAULT_RECOMMENDED_MODELS.length).toBeGreaterThanOrEqual(8);
    expect(DEFAULT_RECOMMENDED_MODELS.length).toBeLessThanOrEqual(20);
  });

  it("does not recommend the same model twice", () => {
    expect(new Set(DEFAULT_RECOMMENDED_MODELS).size).toBe(DEFAULT_RECOMMENDED_MODELS.length);
  });

  it("holds only full OpenRouter ids", () => {
    // `vendor/model`: a bare id does not resolve on any provider on the platform,
    // and would therefore never come across the catalog.
    for (const id of DEFAULT_RECOMMENDED_MODELS) {
      expect(id, id).toMatch(/^[a-z0-9~.-]+\/[a-zA-Z0-9._:-]+$/);
    }
  });

  it("recommends neither routing entries nor non-text models", () => {
    // These are not even in the catalog (see models-catalog): the
    // advisor would make lines that disappear at the intersection.
    for (const id of DEFAULT_RECOMMENDED_MODELS) {
      expect(id.startsWith("~"), id).toBe(false);
      expect(id.startsWith("openrouter/"), id).toBe(false);
      expect(/-image|-audio|whisper|embedding/.test(id), id).toBe(false);
    }
  });

  it("does not recommend a model without a brand logo", () => {
    // This is the list on which the picker OPENS: a generic `Cpu` is there
    // visible to everyone. If this test fails, an entry is missing in
    // `PROVIDER_LOGOS` (components/model-logo.tsx) — not in this list.
    for (const id of DEFAULT_RECOMMENDED_MODELS) {
      expect(hasProviderLogo(providerFromModel(id)), `${id} → ${providerFromModel(id)}`).toBe(true);
    }
  });

  it("opens on minddy's default model", () => {
    // The instance default MUST be advised: this is what the picker checks
    // on opening, and a list that does not contain it opens with a
    // selection where the current choice is nowhere.
    expect(DEFAULT_RECOMMENDED_MODELS).toContain(aiModelFallback("assistant_model"));
  });

  it("keeps the visible list while deriving the tier models from their fallbacks", () => {
    expect([...DEFAULT_RECOMMENDED_MODELS].sort()).toEqual([
      "anthropic/claude-haiku-4.5", "anthropic/claude-sonnet-5", "deepseek/deepseek-v4-flash",
      "deepseek/deepseek-v4-pro", "google/gemini-3.1-flash-lite", "google/gemini-3.5-flash-lite",
      "minimax/minimax-m3", "moonshotai/kimi-k2.7-code", "openai/gpt-5.1-codex-mini",
      "qwen/qwen3.7-flash", "qwen/qwen3.7-plus", "x-ai/grok-4.5", "z-ai/glm-4.7-flash", "z-ai/glm-5.2",
    ]);
    for (const tier of ["light", "standard", "complex"] as const) {
      expect(DEFAULT_RECOMMENDED_MODELS).toContain(aiModelFallback(AI_TIER_MODEL_KEYS[tier]));
    }
  });
});
