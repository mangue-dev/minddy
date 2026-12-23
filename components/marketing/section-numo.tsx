import { getTranslations } from "next-intl/server";
import { BandCard } from "./band-card";
import { NumoChat } from "./figures/numo-chat";
import { RoutinesHome } from "./figures/routines-home";
import { SECTION_TITLE, WIDE } from "./landing-layout";

/** minddy's own assistant: what it answers, and what it does on a schedule. */
export async function SectionNumo() {
  const t = await getTranslations("LandingPage");
  return (
    <section id="ai" aria-labelledby="ai-title" className="scroll-mt-20 pt-24 lg:pt-44">
      <h2 id="ai-title" className={`${SECTION_TITLE} mb-9 lg:mb-14`}>{t("numoTitle")}</h2>
      <div className={`${WIDE} grid gap-3 lg:grid-cols-[568fr_776fr] lg:gap-4`}>
        <BandCard tone="neutral" title={t("numo_title")} body={t("numo_body")}>
          <NumoChat className="mx-4 mt-6 mb-4 lg:mx-11 lg:mt-7 lg:mb-10" />
        </BandCard>
        <BandCard tone="sky" title={t("routine_title")} body={t("routine_body")} figureClassName="lg:h-[520px]">
          <RoutinesHome className="mx-3.5 mt-7 mb-3.5 lg:mx-11 lg:mt-9" />
        </BandCard>
      </div>
    </section>
  );
}
