import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: vi.fn() }));
vi.mock("@/lib/server/billing-accounts", () => ({
  getResolvedBilling: vi.fn(),
  readBillingAccountRow: vi.fn(),
  shouldUseStripePlan: vi.fn(),
}));
vi.mock("@/lib/server/ai-runtime", () => ({ usesByokForSurface: vi.fn() }));

import { costGroupOf } from "@/lib/admin-costs";
import { ADMIN_COST_FEATURES } from "@/lib/ai-features";
import { FEATURE_TIERS } from "@/lib/ai-router";
import { BILLABLE_FEATURES, USAGE_SEGMENTS } from "@/lib/billing-plans";
import { FEATURE_LABEL_KEYS, USAGE_HISTORY_FEATURES, toUsageHistoryFeature } from "@/lib/usage-features";
import { segmentizeUsage } from "@/lib/server/usage";

/**
 * Freezes the feature taxonomy of the AI ledger: which features exist, which
 * usage-bar segment and admin group each belongs to, its history label and
 * its fixed task tier. The file snapshot is committed so any change to the
 * taxonomy shows up in review.
 */

/** Every feature a ledger row may carry, including retired ones and one unknown. */
const PROBED_FEATURES = [
  ...new Set([
    ...BILLABLE_FEATURES,
    ...USAGE_HISTORY_FEATURES,
    ...Object.keys(FEATURE_TIERS),
    "landing_demo",
    "faq_ask",
    "agent_code",
    "sandbox_compute",
    "pr_review",
    "routine_compute",
    "not_a_feature",
  ]),
].sort();

describe("AI feature taxonomy", () => {
  it("stays identical", async () => {
    const byFeature = Object.fromEntries(BILLABLE_FEATURES.map((feature, index) => [feature, index + 1]));
    const taxonomy = {
      billableFeatures: BILLABLE_FEATURES,
      usageSegments: USAGE_SEGMENTS,
      usageHistoryFeatures: USAGE_HISTORY_FEATURES,
      featureTiers: Object.fromEntries(Object.entries(FEATURE_TIERS).sort(([a], [b]) => a.localeCompare(b))),
      featureLabelKeys: Object.fromEntries(
        Object.entries(FEATURE_LABEL_KEYS).sort(([a], [b]) => a.localeCompare(b)),
      ),
      historyFeatureOf: Object.fromEntries(PROBED_FEATURES.map((f) => [f, toUsageHistoryFeature(f)])),
      costGroupOf: Object.fromEntries(PROBED_FEATURES.map((f) => [f, costGroupOf(f)])),
      adminCostsDashboardFeatures: [...ADMIN_COST_FEATURES].sort(),
      // import_map and brief_split are charged to the user but belong to no segment.
      segmentizeUsage: segmentizeUsage({
        ...byFeature,
        import_map: 100,
        brief_split: 200,
      } as never),
    };
    await expect(`${JSON.stringify(taxonomy, null, 2)}\n`).toMatchFileSnapshot(
      "./__snapshots__/ai-features.json",
    );
  });
});
