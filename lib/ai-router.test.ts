import { describe, expect, it } from "vitest";

import {
  AI_TASK_ROUTES,
  AI_TIER_MODEL_KEYS,
  defaultTierOfCallKey,
  FEATURE_TIERS,
  heuristicTier,
  isAiTaskTier,
  isLlmCallKey,
  tierOfModelKey,
} from "@/lib/ai-router";
import { AI_MODEL_CONFIG_FIELDS } from "@/lib/ai-model-config";
import { BYOK_MODEL_KEYS } from "@/lib/ai-surfaces";

/**
 * The Auto router's catalog and fallback (MIN-1097): every text call type is
 * filed under a tier upfront, only Numo's turns are classified, and the
 * rule-based fallback keeps replies light and long plans complex.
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
});
