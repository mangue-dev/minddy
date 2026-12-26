import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import {
  USAGE_SEGMENTS,
  type BillableFeature,
  type UsageSegmentId,
} from "@/lib/billing-plans";
import {
  getResolvedBilling,
  readBillingAccountRow,
  shouldUseStripePlan,
  type BillingAccountRead,
  type ResolvedBilling,
} from "@/lib/server/billing-accounts";
import { resolveUsageWindow } from "@/lib/billing-cycle";
import { isPlanLimitError, PlanLimitError } from "@/lib/server/plan-limit-error";
import type { AiSurface, ByokModelKey } from "@/lib/ai-surfaces";
import { usesByokForSurface } from "@/lib/server/byok-usage";
import { isBudgetExhausted, roundUsd } from "@/lib/usage-math";
import { isManagedAiEnabled, sharedAiSource } from "@/lib/managed-services";
import { effectiveInstanceUsagePlan } from "@/lib/server/instance-usage-plans";
import { afterOrNow } from "@/lib/server/after-safe";
import { notifyUsageLimitReached } from "@/lib/server/product-email/alerts";

/**
 * Usage budget (MIN-72): the amount a user spent in the current window,
 * aggregated from the `ai_usage` ledger (gross cost in USD, by feature).
 *
 * Window: the Stripe billing cycle for subscribers (an annual plan resets
 * monthly), otherwise the UTC calendar month. It is bounded by the
 * `agent_quota_resets` watermark (an admin reset to zero, which applies to the
 * whole budget, not just agents). That watermark is a REGISTER: several resets
 * can coexist over one period, and the MOST RECENT one starts the window.
 *
 * Enforcement: `ensureUsageBudget` runs as a PRE-FLIGHT check before each
 * costly action. Recording stays post hoc and best effort (`recordAiUsage`
 * never throws), so a slight overrun on the last action is accepted, as in
 * Claude and ChatGPT. There is no 5 h or weekly window in v1; session rate
 * limits remain the anti-burst guard.
 *
 * On a self-hosted instance the same checks apply the usage plan an
 * administrator gave the account (MIN-864) to the instance AI: its monthly
 * cap, or no access at all. An account without a plan is unlimited and
 * nothing is read for it beyond the cached plan list. The ledger only holds
 * calls of the shared AI (calls on a personal key are never recorded), so the
 * same sum counts what the plan caps.
 */

export interface UsagePeriod {
  start: string;
  end: string;
}

export interface UserUsage {
  billing: ResolvedBilling;
  period: UsagePeriod;
  usedUsd: number;
  byFeature: Partial<Record<BillableFeature, number>>;
}

function monthWindow(now = new Date()): UsagePeriod {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * The BILLING PERIOD of this user, before any watermark. It bounds the reset
 * register ("how many resets were already granted in this period?"), where
 * `getUsagePeriod` answers "since when do we count?".
 *
 * It is the Stripe cycle as soon as an ACTIVE subscription has its dates,
 * whatever the source of the effective plan: an admin override can coexist with
 * a real subscription, and the cycle (not the calendar month) then bounds usage.
 * An annual plan uses a MONTHLY subcycle, so usage resets monthly.
 */
export function getBillingWindow(billing: ResolvedBilling): UsagePeriod {
  const account = billing.account;
  if (
    account?.stripe_current_period_start &&
    account.stripe_current_period_end &&
    shouldUseStripePlan(account.stripe_subscription_status)
  ) {
    const window = resolveUsageWindow({
      periodStart: account.stripe_current_period_start,
      periodEnd: account.stripe_current_period_end,
    });
    if (window) return window;
  }
  return monthWindow();
}

/**
 * The last watermark placed on this account.
 *
 * `agent_quota_resets` is a REGISTER: an admin can place several in one period,
 * and the MOST RECENT reset sets the start of the counted window; earlier ones
 * are already behind it and release nothing more.
 */
export async function latestQuotaResetAt(userId: string): Promise<string | null> {
  const service = getServiceClient();
  const { data } = await service
    .from("agent_quota_resets")
    .select("reset_at")
    .eq("user_id", userId)
    .order("reset_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { reset_at?: string } | null)?.reset_at ?? null;
}

/** The window counted by this user's budget. */
export async function getUsagePeriod(
  userId: string,
  billing: ResolvedBilling
): Promise<UsagePeriod> {
  const { start, end } = getBillingWindow(billing);
  const resetAt = await latestQuotaResetAt(userId);
  return usagePeriodAfterReset({ start, end }, resetAt);
}

function usagePeriodAfterReset(
  { start, end }: UsagePeriod,
  resetAt: string | null,
): UsagePeriod {
  return { start: resetAt && resetAt > start ? resetAt : start, end };
}

interface UsageRpcRow {
  feature: string;
  cost: number | string;
  calls: number;
  runs: number;
}

/**
 * The side-effect-free reads that open a usage summary: the stored billing
 * account and the latest quota reset. A route can start them while the live
 * session check runs and pass them to `getUserUsage` once authorized.
 */
export interface UserUsageInputs {
  account: BillingAccountRead;
  resetAt: string | null;
}

export async function readUserUsageInputs(userId: string): Promise<UserUsageInputs> {
  const [account, resetAt] = await Promise.all([
    readBillingAccountRow(userId),
    latestQuotaResetAt(userId),
  ]);
  return { account, resetAt };
}

/** Spent + breakdown by user feature on their current window. */
export async function getUserUsage(
  userId: string,
  inputs?: UserUsageInputs
): Promise<UserUsage> {
  // Resolve the billing window as soon as billing returns, while the
  // independent quota-reset query is already in flight.
  const [billingRead, resetRead] = await Promise.allSettled([
    getResolvedBilling(userId, inputs?.account).then((billing) => ({
      billing,
      window: getBillingWindow(billing),
    })),
    inputs ? Promise.resolve(inputs.resetAt) : latestQuotaResetAt(userId),
  ]);
  if (billingRead.status === "rejected") throw billingRead.reason;
  if (resetRead.status === "rejected") throw resetRead.reason;
  const { billing, window } = billingRead.value;
  const period = usagePeriodAfterReset(window, resetRead.value);

  const service = getServiceClient();
  const { data, error } = await service.rpc("get_user_usage_since", {
    p_user_id: userId,
    p_since: period.start,
  });
  if (error) throw new Error(error.message);

  const parsed = (data ?? {}) as {
    total_cost?: number | string;
    by_feature?: UsageRpcRow[];
  };
  const byFeature: Partial<Record<BillableFeature, number>> = {};
  for (const row of parsed.by_feature ?? []) {
    byFeature[row.feature as BillableFeature] = roundUsd(Number(row.cost) || 0);
  }

  return {
    billing,
    period,
    usedUsd: roundUsd(Number(parsed.total_cost) || 0),
    byFeature,
  };
}

/** Breaks `byFeature` across the display segments, in bar order. */
export function segmentizeUsage(
  byFeature: Partial<Record<BillableFeature, number>>
): Array<{ id: UsageSegmentId; usd: number }> {
  return USAGE_SEGMENTS.map((segment) => ({
    id: segment.id,
    usd: roundUsd(
      segment.features.reduce((sum, feature) => sum + (byFeature[feature] ?? 0), 0)
    ),
  }));
}

/**
 * The one answer of every budget check to a failed read: let the call through
 * and log a single line. A database outage must not shut down AI features or
 * background jobs; the per-account provider key cap (`managed-ai-key.ts`)
 * still bounds spending.
 */
export function budgetReadFailedOpen<T>(check: string, err: unknown, open: T): T {
  console.error(`[usage] ${check} budget check failed, allowing the call:`, (err as Error).message);
  return open;
}

/**
 * Pre-flight check: remaining budget → current usage; exhausted → 403
 * `usage_budget_exceeded`. Returns usage to avoid a second fetch, or `null`
 * when nothing was read (no budget applies, or the read failed open).
 */
export async function ensureUsageBudget(
  userId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<UserUsage | null> {
  if (isManagedAiEnabled()) return ensureManagedBudget(userId, surface, modelKeys);
  if (sharedAiSource() === "instance") return ensureInstancePlanBudget(userId, surface, modelKeys);
  return null;
}

async function ensureManagedBudget(
  userId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<UserUsage | null> {
  let usage: UserUsage;
  try {
    const [usageRead, byokRead] = await Promise.allSettled([
      getUserUsage(userId),
      surface && modelKeys
        ? usesByokForSurface(userId, surface, modelKeys)
        : Promise.resolve(false),
    ]);
    // Only a failed usage read fails open. A failed BYOK lookup counts as
    // "not BYOK", so it cannot lift a budget the usage read shows as spent.
    if (usageRead.status === "rejected") throw usageRead.reason;
    if (byokRead.status === "rejected") {
      console.error("[usage] BYOK lookup failed; enforcing the managed budget",
        byokRead.reason instanceof Error ? byokRead.reason.name : "unknown");
    }
    usage = usageRead.value;
    if (byokRead.status === "fulfilled" && byokRead.value) return usage;
  } catch (err) {
    return budgetReadFailedOpen("pre-flight", err, null);
  }
  const included = usage.billing.plan.includedUsageUsd;
  if (isBudgetExhausted(usage.usedUsd, included)) {
    if (included > 0) alertUsageLimit(userId, "managed", usage);
    throw new PlanLimitError("usage_budget_exceeded", {
      used: roundUsd(usage.usedUsd),
      included,
    });
  }
  noteForecast(userId, usage);
  return usage;
}

/**
 * The usage plan of a self-hosted instance (MIN-864). It caps the instance
 * AI only: a call that the account's own key serves passes whatever the plan
 * says. A failed read lets the call through, as for minddy Cloud.
 */
async function ensureInstancePlanBudget(
  userId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<UserUsage | null> {
  let plan: Awaited<ReturnType<typeof effectiveInstanceUsagePlan>>;
  try {
    plan = await effectiveInstanceUsagePlan(userId);
  } catch (err) {
    return budgetReadFailedOpen("usage plan", err, null);
  }
  if (!plan) return null;
  if (surface && modelKeys && (await byokLookupOrManaged(userId, surface, modelKeys))) return null;
  if (!plan.aiAccess || plan.monthlyCapUsd === null) {
    throw new PlanLimitError("usage_budget_exceeded", { used: 0, included: 0 }, "instanceUsagePlanNoAccess");
  }
  let usage: UserUsage;
  try {
    usage = await getUserUsage(userId);
  } catch (err) {
    return budgetReadFailedOpen("usage plan", err, null);
  }
  if (isBudgetExhausted(usage.usedUsd, plan.monthlyCapUsd)) {
    if (plan.monthlyCapUsd > 0) alertUsageLimit(userId, "instancePlan", usage);
    throw new PlanLimitError(
      "usage_budget_exceeded",
      { used: roundUsd(usage.usedUsd), included: plan.monthlyCapUsd },
      "instanceUsagePlanExhausted",
    );
  }
  return usage;
}

/**
 * Emails the account that its AI usage limit is reached (MIN-1217), once per
 * usage period, after the response: the refusal never waits on it.
 */
function alertUsageLimit(userId: string, source: "managed" | "instancePlan", usage: UserUsage): void {
  afterOrNow(() => notifyUsageLimitReached({
    userId, source, periodStart: usage.period.start, periodEnd: usage.period.end,
  }));
}

/** One note a period when the budget will not last, after the response (MIN-1354). */
function noteForecast(userId: string, usage: UserUsage): void {
  const included = usage.billing.plan.includedUsageUsd;
  if (included <= 0) return;
  afterOrNow(async () => {
    // Loaded here: the forecast reads this module's usage period.
    const { noteUsageForecast } = await import("@/lib/server/usage-forecast-note");
    await noteUsageForecast({
      userId, usedPercent: (usage.usedUsd / included) * 100, periodStart: usage.period.start,
    });
  });
}

/** Boolean variant for background jobs (cron feedback, smart assign). */
export async function hasUsageBudget(
  userId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  if (!isManagedAiEnabled()) {
    if (sharedAiSource() !== "instance") return true;
    try {
      await ensureInstancePlanBudget(userId, surface, modelKeys);
      return true;
    } catch (err) {
      if (isPlanLimitError(err)) return false;
      return budgetReadFailedOpen("background", err, true);
    }
  }
  if (surface && modelKeys && (await byokLookupOrManaged(userId, surface, modelKeys))) return true;
  try {
    const usage = await getUserUsage(userId);
    const left = !isBudgetExhausted(usage.usedUsd, usage.billing.plan.includedUsageUsd);
    if (left) noteForecast(userId, usage);
    return left;
  } catch (err) {
    return budgetReadFailedOpen("background", err, true);
  }
}

/**
 * The usage plan alone (MIN-864), for a call that minddy Cloud leaves to its
 * per-account key cap: false only on a self-hosted instance whose plan
 * refuses the call. Without a surface the call is known to run on the
 * instance AI, so the account's own keys lift nothing.
 */
export async function hasInstancePlanBudget(
  userId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  if (isManagedAiEnabled() || sharedAiSource() !== "instance") return true;
  return hasUsageBudget(userId, surface, modelKeys);
}

/** A failed BYOK lookup counts as "not BYOK", as in `ensureUsageBudget`. */
async function byokLookupOrManaged(
  userId: string,
  surface: AiSurface,
  modelKeys: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  try {
    return await usesByokForSurface(userId, surface, modelKeys);
  } catch (err) {
    console.error("[usage] BYOK lookup failed; enforcing the budget",
      err instanceof Error ? err.name : "unknown");
    return false;
  }
}

/**
 * Budget of the OWNER of a project, for the feedback board AI (cron, public
 * posts): the owner pays, not the visitor. An unknown project or a failed read
 * lets the call through: never break a public flow on a doubt.
 */
export async function ownerHasUsageBudget(
  projectId: string,
  surface?: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  try {
    const service = getServiceClient();
    const { data, error } = await service
      .from("projects")
      .select("owner_id")
      .eq("id", projectId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const ownerId = (data as { owner_id?: string } | null)?.owner_id;
    if (!ownerId) return true;
    return await hasUsageBudget(ownerId, surface, modelKeys);
  } catch (err) {
    return budgetReadFailedOpen("project owner", err, true);
  }
}
