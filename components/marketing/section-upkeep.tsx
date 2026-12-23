import { getTranslations } from "next-intl/server";
import { BandCard } from "./band-card";
import { BAND_TONES } from "./card-tones";
import { SmartFillFigure } from "./figures/smart-fill";
import { SECTION_TITLE, WIDE } from "./landing-layout";
import { StatusRules } from "./status-rules";

/** How an issue stays up to date: Smart Fill writes its fields, the repository moves its status. */
export async function SectionUpkeep() {
  const t = await getTranslations("LandingPage");
  return (
    <section aria-labelledby="upkeep-title" className="pt-16 lg:pt-28">
      <h2 id="upkeep-title" className={`${SECTION_TITLE} mb-9 lg:mb-14`}>{t("upkeepTitle")}</h2>
      <div className={`${WIDE} grid gap-3 lg:grid-cols-[568fr_776fr] lg:gap-4`}>
        <BandCard tone="butter" title={t("fill_title")} body={t("fill_body")}>
          <SmartFillFigure className="px-6 pt-8 pb-9 lg:px-11 lg:pt-10 lg:pb-11" />
        </BandCard>
        <article className={`flex flex-col rounded-[28px] p-3.5 lg:rounded-[40px] lg:p-5 ${BAND_TONES.sage}`}>
          <div className="px-2.5 pt-2.5 pb-8 lg:max-w-[620px] lg:px-6 lg:pt-6 lg:pb-10">
            <h3 className="text-[28px] leading-[1.12] font-medium tracking-[-0.04em] text-balance text-foreground lg:text-[32px]">{t("status_title")}</h3>
            <p className="mt-2.5 text-base leading-normal font-medium text-pretty lg:text-lg">{t("status_body")}</p>
          </div>
          <StatusRules className="lg:flex lg:grow lg:flex-col" />
        </article>
      </div>
    </section>
  );
}
