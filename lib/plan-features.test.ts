import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { locales, type Locale } from "@/i18n/config";
import { BILLING_PLANS, defaultPlanPrices } from "./billing-plans";
import { comparisonFacts } from "./comparison-copy";
import { planLimitLabels, type PlanFeatureTranslator } from "./plan-features";

/** Free includes less than a gigabyte: its size has to be read in megabytes. */
const UNITS: Record<Locale, [megabyte: string, gigabyte: string]> = {
  en: ["MB", "GB"], fr: ["Mo", "Go"], de: ["MB", "GB"], es: ["MB", "GB"], it: ["MB", "GB"], "pt-BR": ["MB", "GB"],
};

/** The space Intl puts before a unit differs between locales. */
const plain = (text: string) => text.replace(/\s/gu, " ");

describe("the AI a plan includes", () => {
  it.each(locales)("reads as issues and questions, grouped for %s", async (locale) => {
    const messages = (await import(`../messages/${locale}.json`)).default;
    const t = createTranslator({ locale, messages, namespace: "Billing" }) as unknown as PlanFeatureTranslator;
    const [free, cloud] = BILLING_PLANS.map((plan) => plain(planLimitLabels(plan, t, locale)[0]));
    const number = (value: number) => plain(new Intl.NumberFormat(locale).format(value));

    expect(free).toContain(` ${number(500)} `);
    expect(free).toContain(` ${number(25)} `);
    expect(cloud).toContain(` ${number(15000)} `);
    expect(cloud).toContain(` ${number(750)} `);
    expect(`${free}${cloud}`).not.toMatch(/[$€]|USD/);
  });
});

describe("the storage a plan includes", () => {
  it.each(locales)("carries the unit that fits it in %s", async (locale) => {
    const messages = (await import(`../messages/${locale}.json`)).default;
    const t = createTranslator({ locale, messages, namespace: "Billing" }) as unknown as PlanFeatureTranslator;
    const [megabyte, gigabyte] = UNITS[locale];
    const [free, cloud] = BILLING_PLANS.map((plan) => plain(planLimitLabels(plan, t, locale).join("\n")));

    expect(free).toContain(`500 ${megabyte} `);
    expect(cloud).toContain(`10 ${gigabyte} `);

    const facts = comparisonFacts(defaultPlanPrices(), locale);
    expect(plain(facts.freeStorage)).toBe(`500 ${megabyte}`);
    expect(plain(facts.cloudStorage)).toBe(`10 ${gigabyte}`);
  });
});
