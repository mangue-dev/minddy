import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import type { AdminCostRow, AdminFinance } from "@/lib/types";

/**
 * Cost tracking of the instance (MIN-92, MIN-829): the AI ledger aggregated
 * per day, feature, model and provider (MIN-852), over the chosen window and the one
 * before it. The Costs tab filters and charts it on the client. Revenue, MRR,
 * margin and the key caps left with the commercial dashboard.
 *
 * `usagePlan` narrows the ledger to the accounts of one usage plan of a
 * self-hosted instance, or to those without one (`none`), in the database
 * (MIN-864): the rows carry no account, so the client cannot.
 */

const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  payload: AdminFinance;
  expiresAt: number;
}
const cache = new Map<string, CacheEntry>();

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getFinanceSummary(options: {
  days: number;
  refresh?: boolean;
  /** A usage plan id, or `none` for the accounts without one. */
  usagePlan?: string | null;
}): Promise<AdminFinance> {
  const windowDays = Math.max(1, Math.min(365, options.days));
  const usagePlan = options.usagePlan ?? null;
  const cacheKey = `${windowDays}:${usagePlan ?? "all"}`;

  if (!options.refresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.payload;
  }

  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const windowStart = new Date(today - (windowDays - 1) * 86_400_000);
  // The breakdown also covers the window before, for the “vs previous
  // period” comparisons.
  const since = new Date(windowStart.getTime() - windowDays * 86_400_000);

  const { data, error } = usagePlan
    ? await getServiceClient().rpc("get_ai_cost_breakdown_for_usage_plan", {
      p_since: since.toISOString(),
      p_usage_plan: usagePlan,
      p_tz: "UTC",
    })
    : await getServiceClient().rpc("get_ai_cost_breakdown", {
      p_since: since.toISOString(),
      p_tz: "UTC",
    });
  if (error) throw new Error(error.message);
  const breakdown: AdminCostRow[] = ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    day: String(row.day),
    feature: String(row.feature),
    model: String(row.model ?? ""),
    provider: String(row.provider ?? ""),
    costUsd: Number(row.cost_usd) || 0,
    calls: Number(row.calls) || 0,
    promptTokens: Number(row.prompt_tokens) || 0,
    completionTokens: Number(row.completion_tokens) || 0,
    cachedTokens: Number(row.cached_tokens) || 0,
    unknownCostCalls: Number(row.unknown_cost_calls) || 0,
    computedCostCalls: Number(row.computed_cost_calls) || 0,
  }));

  const payload: AdminFinance = {
    windowDays,
    windowStartDay: isoDay(windowStart),
    breakdown,
    fetchedAt: new Date().toISOString(),
  };
  cache.set(cacheKey, { payload, expiresAt: Date.now() + CACHE_TTL_MS });
  return payload;
}
