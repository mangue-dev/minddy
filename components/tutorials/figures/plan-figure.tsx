"use client";

import { useTranslations } from "next-intl";
import { StatusIndicator } from "@/components/issue-indicators";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

const TASKS = ["figurePlanTask1", "figurePlanTask2", "figurePlanTask3"] as const;

/**
 * The issue plan: an agent works through its tasks, each one in progress and
 * then done, and the counter of the Plan tab follows.
 */
export function PlanFigure() {
  const t = useTranslations("Tutorials");
  // Step 0: nothing started. Step n: n - 1 tasks done, the next one in progress.
  const { step, replay, canReplay } = useTutorialSteps(TASKS.length + 1);
  const done = Math.max(0, step - 1);

  return (
    <FigureStage canReplay={canReplay} onReplay={replay}>
      <div className="flex w-[17rem] flex-col gap-2 rounded-xl bg-background p-3 text-xs ring-1 ring-border">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>
            {done}/{TASKS.length}
          </span>
          <Progress value={(done / TASKS.length) * 100} className="w-20" />
        </div>
        {TASKS.map((task, index) => {
          const state = index < done ? "done" : index === done && step > 0 ? "in_progress" : "todo";
          return (
            <div key={task} className="flex items-center gap-2">
              <StatusIndicator status={state} className="size-4" />
              <span
                className={cn(
                  "truncate transition-colors duration-300",
                  state === "done" ? "text-muted-foreground line-through" : "text-foreground",
                )}
              >
                {t(task)}
              </span>
            </div>
          );
        })}
      </div>
    </FigureStage>
  );
}
