import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "./card-tones";
import { FollowFigure, LaunchFigure, ReviewFigure } from "./figures/steps";
import { StepFlow } from "./step-flow";
import { SECTION_TITLE, WIDE } from "./landing-layout";

/** A coding agent on an issue: the launch, the conversation, the pull request. */
export async function SectionSteps() {
  const t = await getTranslations("LandingPage");
  const copy = (key: "launch" | "follow" | "review") => ({ key, title: t(`step_${key}_title`), body: t(`step_${key}_body`) });
  return (
    <section id="agents" aria-labelledby="agents-title" className="scroll-mt-20 pt-24 lg:pt-44">
      <h2 id="agents-title" className={cn(SECTION_TITLE, "mb-10 lg:mb-14")}>{t("stepsTitle")}</h2>
      <div className={WIDE}>
        <StepFlow
          steps={[
            { ...copy("launch"), seconds: 8, tone: BAND_TONES.lavender, figure: <LaunchFigure /> },
            { ...copy("follow"), seconds: 8, tone: BAND_TONES.sky, figure: <FollowFigure /> },
            { ...copy("review"), seconds: 9, tone: BAND_TONES.peach, figure: <ReviewFigure /> },
          ]}
        />
      </div>
    </section>
  );
}
