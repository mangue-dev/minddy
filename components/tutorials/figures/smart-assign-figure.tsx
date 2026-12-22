"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { IssueCardAssigneeAvatar, IssueCardFace } from "@/components/issue-card-face";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";
import {
  FIGURE_CATEGORIES,
  FIGURE_MEMBERS,
  FIGURE_PROJECT_KEY,
  figureIssue,
  useFigureMaps,
} from "@/components/marketing/figures/figure-world";
import { FigureCard, FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

const RULES = [
  { member: FIGURE_MEMBERS.alice, rule: "figureRuleSearch" },
  { member: FIGURE_MEMBERS.tom, rule: "figureRuleBilling" },
] as const;

/**
 * Smart Fill assigning: each member has a rule, a new issue arrives unassigned, the
 * rule it matches lights up and its member takes the issue.
 */
export function SmartAssignFigure() {
  const t = useTranslations("Tutorials");
  const tField = useTranslations("Field");
  const { memberMap, categoryMap } = useFigureMaps();
  const { step, replay, canReplay } = useTutorialSteps(3);
  const assignee = step === 2 ? FIGURE_MEMBERS.tom : null;

  return (
    <FigureStage canReplay={canReplay} onReplay={replay}>
      <div className="flex w-[17rem] flex-col gap-1">
        {RULES.map(({ member, rule }) => (
          <div
            key={member.user_id}
            className={cn(
              "flex items-center gap-2 rounded-full px-2 py-1 text-xs text-muted-foreground transition-colors duration-300",
              step >= 1 && member === FIGURE_MEMBERS.tom && "bg-primary/10 text-primary",
            )}
          >
            <UserAvatar seed={member.avatar_seed} className="size-4" alt="" />
            <span className="truncate">{t(rule)}</span>
          </div>
        ))}
      </div>
      <FigureCard>
        <IssueCardFace
          issue={figureIssue({
            number: 21,
            title: t("figureIssueTitle"),
            status: "todo",
            priority: "high",
            effort: "s",
            category_ids: [FIGURE_CATEGORIES.bug.id],
            assignee_id: assignee?.user_id ?? null,
          })}
          projectKey={FIGURE_PROJECT_KEY}
          memberMap={memberMap}
          categoryMap={categoryMap}
          slots={{
            assignee: (
              <motion.span
                key={assignee?.user_id ?? "none"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="flex"
              >
                <IssueCardAssigneeAvatar assignee={assignee} smartAssign emptyLabel={tField("smartAssign")} />
              </motion.span>
            ),
          }}
        />
      </FigureCard>
    </FigureStage>
  );
}
