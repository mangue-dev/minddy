import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Github } from "@/components/git/provider-icons";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { FaqAskBox } from "@/components/marketing/faq-ask-box";
import { PRICING_FAQ_KEYS } from "@/components/marketing/faq-keys";
import { FigureScope } from "@/components/marketing/figure-scope";
import { QUIET_PILL, TEXT } from "@/components/marketing/landing-layout";
import { PageHeader } from "@/components/marketing/page-header";
import { PricingAi } from "@/components/marketing/pricing-ai";
import { PricingComparison } from "@/components/marketing/pricing-comparison";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { RelatedLinks } from "@/components/marketing/related-links";
import { SectionCta } from "@/components/marketing/section-cta";
import { StructuredData } from "@/components/marketing/structured-data";
import type { Locale } from "@/i18n/config";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";
import { localizedHref } from "@/lib/locale-href";
import { PRICING_RELATED } from "@/lib/related-pages";
import { publicPageMetadata } from "@/lib/seo";
import { getPlanPrices } from "@/lib/server/plan-prices";
import { cn } from "@/lib/utils";

/** Public Cloud plans, what differs between them, and billing questions. */

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "pricing", locale: (await getLocale()) as Locale });
}


export default async function PricingPage() {
  const [t, tl, locale, prices] = await Promise.all([
    getTranslations("Pricing"),
    getTranslations("Landing"),
    getLocale(),
    getPlanPrices(),
  ]);
  const faqItems = PRICING_FAQ_KEYS.map((key) => ({ key, question: t(`faq_${key}_q`), answer: t(`faq_${key}_a`) }));

  return (
    <>
      <StructuredData variant="pricing" />
      <section className={cn(TEXT, "pt-28 lg:pt-40")}>
        <PricingPlans prices={prices} headingLevel={2} header={<PageHeader title={t("heroTitle")} description={t("heroSubtitle")} />} />
      </section>

      <FigureScope><PricingAi /></FigureScope>
      <PricingComparison prices={prices} />

      <div className={cn(TEXT, "pt-20 lg:pt-36")}>
        <section aria-labelledby="pricing-ownership" className="flex flex-col gap-6 border-border lg:flex-row lg:items-center lg:justify-between lg:border-y lg:py-10">
          <div>
            <h2 id="pricing-ownership" className="text-[26px] leading-tight font-medium tracking-[-0.04em] text-balance lg:text-[28px]">{t("ownershipTitle")}</h2>
            <p className="mt-2 text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{t("ownershipBody")}</p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
            <a href={MINDDY_REPOSITORY_URL} className={QUIET_PILL}>
              <Github className="size-[18px]" aria-hidden />{tl("heroCtaSecondary")}
            </a>
            <Link href={localizedHref("/self-hosting/install", locale as Locale)} className={QUIET_PILL}>{tl("navMenu_selfHosting_title")}</Link>
          </div>
        </section>
        <RelatedLinks pages={PRICING_RELATED} className="mt-8" />
      </div>

      <section aria-labelledby="pricing-faq" className={cn(TEXT, "py-20 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-10 lg:pt-[150px] lg:pb-32")}>
        <h2 id="pricing-faq" className="mb-9 max-w-[5.3em] text-[2.5rem] leading-[1.06] font-medium tracking-[-0.05em] lg:text-[52px]">{tl("faqTitle")}</h2>
        <FaqAccordion items={faqItems} footer={<FaqAskBox section="pricing" />} />
      </section>

      <SectionCta />
    </>
  );
}
