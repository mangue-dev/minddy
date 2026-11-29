"use client";

import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitBranchIcon } from "@hugeicons/core-free-icons";
import { IssueCardFace } from "@/components/issue-card-face";
import { StatusIndicator } from "@/components/issue-indicators";
import type { IssueStatus } from "@/lib/issue-constants";
import {
  FIGURE_CATEGORIES,
  FIGURE_MEMBERS,
  FIGURE_PROJECT_KEY,
  figureIssue,
  useFigureMaps,
} from "@/components/marketing/figures/figure-world";
import { FigureCard, FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

const NUMBER = 21;
/** The branch as `suggestedBranchName` writes it: the identifier, then the title. */
const BRANCH = `${FIGURE_PROJECT_KEY.toLowerCase()}-${NUMBER}-invoice-totals`;

/** What the issue shows as the work moves: a branch, an open pull request, a merge. */
const STEPS: readonly { status: IssueStatus; pr: "open" | "merged" | null }[] = [
  { status: "todo", pr: null },
  { status: "in_progress", pr: null },
  { status: "in_review", pr: "open" },
  { status: "done", pr: "merged" },
];

/**
 * Git tracking: a branch named after the issue is pushed and the issue
 * starts; its pull request opens, then merges, and the issue follows.
 */
export function GitFigure() {
  const t = useTranslations("Tutorials");
  const ts = useTranslations("Status");
  const { memberMap, categoryMap } = useFigureMaps();
  const { step, replay, canReplay } = useTutorialSteps(STEPS.length);
  const { status, pr } = STEPS[step];

  return (
    <FigureStage canReplay={canReplay} onReplay={replay}>
      <div className="flex w-[17rem] items-center justify-between gap-2 pr-6 text-xs">
        <span className="flex min-w-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-mono text-[0.6875rem] text-foreground ring-1 ring-border">
          <HugeiconsIcon icon={GitBranchIcon} className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{BRANCH}</span>
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={status}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex shrink-0 items-center gap-1 text-muted-foreground"
          >
            <StatusIndicator status={status} className="size-4" />
            {ts(status)}
          </motion.span>
        </AnimatePresence>
      </div>
      <FigureCard>
        <IssueCardFace
          issue={figureIssue({
            number: NUMBER,
            title: t("figureIssueTitle"),
            status,
            priority: "high",
            effort: "s",
            category_ids: [FIGURE_CATEGORIES.bug.id],
            assignee_id: FIGURE_MEMBERS.tom.user_id,
          })}
          projectKey={FIGURE_PROJECT_KEY}
          memberMap={memberMap}
          categoryMap={categoryMap}
          pr={pr ? { prId: "tutorial-pr", prNumber: 128, state: pr } : null}
        />
      </FigureCard>
    </FigureStage>
  );
}
