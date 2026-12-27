"use client";

import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { CODE_COLUMN } from "./code-column";
import { CodeModelPicker } from "./code-model-picker";
import { CodePlacePicker } from "./code-place-picker";

/**
 * The start screen of the Agents page (MIN-1234): one sentence that says
 * which model will work, on which computer and in which project, each picked
 * where it is written, in the composer's own popovers: the model's, and for
 * the computer and the project alike, that of the place. Without a project
 * (MIN-1308), the sentence says so in the project's place.
 */
export function CodeStartIntro({ agent, place, children }: {
  agent: ComponentProps<typeof CodeModelPicker>;
  place: ComponentProps<typeof CodePlacePicker>;
  /** Other ways to start, under the sentence. */
  children?: ReactNode;
}) {
  const t = useTranslations("AgentsPage");
  const pickers = {
    machine: () => <CodePlacePicker {...place} inline="machine" />,
    project: () => <CodePlacePicker {...place} inline="project" />,
  };
  return (
    <div className={cn(CODE_COLUMN, "flex min-h-full flex-col items-center justify-center gap-3 py-8 text-center")}>
      <h1 className="max-w-full text-2xl leading-normal font-semibold tracking-tight">
        {t.rich("startTitle", { model: () => <CodeModelPicker {...agent} inline /> })}
      </h1>
      {/* No computer registered yet: the place under the composer says so. */}
      {place.chosenId ? (
        <p className="max-w-full text-sm leading-9 text-muted-foreground">
          {t.rich(place.project === null ? "startPlaceNoProject" : place.worktree ? "startPlaceWorktree" : "startPlace", pickers)}
        </p>
      ) : null}
      {children}
    </div>
  );
}
