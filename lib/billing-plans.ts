import {
  BILLABLE_FEATURES,
  featuresOfSegment,
  type BillableFeature,
  type UsageSegmentId,
} from "@/lib/ai-features";

export { BILLABLE_FEATURES, type BillableFeature, type UsageSegmentId };

/**
 * Plans and billing (MIN-72): the shared source of truth for plans, importable
 * on the client and the server (no server-only dependency).
 *
 * Each plan includes a monthly USAGE BUDGET in USD, deducted at GROSS COST (the
 * actual OpenRouter/Vercel cost, with no per-action overhead: the margin is in
 * the subscription price). The `ai_usage` ledger provides the amount spent over
 * the current Stripe period (the calendar month for free accounts). Prices are
 * shown in EUR; budgets are in USD, the currency of the costs OpenRouter reports.
 */

export type BillingPlanId = "free" | "cloud";

/** Billing rate for a subscription (= `recurring.interval` on the Stripe side). */
export type BillingInterval = "month" | "year";

export interface BillingPlan {
  id: BillingPlanId;
  /**
   * Fallback monthly price, tax included. The displayed and charged prices come
   * from Stripe (`getPlanPrices` in lib/server/plan-prices.ts); this value is
   * shown only when Stripe is not configured or cannot be reached.
   */
  priceEurMonthly: number;
  /** Monthly AI usage budget included, in gross cost USD. */
  includedUsageUsd: number;
  /**
   * BYTES the projects of this account can hold in storage: ticket
   * attachments and page files combined (MIN-348).
   *
   * The only product cap TypeScript does not enforce: uploads go from the
   * browser straight to the bucket with the author's JWT and cross none of our
   * routes. The `attachments insert` policy (migration 20261229090000) applies
   * it, reading the `plan_storage_quotas` table. These numbers and that table
   * must agree; `lib/billing-plans.test.ts` checks it by reading the SQL.
   *
   * Like AI usage, it counts against the OWNER of the project where the file
   * lands, not the member who uploaded it.
   */
  maxStorageBytes: number;
  /** null = unlimited. */
  maxProjects: number | null;
  /** null = unlimited. */
  maxIssuesPerProject: number | null;
  /** Access to code agents (launch of runs on the platform key or BYOK). */
  allowAgents: boolean;
  /**
   * Guests per project, the OWNER NOT INCLUDED ("3 guests" = three people in
   * addition to yourself). `null` = unlimited.
   *
   * Collaboration is part of the product, not a paid capability. The Free plan
   * has a small team cap; every paid plan is unlimited.
   */
  maxMembersPerProject: number | null;
  /** Plan highlighted in the UI. */
  highlighted?: boolean;
}

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: "free",
    priceEurMonthly: 0,
    includedUsageUsd: 0.5,
    maxStorageBytes: 500 * 1024 * 1024, // 500 MB
    maxProjects: 2,
    maxIssuesPerProject: 300,
    allowAgents: true,
    maxMembersPerProject: 3,
  },
  {
    id: "cloud",
    priceEurMonthly: 14.4,
    includedUsageUsd: 15,
    maxStorageBytes: 10 * 1024 * 1024 * 1024, // 10 GB
    maxProjects: null,
    maxIssuesPerProject: null,
    allowAgents: true,
    maxMembersPerProject: null,
    highlighted: true,
  },
];
// An “Ultra” plan (~100-200 €, large usage budget) is considered: add it
// here + a Stripe price is enough, everything else is driven by these fields.

export const DEFAULT_BILLING_PLAN_ID: BillingPlanId = "free";

export function getBillingPlan(id: BillingPlanId): BillingPlan {
  return BILLING_PLANS.find((plan) => plan.id === id) ?? BILLING_PLANS[0];
}

/**
 * The plan ids of the two paid plans that Cloud replaced (MIN-1040). A stored
 * value, an admin override or the metadata of a Checkout session opened before
 * the change may still carry one: each reads as Cloud.
 */
const LEGACY_PAID_PLAN_IDS: ReadonlySet<string> = new Set(["go", "pro"]);

export function coerceBillingPlanId(value: unknown): BillingPlanId | null {
  if (typeof value !== "string") return null;
  if (LEGACY_PAID_PLAN_IDS.has(value)) return "cloud";
  return BILLING_PLANS.some((plan) => plan.id === value)
    ? (value as BillingPlanId)
    : null;
}

/** Rank to compare plans (upgrade vs manage in the UI). */
export function billingPlanRank(id: BillingPlanId): number {
  return BILLING_PLANS.findIndex((plan) => plan.id === id);
}

/**
 * The plan to PROPOSE to someone who has exhausted their usage budget: the
 * first plan above theirs that actually gives MORE budget and allows agents.
 * `null` means there is none: the user is at the top of the ladder, and the
 * exhausted-budget card must only suggest waiting or switching to BYOK.
 * Proposing an upgrade that does not exist would be a dead end.
 *
 * A new plan added to `BILLING_PLANS` is offered here with nothing else to wire.
 */
export function nextBillingPlanId(current: BillingPlanId): BillingPlanId | null {
  const budget = getBillingPlan(current).includedUsageUsd;
  const better = BILLING_PLANS.slice(billingPlanRank(current) + 1).find(
    (plan) => plan.allowAgents && plan.includedUsageUsd > budget,
  );
  return better?.id ?? null;
}

// ── Annual billing ───────────────────────────────────────────────────────────

/**
 * Fallback yearly discount: 10 months charged for 12. Like `priceEurMonthly`,
 * it only applies when the Stripe prices cannot be read.
 */
export const ANNUAL_FREE_MONTHS = 2;
export const ANNUAL_BILLED_MONTHS = 12 - ANNUAL_FREE_MONTHS;

/** What one plan costs, tax included, in EUR, per billing interval. */
export interface PlanPrice {
  month: number;
  year: number;
}

/** The prices of every plan, as the interface displays them. */
export type PlanPrices = Record<BillingPlanId, PlanPrice>;

/** The prices shown when Stripe does not provide them. */
export function defaultPlanPrices(): PlanPrices {
  const prices = {} as PlanPrices;
  for (const plan of BILLING_PLANS) {
    prices[plan.id] = {
      month: plan.priceEurMonthly,
      // In cents: 14.4 is not exact in binary.
      year: Math.round(plan.priceEurMonthly * 100 * ANNUAL_BILLED_MONTHS) / 100,
    };
  }
  return prices;
}

/** Equivalent monthly cost of a yearly price, rounded to the nearest cent. */
export function annualMonthlyEquivalentEur(price: PlanPrice): number {
  return Math.round((price.year / 12) * 100) / 100;
}

/**
 * Whole months a yearly subscription saves, when every paid plan saves the
 * same number. `null` otherwise: the "N months free" label would then be
 * false for at least one plan, so the interface shows none.
 */
export function annualFreeMonths(prices: PlanPrices): number | null {
  let shared: number | null = null;
  for (const plan of BILLING_PLANS) {
    const { month, year } = prices[plan.id];
    if (month <= 0) continue;
    // In cents: 14.4 is not exact in binary.
    const free = 12 - Math.round(year * 100) / Math.round(month * 100);
    if (!Number.isInteger(free) || free < 1) return null;
    if (shared !== null && shared !== free) return null;
    shared = free;
  }
  return shared;
}

// ── Usage display segments ───────────────────────────────────────────────────

export interface UsageSegment {
  id: UsageSegmentId;
  features: BillableFeature[];
  /** Tailwind class of bar filling + legend patch. */
  barClass: string;
}

/**
 * The grouping shown to the user ("5% on routines, 2% on dictation..."): the
 * unified bar of the header and the billing page tile these segments in this
 * order. Which segment a feature belongs to is declared in `lib/ai-features.ts`.
 *
 * - Routines get their own colour because a routine is a subscription left to
 *   run, not a gesture: "what ate my budget this month?" only has an answer if
 *   the two are read apart.
 * - Web search is a Numo tool and anecdotal in cost, so it sits with Numo
 *   rather than adding a colour for a few cents. The Auto router only
 *   classifies Numo requests (MIN-1097), so its cost is part of talking to Numo.
 * - Feedback holds the triage of a post, its dictation and the embeddings that
 *   only serve it (duplicate detection on the public board): it is the line
 *   that answers "what does the board cost?".
 * - Automations hold what minddy fills in or writes for a gesture of yours:
 *   Smart Assign (MIN-31) and Smart Fill (MIN-260) at ticket creation, the
 *   decision layer behind them, and merge messages. They are armed separately
 *   but their cost is read together: "what does it cost me to stop filling in
 *   my tickets?".
 */
export const USAGE_SEGMENTS: UsageSegment[] = [
  { id: "routines", features: featuresOfSegment("routines"), barClass: "bg-sky-500" },
  { id: "numo", features: featuresOfSegment("numo"), barClass: "bg-blue-500" },
  { id: "dictation", features: featuresOfSegment("dictation"), barClass: "bg-amber-500" },
  { id: "feedback", features: featuresOfSegment("feedback"), barClass: "bg-emerald-500" },
  { id: "automations", features: featuresOfSegment("automations"), barClass: "bg-fuchsia-500" },
  { id: "pr_security", features: featuresOfSegment("pr_security"), barClass: "bg-usage-security" },
];

/**
 * What common AI work costs, in gross USD: the production averages of December
 * 2026 (about 0.014 per question to Numo; about 0.0008 per issue created with
 * Smart Fill, its relations and assignee included), rounded up so that a plan
 * never promises more than it covers. Measure again when the models change.
 */
const TYPICAL_COST_USD = { numoQuestion: 0.02, filledIssue: 0.001 };

/** What the monthly AI budget of a plan pays for, if spent on one kind of work. */
export function typicalMonthlyAiUse(plan: BillingPlan): { issues: number; questions: number } {
  return {
    issues: Math.round(plan.includedUsageUsd / TYPICAL_COST_USD.filledIssue),
    questions: Math.round(plan.includedUsageUsd / TYPICAL_COST_USD.numoQuestion),
  };
}

/** Multiple usage of a plan vs. Free (“10× more usage”) — for the UI, which
    speaks in percentages and multiples, never in USD amounts. */
export function usageMultiplierVsFree(plan: BillingPlan): number {
  const free = getBillingPlan("free");
  if (free.includedUsageUsd <= 0) return 1;
  return Math.round(plan.includedUsageUsd / free.includedUsageUsd);
}
