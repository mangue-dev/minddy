import { describe, expect, it } from "vitest";

import {
  AI_TASK_ROUTES,
  AI_TIER_MODEL_KEYS,
  defaultTierOfCallKey,
  FEATURE_TIERS,
  heuristicTier,
  isAiTaskTier,
  isLlmCallKey,
  routeFromClassifier,
  tierOfModelKey,
  type AiTierAnswer,
} from "@/lib/ai-router";
import { AI_MODEL_CONFIG_FIELDS } from "@/lib/ai-model-config";
import { BYOK_MODEL_KEYS } from "@/lib/ai-surfaces";

/**
 * The Auto router's catalog and fallback (MIN-1097): every text call type is
 * filed under a tier upfront, only Numo's turns are classified, the
 * classifier's hesitation is settled from its own probabilities (MIN-1131),
 * and the rule-based fallback keeps replies light and long plans complex.
 */

describe("action catalog", () => {
  it("files every personal-key text call type", () => {
    const nonText = new Set(["issue_embedding_model", "feedback_embedding_model", "transcription_model"]);
    for (const key of BYOK_MODEL_KEYS) {
      expect(isLlmCallKey(key)).toBe(!nonText.has(key));
    }
  });

  it("classifies only Numo's turns", () => {
    const auto = Object.entries(AI_TASK_ROUTES).filter(([, route]) => route === "auto").map(([key]) => key);
    expect(auto).toEqual(["assistant_model"]);
    expect(defaultTierOfCallKey("assistant_model")).toBe("standard");
  });

  it("gives every tier a model field in the dashboard", () => {
    const fields = new Set(AI_MODEL_CONFIG_FIELDS.map((field) => field.key));
    for (const key of Object.values(AI_TIER_MODEL_KEYS)) {
      expect(fields.has(key)).toBe(true);
      expect(isAiTaskTier(tierOfModelKey(key))).toBe(true);
    }
    expect(tierOfModelKey("jev_model")).toBeNull();
  });

  it("files each fixed-tier feature under the tier of its call types", () => {
    expect(FEATURE_TIERS.smart_fill).toBe(defaultTierOfCallKey("smart_fill_model"));
    expect(FEATURE_TIERS.brief_split).toBe(defaultTierOfCallKey("brief_model"));
    expect(FEATURE_TIERS.faq_ask).toBe(defaultTierOfCallKey("faq_ask_model"));
    // Numo's turns vary per request: their rows carry their own tier.
    expect(FEATURE_TIERS.numo_chat).toBeUndefined();
  });
});

describe("heuristicTier", () => {
  it.each([
    ["thanks!", "light"],
    ["merci", "light"],
    ["what is MIN-42 about?", "light"],
  ])("keeps %j light", (text, tier) => {
    expect(heuristicTier({ text, surface: "chat" })).toBe(tier);
  });

  it("sends everyday requests to the standard tier", () => {
    expect(
      heuristicTier({ text: "Write a short description for the login issue and set its priority to high, please.", surface: "chat" }),
    ).toBe("standard");
    expect(heuristicTier({ text: "look at this", surface: "chat", attachments: 1 })).toBe("standard");
  });

  it("sends long planning work to the complex tier", () => {
    const brief = `Plan the migration of our billing to the new provider.\n${"We need invoices, refunds and taxes covered. ".repeat(30)}`;
    expect(heuristicTier({ text: brief, surface: "chat" })).toBe("complex");
    expect(heuristicTier({ text: "Audit the open issues and plan next week", surface: "routine", skills: 1 })).toBe("complex");
  });


  it("keeps a background wake standard, however long its event list (MIN-1131)", () => {
    const events = Array.from({ length: 40 }, (_, i) => `- issue.status_changed on MIN-${i}: plan, audit, analysis`).join("\n");
    expect(heuristicTier({ text: `[Background wake]\n${events}`, surface: "background", skills: 1 })).toBe("standard");
    expect(heuristicTier({ text: "ok", surface: "background" })).toBe("standard");
  });
});

describe("routeFromClassifier", () => {
  const route = (tier: AiTierAnswer["tier"], probabilities: AiTierAnswer["probabilities"], confidence: number | null) =>
    routeFromClassifier({ tier, probabilities, confidence }, { floor: 0.5 }).tier;

  it("runs a confident pick as it is", () => {
    expect(route("light", { light: 0.98, standard: 0.02, complex: 0 }, 0.97)).toBe("light");
    expect(route("complex", { light: 0, standard: 0.19, complex: 0.81 }, 0.72)).toBe("complex");
    expect(routeFromClassifier({ tier: "light", probabilities: null, confidence: 0.9 }).routedBy).toBe("model");
  });

  it("settles a hesitation on the higher of the two most probable tiers", () => {
    expect(route("light", { light: 0.63, standard: 0.37, complex: 0 }, 0.44)).toBe("standard");
    expect(route("standard", { light: 0.03, standard: 0.49, complex: 0.48 }, 0.31)).toBe("complex");
    // The third tier is not a candidate, however close.
    expect(route("light", { light: 0.5, standard: 0.26, complex: 0.24 }, 0.3)).toBe("standard");
  });

  it("never runs the complex tier under its minimum probability", () => {
    expect(route("standard", { light: 0.07, standard: 0.62, complex: 0.31 }, 0.43)).toBe("standard");
    expect(route("light", { light: 0.37, standard: 0.33, complex: 0.3 }, 0.06)).toBe("standard");
    expect(route("light", { light: 0.36, standard: 0.31, complex: 0.33 }, 0.1)).toBe("standard");
  });

  it("runs a background turn on the complex tier only when the pick is confident", () => {
    const wake = (probabilities: AiTierAnswer["probabilities"], confidence: number) =>
      routeFromClassifier({ tier: "standard", probabilities, confidence }, { background: true }).tier;
    expect(wake({ light: 0.29, standard: 0.38, complex: 0.36 }, 0.07)).toBe("standard");
    expect(routeFromClassifier({ tier: "complex", probabilities: { light: 0, standard: 0.1, complex: 0.9 }, confidence: 0.85 }, { background: true }).tier)
      .toBe("complex");
  });

  it("works without a distribution, from the pick and its confidence", () => {
    expect(route("light", null, 0.4)).toBe("light");
    expect(route("complex", null, 0.3)).toBe("standard");
    expect(route("complex", null, 0.9)).toBe("complex");
    expect(route("standard", null, null)).toBe("standard");
  });
});
