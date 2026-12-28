"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import McpLogo from "@lobehub/icons/es/MCP/components/Mono";
import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { AGENTS_ICON as AgentsIcon, SMART_FILL_ICON } from "@/components/feature-icons";
import { NumoFace } from "@/components/numo-face";
import {
  BILLING_PLANS, annualFreeMonths, annualMonthlyEquivalentEur,
  type BillingInterval, type PlanPrices,
} from "@/lib/billing-plans";
import { signupHref } from "@/lib/env";
import { planLimitLabels } from "@/lib/plan-features";
import { useAnalytics } from "@/lib/use-analytics";
import { useTrackView } from "@/lib/use-track-view";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";

const PLAN_LABEL_KEYS = { free: "planFree", cloud: "planCloud" } as const;

const CTA_TONES = {
  free: "bg-foreground text-background hover:bg-foreground/85",
  cloud: cn(BAND_TONES.brand, "hover:bg-[#6049b3]"),
} as const;

/**
 * The two plans side by side. Prices come from Stripe through the server
 * parent, limits from the billing model; signup remains the only purchase
 * entry.
 *
 * With `header`, the monthly/yearly choice sits beside it; without one, the
 * plans show their monthly price alone (the landing).
 */
export function PricingPlans({ prices, headingLevel = 3, header }: {
  prices: PlanPrices;
  headingLevel?: 2 | 3;
  header?: ReactNode;
}) {
  const t = useTranslations("Billing");
  const tl = useTranslations("Landing");
  const locale = useLocale();
  const { track } = useAnalytics();
  const [interval, setInterval] = useState<BillingInterval>("month");
  useTrackView(true, "pricing", () => track("pricing_viewed", { surface: "marketing" }));
  const PlanHeading = headingLevel === 2 ? "h2" : "h3";
  const freeMonths = annualFreeMonths(prices);
  const euros = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" }).format(value);

  return (
    <div>
      {header && (
        <div className="mb-14 grid gap-8 lg:mb-22 lg:grid-cols-3 lg:items-end lg:gap-6">
          <div className="lg:col-span-2">{header}</div>
          <div className="flex h-12 w-full rounded-full bg-foreground/6 p-1 text-[15px] font-medium sm:w-fit">
            {(["month", "year"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={interval === value}
                onClick={() => setInterval(value)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 rounded-full px-4 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-[18px]",
                  interval === value ? "bg-background text-foreground dark:bg-foreground/15" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(value === "month" ? "billingMonthly" : "billingYearly")}
                {value === "year" && freeMonths !== null && (
                  <span className="text-primary">{t("yearlySavings", { count: freeMonths })}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {BILLING_PLANS.map((plan) => {
          const isFree = plan.id === "free";
          const yearly = interval === "year" && !isFree;
          return (
            <article key={plan.id} className="min-w-0 py-14 first:pt-0 last:pb-0 lg:px-20 lg:py-0 lg:first:pl-10 lg:last:pr-10">
              <div className="@container">
                <PlanHeading className="text-2xl font-medium tracking-[-0.03em] lg:text-[28px]">{t(PLAN_LABEL_KEYS[plan.id])}</PlanHeading>
                <p className="mt-3 -ml-[0.04em] text-[88px] leading-none font-medium tracking-[-0.07em] tabular-nums lg:mt-4 lg:text-[110px]">
                  {euros(yearly ? annualMonthlyEquivalentEur(prices[plan.id]) : prices[plan.id].month)}
                </p>
                <p className="mt-4 text-base text-pretty text-muted-foreground lg:mt-5 lg:text-[17px]">
                  {isFree ? t("forever") : yearly ? tl("priceCloudYearNote", { total: euros(prices[plan.id].year) }) : tl("priceCloudNote")}
                </p>
                <Link
                  href={signupHref()}
                  onClick={() => track("plan_cta_clicked", { plan_id: plan.id, interval, current_plan_id: "anonymous" })}
                  className={cn(
                    "mt-4 flex h-14 items-center justify-center rounded-full px-6 text-[17px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:mt-7 lg:h-[60px] lg:text-lg",
                    CTA_TONES[plan.id],
                  )}
                >
                  {tl(isFree ? "heroCtaPrimary" : "priceCloudCta")}
                </Link>
                <p className="mt-3 text-center text-sm text-pretty text-muted-foreground lg:text-[15px]">
                  {tl(isFree ? "priceFreeAssurance" : "priceCloudAssurance")}
                </p>
                {/* One line where the four fit in every language, two by two otherwise. */}
                <ul className="mt-6 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-4 border-b border-border pb-7 text-[16px] font-medium whitespace-nowrap @[30rem]:flex @[30rem]:justify-between @[30rem]:gap-x-3 lg:mt-10">
                  <li className="flex items-center gap-2"><AgentsIcon className="w-7 shrink-0" />{tl("navMenu_agents_title")}</li>
                  <li className="flex items-center gap-2"><NumoFace outlineWidth={3} className="w-7 shrink-0" />Numo</li>
                  <li className="flex items-center gap-2"><HugeiconsIcon icon={SMART_FILL_ICON} className="mx-0.5 size-6 shrink-0 @[30rem]:mx-0" aria-hidden />Smart Fill</li>
                  <li className="flex items-center gap-2"><McpLogo size={22} className="mx-[3px] shrink-0 @[30rem]:mx-0" aria-hidden />MCP</li>
                </ul>
                <ul className="mt-6 space-y-3 text-base font-medium lg:mt-7 lg:text-[17px]">
                  {planLimitLabels(plan, t, locale).map((label) => (
                    <li key={label} className="flex items-start gap-3">
                      <HugeiconsIcon icon={Tick02Icon} className="mt-[3px] size-[18px] shrink-0" aria-hidden />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
