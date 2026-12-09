"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { UserAvatar } from "@/components/user-avatar";
import { FIGURE_MEMBERS } from "@/components/marketing/figures/figure-world";
import { FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

/**
 * Mentions in a comment (MIN-1105): "@" and the start of a name, the member
 * picked from the suggestions, and the comment posted with their mention.
 */
export function MentionsFigure() {
  const t = useTranslations("Tutorials");
  const tTimeline = useTranslations("Timeline");
  const { step, replay, canReplay } = useTutorialSteps(3);
  const tom = FIGURE_MEMBERS.tom;

  return (
    <FigureStage canReplay={canReplay} onReplay={replay}>
      <div className="flex w-[17rem] flex-col gap-1.5 text-xs">
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex items-center gap-2 self-start rounded-lg bg-background px-2 py-1.5 ring-1 ring-border"
          >
            <UserAvatar seed={tom.avatar_seed} className="size-4" alt="" />
            <span className="text-foreground">{tom.full_name}</span>
          </motion.div>
        )}
        <div className="rounded-xl bg-background px-3 py-2 ring-1 ring-border">
          {step === 0 && <span className="text-muted-foreground">{tTimeline("commentPlaceholder")}</span>}
          {step === 1 && <span className="text-foreground">@To</span>}
          {step === 2 && (
            <span className="text-foreground">
              <span className="rounded bg-primary/10 px-1 text-primary">@{tom.full_name}</span>{" "}
              {t("figureMentionText")}
            </span>
          )}
        </div>
      </div>
    </FigureStage>
  );
}
