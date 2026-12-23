import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { localizedHref } from "@/lib/locale-href";
import { getPlanPrices } from "@/lib/server/plan-prices";
import { TEXT } from "./landing-layout";
import { PricingPlans } from "./pricing-plans";

/** The landing shows the plans; the comparison table stays on the pricing page. */
export async function SectionPricingTeaser() {
  const [t, locale, prices] = await Promise.all([getTranslations("LandingPage"), getLocale(), getPlanPrices()]);
  return (
    <section id="pricing" aria-labelledby="pricing-title" className={`${TEXT} scroll-mt-20 py-20 lg:pt-[150px] lg:pb-16`}>
      <div className="mb-16 flex flex-col lg:mb-24 lg:items-center lg:text-center">
        <h2 id="pricing-title" className="text-[2.5rem] leading-[1.05] font-medium tracking-[-0.05em] text-balance lg:text-[64px]">{t("plansTitle")}</h2>
        <p className="mt-5 max-w-[760px] text-lg leading-normal text-pretty text-muted-foreground lg:text-xl">{t("plansSubtitle")}</p>
        <Link
          href={localizedHref("/pricing", locale as Locale)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 self-start rounded-sm text-[17px] font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:self-center"
        >
          {t("plansLink")}
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0" aria-hidden />
        </Link>
      </div>
      <PricingPlans prices={prices} headingLevel={3} />
    </section>
  );
}
