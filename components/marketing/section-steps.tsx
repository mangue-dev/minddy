import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";
import { DescribeFigure, FollowFigure, LaunchFigure, ReviewFigure } from "./figures/steps";
import { StepFlow } from "./step-flow";
import { SECTION_TITLE, WIDE } from "./landing-layout";

/** From a sentence to a merged pull request, in four steps. */
export async function SectionSteps() {
  const t = await getTranslations("LandingPage");
  const steps = [
    { key: "describe", seconds: 6, tone: BAND_TONES.butter, figure: <DescribeFigure /> },
    { key: "launch", seconds: 8, tone: BAND_TONES.lavender, figure: <LaunchFigure /> },
    { key: "follow", seconds: 8, tone: BAND_TONES.sky, figure: <FollowFigure /> },
    { key: "review", seconds: 9, tone: BAND_TONES.sage, figure: <ReviewFigure /> },
  ] as const;
  return (
    <section id="agents" aria-labelledby="agents-title" className="scroll-mt-20 pt-16 lg:pt-28">
      <h2 id="agents-title" className={cn(SECTION_TITLE, "mb-10 lg:mb-14")}>
        <span className="block">{t("stepsTitle1")}</span> <span className="block text-muted-foreground/80">{t("stepsTitle2")}</span>
      </h2>
      <div className={WIDE}>
        <StepFlow steps={steps.map((step) => ({ ...step, title: t(`step_${step.key}_title`), body: t(`step_${step.key}_body`) }))} />
      </div>
    </section>
  );
}
