"use client";

import { useTranslations } from "next-intl";

import { CODE_COLUMN } from "@/components/code-agent/code-column";
import { useProjects } from "@/lib/projects-context";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { useBuiltinWorkflows, useProjectWorkflows } from "@/lib/workflows/use-workflows";
import { cn } from "@/lib/utils";
import { WorkflowGlyph } from "./workflow-icon";
import { WorkflowSteps } from "./workflow-steps";

/**
 * It takes the place of the question, or of the collection it was picked in.
 * On what the padded column holds, never on the column: as tall as its scroll
 * area, it would overflow while it rises, and the scrollbar would shift the text.
 */
const ENTER = "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ease-out";

/**
 * What the start screen says once a workflow is attached to the message, in
 * place of its question: how the workflow goes, or what to write to get one.
 */
export function WorkflowStartIntro({ use, projectId }: { use: WorkflowUse; projectId: string | null }) {
  const t = useTranslations("Workflows");
  const { projects } = useProjects();
  const project = projects.find((candidate) => candidate.id === projectId)?.name ?? "";
  if (use.kind !== "follow") {
    return (
      <div className={cn(CODE_COLUMN, "flex min-h-full flex-col items-center justify-center py-8 text-center")}>
        <div className={cn("flex w-full flex-col items-center gap-3", ENTER)}>
          <h1 className="max-w-full text-2xl leading-normal font-semibold tracking-tight [overflow-wrap:anywhere]">
            {use.kind === "create" ? t("createQuestion") : t("editQuestion", { title: use.title })}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {t(use.kind === "create" ? "createHint" : "editHint", { project })}
          </p>
        </div>
      </div>
    );
  }
  return <FollowIntro id={use.id} projectId={projectId} />;
}

function FollowIntro({ id, projectId }: { id: string; projectId: string | null }) {
  const t = useTranslations("Workflows");
  const builtin = useBuiltinWorkflows();
  const { workflows: own } = useProjectWorkflows(projectId);
  const workflow = [...builtin, ...own].find((candidate) => candidate.id === id);
  if (!workflow) return null;
  return (
    <div className={cn(CODE_COLUMN, "flex min-h-full flex-col justify-center py-8")}>
      <div className={cn("mx-auto flex w-full max-w-xl flex-col gap-7", ENTER)}>
        <div className="flex flex-col gap-2">
          <WorkflowGlyph icon={workflow.icon} className="size-7" />
          <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{workflow.title}</h1>
          <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{workflow.summary}</p>
        </div>
        <WorkflowSteps steps={workflow.steps} />
        {workflow.result ? (
          <p className="flex min-w-0 flex-wrap gap-x-2 rounded-xl bg-control px-4 py-3 text-sm">
            <span className="text-muted-foreground">{t("youGet")}</span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{workflow.result}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
