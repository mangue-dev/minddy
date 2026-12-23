import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { MessageMultiple01Icon, Target02Icon } from "@hugeicons/core-free-icons";
import { CYCLE_ICON } from "@/components/feature-icons";
import { BandCard } from "./band-card";
import { IssueHistory } from "./figures/issue-history";
import { DatabasePage, WikiFigure } from "./figures/project-page";
import { SECTION_TITLE, TEXT, WIDE } from "./landing-layout";

const MORE = [
  { key: "objectives", icon: Target02Icon },
  { key: "cycles", icon: CYCLE_ICON },
  { key: "feedback", icon: MessageMultiple01Icon },
] as const;

/** What stays once the code is merged: the issue's history, the pages, the databases. */
export async function SectionProject() {
  const t = await getTranslations("LandingPage");
  return (
    <section id="tracker" aria-labelledby="tracker-title" className="scroll-mt-20 pt-24 lg:pt-44">
      <h2 id="tracker-title" className={`${SECTION_TITLE} mb-9 lg:mb-14`}>{t("allTitle")}</h2>
      <div className={`${WIDE} flex flex-col gap-3 lg:gap-4`}>
        <BandCard
          tone="lavender"
          size="lg"
          title={t("history_title")}
          body={t("history_body")}
          className="max-lg:h-[700px] lg:grid lg:h-[680px] lg:grid-cols-[minmax(0,1fr)_minmax(320px,32.5%)]"
          textClassName="lg:order-2 lg:self-center lg:py-0 lg:pr-5 lg:pl-0"
        >
          <IssueHistory className="mx-5 mt-9 h-full rounded-t-[25px] bg-card lg:mx-auto lg:mt-14 lg:w-[640px] lg:px-8 lg:pt-7" />
        </BandCard>
        <BandCard
          id="pages"
          tone="peach"
          size="xl"
          title={t("pages_title")}
          body={t("pages_body")}
          className="max-lg:h-[640px] lg:grid lg:h-[680px] lg:grid-cols-[minmax(300px,36.8%)_minmax(0,1fr)]"
          textClassName="lg:self-center lg:py-0 lg:pr-10 lg:pl-15"
        >
          <WikiFigure />
        </BandCard>
        <BandCard
          tone="sky"
          size="xl"
          title={t("db_title")}
          body={t("db_body")}
          textClassName="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,480px)] lg:items-center lg:gap-10 lg:px-15 lg:pt-15 lg:*:mt-0"
        >
          <DatabasePage className="mt-8 ml-5 rounded-tl-[20px] max-lg:h-[440px] lg:mx-15 lg:mt-20 lg:rounded-t-[20px]" />
        </BandCard>
      </div>
      <ul className={`${TEXT} mt-12 grid gap-9 lg:mt-[70px] lg:grid-cols-3 lg:gap-10`}>
        {MORE.map(({ key, icon }) => (
          <li key={key} className="flex gap-4 lg:flex-col lg:gap-5">
            <HugeiconsIcon icon={icon} className="size-6 shrink-0" aria-hidden />
            <div className="lg:max-w-[330px]">
              <h3 className="text-xl font-medium tracking-[-0.02em]">{t(`${key}_title`)}</h3>
              <p className="mt-1.5 text-base leading-relaxed text-pretty text-muted-foreground lg:text-[17px] lg:leading-normal">{t(`${key}_body`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
