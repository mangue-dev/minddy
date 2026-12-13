import type { AiTaskTier } from "@/lib/ai-router";
import type { BillingPlanId, PlanPrices, UsageSegmentId } from "@/lib/billing-plans";
import type { UsageHistoryFeature } from "@/lib/usage-features";
import type { StorageUsage } from "@/lib/storage-usage";

/**
 * Response forms for billing routes (MIN-72), shared server/client.
 * `GET /api/billing` → BillingStatusResponse · `GET /api/billing/usage` →
 * UsageSummaryResponse.
 */

export interface BillingStatusResponse {
  planId: BillingPlanId;
  source: "admin_override" | "stripe" | "default";
  /** Present only while an admin override is active. */
  adminOverride: {
    /** null means that the override has no time limit. */
    expiresAt: string | null;
    /** Plan that applies when the override is removed or expires. */
    basePlanId: BillingPlanId;
  } | null;
  /** Stripe service actually operated by this instance. */
  managedBilling: boolean;
  /** AI quota actually operated by this instance. */
  managedAi: boolean;
  stripeConfigured: boolean;
  /** Before-tax prices of every plan, read from Stripe when it is configured. */
  planPrices: PlanPrices;
  subscription: {
    status: string | null;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: string | null;
  } | null;
}

export interface UsageHistoryEntry {
  runId: string;
  /** Display segment (agents = LLM + sandbox merged) — icon and color. */
  segmentId: UsageSegmentId;
  /**
   * The exact feature of the run, when we know how to name it: it is SHE that the line
   * displays (“Smart-fill”, not “Automations”). `null` on a feature
   * that the UI does not know — the display then falls back to the name of the segment.
   */
  feature: UsageHistoryFeature | null;
  at: string;
  projectName: string | null;
  /** Gross USD cost of the run — the UI converts it to a % of the budget, never displayed as is. */
  usd: number;
}

/** `GET /api/billing/usage-history` — runs of the current window, paginated. */
export interface UsageHistoryResponse {
  total: number;
  entries: UsageHistoryEntry[];
}

export interface UsageDay {
  /** UTC calendar day; partial days are bounded by the effective usage window. */
  day: string;
  usd: number;
  segments: Array<{ id: UsageSegmentId; usd: number }>;
}

/** Full-window aggregates, independent of history pagination. */
export interface UsageAnalyticsResponse {
  periodStart: string;
  periodEnd: string;
  observedAt: string;
  includedUsd: number;
  days: UsageDay[];
  /**
   * Spend per task tier of the Auto router (MIN-1097), in tier order. The
   * member reads the kind of work, never the models that did it.
   */
  tiers: Array<{ id: AiTaskTier; usd: number }>;
}

export interface UsageSummaryResponse {
  planId: BillingPlanId;
  managedBilling: boolean;
  managedAi: boolean;
  /**
   * The usage plan that caps this account's instance AI on a self-hosted
   * instance (MIN-864). `null` everywhere else, and for an unlimited account,
   * which then sees no usage indicator. The budget fields below follow it.
   */
  instancePlan: { name: string } | null;
  /** Monthly usage budget included (USD, gross cost). */
  includedUsd: number;
  usedUsd: number;
  remainingUsd: number;
  periodStart: string;
  /** End of current window = date of next reset. */
  nextResetAt: string;
  /** Breakdown by display segment, in order of USAGE_SEGMENTS. */
  segments: Array<{ id: UsageSegmentId; usd: number }>;
  limits: {
    maxProjects: number | null;
    projectsUsed: number;
    maxIssuesPerProject: number | null;
    allowAgents: boolean;
    /** Guests per project, owner not included. `null` = unlimited. */
    maxMembersPerProject: number | null;
  };
}

/** `GET /api/billing/storage` (MIN-1045). */
export interface StorageUsageResponse {
  /** `null` without managed billing, or when the database could not be read. */
  storage: StorageUsage | null;
}
