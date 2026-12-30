import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ADMIN_COST_FEATURES, FEATURE_CALL_KEYS, LEDGER_FEATURE_IDS } from "@/lib/ai-features";
import { AI_TASK_ROUTES, FEATURE_TIERS, defaultTierOfCallKey } from "@/lib/ai-router";
import messages from "@/messages/en.json";

const MIGRATIONS = join(__dirname, "..", "supabase", "migrations");

/** The feature list of the latest migration that defines `ai_usage_feature_check`. */
function latestFeatureCheck(): string[] {
  const files = readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort();
  for (const name of files.reverse()) {
    const sql = readFileSync(join(MIGRATIONS, name), "utf8");
    const match = sql.match(/ADD CONSTRAINT "?ai_usage_feature_check"?\s+CHECK\s*\(\(\s*\(?"?feature"?\s*=\s*ANY\s*\(\s*(?:\(\s*)?ARRAY\[([^\]]*)\]/i);
    if (match) return [...match[1]!.matchAll(/'([a-z_]+)'/g)].map((entry) => entry[1]!);
  }
  throw new Error("No migration defines ai_usage_feature_check");
}

describe("AI feature registry", () => {
  it("lists exactly the features the latest ai_usage_feature_check accepts", () => {
    // A feature added or retired in `lib/ai-features.ts` needs a migration that
    // rewrites the constraint, or the ledger insert fails for its rows.
    expect([...LEDGER_FEATURE_IDS].sort()).toEqual([...latestFeatureCheck()].sort());
  });

  it("gives every feature a fixed tier that matches the route of its text call type", () => {
    expect(FEATURE_CALL_KEYS.length).toBeGreaterThan(0);
    for (const { feature, callKey, tier } of FEATURE_CALL_KEYS) {
      expect(FEATURE_TIERS[feature], `feature ${feature}`).toBe(tier);
      expect(defaultTierOfCallKey(callKey), `${feature} vs ${callKey}`).toBe(tier);
    }
  });

  it("names every feature in the admin Costs tab", () => {
    // The key is built at runtime, out of the i18n contract's reach; that
    // contract keeps the other catalogs aligned on this one.
    const labels: Record<string, string> = messages.Admin.costs.features;
    expect(ADMIN_COST_FEATURES.filter((feature) => !labels[feature])).toEqual([]);
  });

  it("only pairs features with call types that have a route", () => {
    for (const { callKey } of FEATURE_CALL_KEYS) expect(AI_TASK_ROUTES).toHaveProperty(callKey);
  });
});
