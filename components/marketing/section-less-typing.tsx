import { getTranslations } from "next-intl/server";
import { BandCard } from "./band-card";
import { NumoChat } from "./figures/numo-chat";
import { RoutinesHome } from "./figures/routines-home";
import { SmartFillFigure } from "./figures/smart-fill";
import { SECTION_TITLE, WIDE } from "./landing-layout";

/** What minddy's own AI does with the board: fill an issue, answer, follow up. */
export async function SectionLessTyping() {
  const t = await getTranslations("LandingPage");
  return (
    <section id="ai" aria-labelledby="ai-title" className="scroll-mt-20 pt-24 lg:pt-44">
      <h2 id="ai-title" className={`${SECTION_TITLE} mb-9 lg:mb-14`}>{t("lessTitle")}</h2>
      <div className={`${WIDE} grid gap-3 lg:grid-cols-[776fr_568fr] lg:gap-4`}>
        <BandCard tone="butter" title={t("fill_title")} body={t("fill_body")} className="flex flex-col" figureClassName="flex-1">
          <SmartFillFigure className="h-[430px] px-3.5 lg:h-full lg:min-h-[420px] lg:px-14" />
        </BandCard>
        <BandCard tone="neutral" title={t("numo_title")} body={t("numo_body")}>
          <NumoChat className="mx-4 mt-6 mb-4 lg:mx-14 lg:mt-7 lg:mb-10" />
        </BandCard>
        <BandCard
          tone="sage"
          title={t("routine_title")}
          body={t("routine_body")}
          className="lg:col-span-2 lg:grid lg:grid-cols-[2fr_3fr]"
          textClassName="lg:max-w-[460px] lg:pb-11"
          figureClassName="lg:h-[500px]"
        >
          <RoutinesHome className="mx-3.5 mt-7 mb-3.5 lg:mx-0 lg:mt-11 lg:mr-11" />
        </BandCard>
      </div>
    </section>
  );
}
