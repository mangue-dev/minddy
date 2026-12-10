import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import {
  FEATURE_LABEL_KEYS,
  USAGE_HISTORY_FEATURES,
  toUsageHistoryFeature,
} from "./usage-features";

/**
 * The usage history says the GESTURE ("Smart Fill"), not the family
 * ("Automations"). This table allows it, and a feature without a label would
 * silently show under the name of its segment, a regression that raises nothing.
 */
describe("FEATURE_LABEL_KEYS", () => {
  it("labels EVERY history feature, in English and French", () => {
    for (const feature of USAGE_HISTORY_FEATURES) {
      const key = FEATURE_LABEL_KEYS[feature];
      expect(key, `feature ${feature}`).toBeTruthy();
      expect(en.Billing, `en.Billing.${key}`).toHaveProperty(key);
      expect(fr.Billing, `fr.Billing.${key}`).toHaveProperty(key);
    }
  });

  it("gives every feature its OWN label", () => {
    // Two features with the same name would bring back the old grouping under
    // another mask: the user still could not tell what they triggered.
    for (const messages of [en, fr]) {
      const labels = USAGE_HISTORY_FEATURES.map(
        (f) => (messages.Billing as Record<string, string>)[FEATURE_LABEL_KEYS[f]],
      );
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  it("follows the admin cost table, except the landing demo and retired code-agent lines", () => {
    // The admin lists every feature of the ledger and is kept current because
    // finance reads margins there. It serves as a witness: a feature added there
    // and forgotten here would show under "Numo" in the history of the user who
    // pays for it. `landing_demo` and `faq_ask` are billed to the platform, so
    // no account has a line for them. The retired code-agent features (MIN-721)
    // stay readable for the admin's historical margins only.
    const adminOnly = new Set(["landing_demo", "faq_ask", "agent_code", "sandbox_compute", "pr_review", "routine_compute"]);
    for (const feature of Object.keys(en.Admin.costs.features)) {
      if (adminOnly.has(feature)) continue;
      expect(USAGE_HISTORY_FEATURES, `feature ${feature}`).toContain(feature);
    }
  });
});

describe("toUsageHistoryFeature", () => {
  it("lets a known feature through", () => {
    expect(toUsageHistoryFeature("smart_fill")).toBe("smart_fill");
  });

  it("returns null for a feature it cannot name", () => {
    // The database still holds lines of features removed from the code
    // (`issue_autocomplete`): letting them through would print the i18n key
    // path on screen. `null` makes the UI fall back to the segment name.
    expect(toUsageHistoryFeature("issue_autocomplete")).toBeNull();
    expect(toUsageHistoryFeature("landing_demo")).toBeNull();
  });
});
