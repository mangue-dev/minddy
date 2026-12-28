import { getLocale, getTranslations } from "next-intl/server";
import {
  BILLING_PLANS, annualFreeMonths, usageMultiplierVsFree,
  type BillingPlan, type PlanPrices,
} from "@/lib/billing-plans";
import { formatStorageSize } from "@/lib/storage-usage";
import { cn } from "@/lib/utils";
import { SECTION_TITLE, TEXT } from "./landing-layout";

/** What both plans include. Nothing on this list has a plan guard on the server. */
const INCLUDED = [
  { group: "projects", rows: ["views", "objectives", "cycles", "triage", "relations", "routines", "scratchpad", "inbox", "stats", "realtime"] },
  { group: "pages", rows: ["collaboration", "databases", "comments", "library"] },
  { group: "ai", rows: ["agents", "numo", "smartFill", "mcp", "dictation", "pr", "byok"] },
  { group: "feedback", rows: ["board", "moderation", "feedbackStatus", "sso"] },
  { group: "open", rows: ["share", "import", "api"] },
  { group: "apps", rows: ["desktop", "mobile"] },
] as const;

const PLAN_LABEL_KEYS = { free: "planFree", cloud: "planCloud" } as const;

/** What differs between the plans, read from the billing model, then what does not. */
export async function PricingComparison({ prices }: { prices: PlanPrices }) {
  const [t, tb, locale] = await Promise.all([getTranslations("Pricing"), getTranslations("Billing"), getLocale()]);
  const quantity = (value: number | null) => (value === null ? t("unlimited") : String(value));
  const freeMonths = annualFreeMonths(prices);
  const rows: { key: "projects" | "issues" | "members" | "usage" | "storage" | "annual"; value: (plan: BillingPlan) => string | null }[] = [
    { key: "projects", value: (plan) => quantity(plan.maxProjects) },
    { key: "issues", value: (plan) => quantity(plan.maxIssuesPerProject) },
    { key: "members", value: (plan) => quantity(plan.maxMembersPerProject) },
    { key: "usage", value: (plan) => `${usageMultiplierVsFree(plan)}×` },
    { key: "storage", value: (plan) => formatStorageSize(plan.maxStorageBytes, locale) },
    {
      key: "annual",
      value: (plan) => (plan.id === "free" ? null : freeMonths === null ? tb("included") : tb("yearlySavings", { count: freeMonths })),
    },
  ];

  return (
    <>
      <section aria-labelledby="pricing-comparison" className="pt-24 lg:pt-44">
        <h2 id="pricing-comparison" className={SECTION_TITLE}><span className="block max-w-[9.5em]">{t("comparisonTitle")}</span></h2>
        <div className={cn(TEXT, "mt-7 lg:mt-9")}>
          <table className="w-full table-fixed text-left text-base font-medium lg:text-[17px]">
            <colgroup>
              <col className="w-[47%] lg:w-[34%]" />
              <col className="w-[22%] lg:w-[34%]" />
              <col />
            </colgroup>
            <thead>
              <tr className="border-b border-border">
                <td />
                {BILLING_PLANS.map((plan) => (
                  <th key={plan.id} scope="col" className="h-14 pr-3 font-medium lg:h-17 lg:text-xl">{tb(PLAN_LABEL_KEYS[plan.id])}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, value }) => (
                <tr key={key} className="border-b border-border">
                  <th scope="row" className="h-14 py-2 pr-3 font-medium text-muted-foreground lg:h-17">{t(`row_${key}`)}</th>
                  {BILLING_PLANS.map((plan) => {
                    const cell = value(plan);
                    return (
                      <td key={plan.id} className="py-2 pr-3 tabular-nums">
                        {cell ?? <><span aria-hidden className="text-muted-foreground">—</span><span className="sr-only">{tb("notIncluded")}</span></>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="pricing-included" className={cn(TEXT, "pt-20 lg:pt-28")}>
        <h2 id="pricing-included" className="text-[26px] font-medium tracking-[-0.04em] lg:text-[32px]">{t("includedTitle")}</h2>
        {/* A phone opens one group at a time; a wide screen shows them all. */}
        <div className="faq-accordion mt-6 border-t border-border lg:hidden">
          {INCLUDED.map(({ group, rows: included }) => (
            <details key={group} name="pricing-included" className="border-b border-border">
              <summary className="flex h-16 cursor-pointer list-none items-center gap-2.5 rounded-lg text-lg font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                {t(`group_${group}`)}
                <span className="font-normal text-muted-foreground tabular-nums">{included.length}</span>
                <span aria-hidden className="relative mr-1 ml-auto size-4 shrink-0 text-muted-foreground">
                  <span className="absolute top-1/2 h-px w-full bg-current" />
                  <span className="faq-accordion-mark absolute left-1/2 h-full w-px bg-current" />
                </span>
              </summary>
              <ul className="space-y-2 pb-6 text-base font-medium text-muted-foreground">
                {included.map((key) => <li key={key}>{t(`row_${key}`)}</li>)}
              </ul>
            </details>
          ))}
        </div>
        <dl className="mt-9 hidden border-t border-border text-[17px] font-medium lg:block">
          {INCLUDED.map(({ group, rows: included }) => (
            <div key={group} className="grid grid-cols-[34%_1fr] border-b border-border py-7">
              <dt className="leading-9 text-muted-foreground">{t(`group_${group}`)}</dt>
              <dd>
                <ul className="grid grid-cols-2 gap-x-6">
                  {included.map((key) => <li key={key} className="leading-9">{t(`row_${key}`)}</li>)}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
