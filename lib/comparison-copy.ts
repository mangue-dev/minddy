import type { Locale } from "@/i18n/config";
import { getBillingPlan, type PlanPrices } from "@/lib/billing-plans";
import type { Comparison, ComparisonRow } from "@/lib/comparisons";
import { formatStorageSize } from "@/lib/storage-usage";

/** What a comparison page and its Markdown version both work out from the catalog. */

type ComparisonKey =
  | "metaTitle" | "metaDescription" | "heroTitle" | "heroSubtitle" | "stayTitle"
  | `reason_${string}_title` | `reason_${string}_body` | `stay_${number}` | `them_${ComparisonRow}`;

export type ComparisonCopy = (key: ComparisonKey, values?: Record<string, string | number>) => string;

/**
 * A comparison's own texts. Each namespace holds the keys its entry of
 * `COMPARISONS` names, so next-intl cannot type them across comparisons;
 * `lib/comparisons.test.ts` checks that every one exists.
 */
export function comparisonCopy(translator: unknown): ComparisonCopy {
  return translator as ComparisonCopy;
}

function money(value: number, currency: "EUR" | "USD", locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", trailingZeroDisplay: "stripIfInteger" }).format(value);
}

/** minddy's own figures, from the billing model rather than from the catalogs. */
export function comparisonFacts(prices: PlanPrices, locale: Locale) {
  const free = getBillingPlan("free");
  const cloud = getBillingPlan("cloud");
  return {
    price: money(prices.cloud.month, "EUR", locale),
    projects: free.maxProjects ?? 0,
    issues: free.maxIssuesPerProject ?? 0,
    guests: free.maxMembersPerProject ?? 0,
    freeStorage: formatStorageSize(free.maxStorageBytes, locale),
    cloudStorage: formatStorageSize(cloud.maxStorageBytes, locale),
  };
}

const TEAM_SIZES = [3, 5, 10, 15] as const;

/** The monthly bill of a few team sizes, each product in its own currency. */
export function seatPrices(seats: NonNullable<Comparison["seats"]>, prices: PlanPrices, locale: Locale) {
  return TEAM_SIZES.map((people) => ({
    people,
    minddy: money(prices.cloud.month, "EUR", locale),
    them: money(people * seats.usdPerUser, "USD", locale),
  }));
}

/** The numbers of a comparison's `stay_<n>` keys. */
export function stayPoints(comparison: Comparison): number[] {
  return Array.from({ length: comparison.stays }, (_, index) => index + 1);
}
