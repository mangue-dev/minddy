import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { getResolvedBilling } from "@/lib/server/billing-accounts";
import { getUsagePeriod } from "@/lib/server/usage";
import { isManagedAiEnabled } from "@/lib/managed-services";
import { buildUsageDays, buildUsageTiers, type DailyUsageRow, type TierUsageRow } from "@/lib/usage-analytics";
import { AI_TASK_TIERS } from "@/lib/ai-router";
import type { UsageAnalyticsResponse } from "@/lib/billing-types";
import { forecastUsage, type UsageForecast } from "@/lib/usage-forecast";

export async function getUsageAnalytics(
  userId: string,
): Promise<UsageAnalyticsResponse> {
  const billing = await getResolvedBilling(userId);
  const period = await getUsagePeriod(userId, billing);
  const observedAt = new Date().toISOString();
  const response: UsageAnalyticsResponse = {
    periodStart: period.start,
    periodEnd: period.end,
    observedAt,
    includedUsd: isManagedAiEnabled() ? billing.plan.includedUsageUsd : 0,
    days: [],
    tiers: AI_TASK_TIERS.map((id) => ({ id, usd: 0 })),
  };
  if (!isManagedAiEnabled()) return response;
  const until = new Date(
    Math.min(Date.parse(period.end), Date.parse(observedAt)),
  ).toISOString();
  const window = { p_user_id: userId, p_since: period.start, p_until: until };
  const [{ data, error }, tiers] = await Promise.all([
    getServiceClient().rpc("get_user_usage_daily", window),
    getServiceClient().rpc("get_user_usage_by_tier", window),
  ]);
  if (error) throw new Error(error.message);
  // The split by task type is a detail: a database without it yet keeps the chart.
  if (tiers.error) console.error("[usage-analytics] tier split failed:", tiers.error.message);
  else response.tiers = buildUsageTiers((tiers.data ?? []) as TierUsageRow[]);
  response.days = buildUsageDays(
    (data ?? []) as DailyUsageRow[],
    period.start,
    period.end,
    observedAt,
  );
  return response;
}

/**
 * Where the user's AI budget is heading by the reset (MIN-946), from the same
 * daily usage the billing chart draws. `null` without managed AI or budget.
 */
export async function getUsageForecast(
  userId: string,
): Promise<UsageForecast | null> {
  const analytics = await getUsageAnalytics(userId);
  return forecastUsage({
    days: analytics.days,
    includedUsd: analytics.includedUsd,
    periodStart: analytics.periodStart,
    periodEnd: analytics.periodEnd,
    observedAt: analytics.observedAt,
  });
}
