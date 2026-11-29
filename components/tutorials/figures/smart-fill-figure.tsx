"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IssueCardFace } from "@/components/issue-card-face";
import { SmartFillSweep } from "@/components/smart-fill-sweep";
import {
  FIGURE_CATEGORIES,
  FIGURE_PROJECT_KEY,
  figureIssue,
  useFigureMaps,
} from "@/components/marketing/figures/figure-world";
import { FigureCard, FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

/**
 * Smart Fill: an issue created with its description alone, then the app's own
 * sweep writes its title, priority, effort and category.
 */
export function SmartFillFigure() {
  const t = useTranslations("Tutorials");
  const { memberMap, categoryMap } = useFigureMaps();
  const { step, replay, canReplay } = useTutorialSteps(2, 1400);
  // The sweep of this run is over: the filled card shows as is.
  const [swept, setSwept] = useState(false);

  const face = (filled: boolean) => (
    <IssueCardFace
      issue={figureIssue({
        number: 21,
        title: filled ? t("figureIssueTitle") : "",
        status: "todo",
        priority: filled ? "high" : "none",
        effort: filled ? "s" : null,
        category_ids: filled ? [FIGURE_CATEGORIES.bug.id] : [],
      })}
      description={filled ? null : t("figureIssueDescription")}
      projectKey={FIGURE_PROJECT_KEY}
      memberMap={memberMap}
      categoryMap={categoryMap}
    />
  );

  return (
    <FigureStage
      canReplay={canReplay && swept}
      onReplay={() => {
        setSwept(false);
        replay();
      }}
    >
      <FigureCard>
        {step === 1 && !swept ? (
          <SmartFillSweep revealing placeholder={face(false)} onDone={() => setSwept(true)}>
            {face(true)}
          </SmartFillSweep>
        ) : (
          face(step === 1)
        )}
      </FigureCard>
    </FigureStage>
  );
}
