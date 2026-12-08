"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  formatBudgetPercent,
  useBillingSummary,
  useBillingUsageAnalytics,
} from "@/lib/use-billing-query";
import type { AiTaskTier } from "@/lib/ai-router";
import type { MessageKey } from "@/lib/i18n-keys";

const TIER_LABELS: Record<AiTaskTier, MessageKey<"Billing">> = {
  light: "tierLight",
  standard: "tierStandard",
  complex: "tierComplex",
};

/**
 * The member's text work by difficulty (MIN-1097): the share of the budget
 * each task tier used this period. The models behind each tier stay out of
 * sight: they are the instance's choice and can change at any time.
 */
export function UsageTierBreakdown() {
  const t = useTranslations("Billing");
  const locale = useLocale();
  const { usage } = useBillingSummary();
  const { data } = useBillingUsageAnalytics(usage);
  const tiers = (data?.tiers ?? []).filter((tier) => tier.usd > 0);
  if (tiers.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-border pt-4">
      <h3 className="text-sm font-medium">{t("tierTitle")}</h3>
      <p className="text-xs text-muted-foreground">{t("tierHint")}</p>
      <ul className="space-y-2">
        {tiers.map((tier) => (
          <li key={tier.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{t(TIER_LABELS[tier.id])}</span>
            <span className="shrink-0 tabular-nums">
              {formatBudgetPercent(tier.usd, data?.includedUsd ?? 0, locale)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
