"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { CODE_COLUMN } from "@/components/code-agent/code-column";
import { Button } from "@/components/ui/button";
import { useProjects } from "@/lib/projects-context";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { useBuiltinWorkflows, useProjectWorkflows, type ShownWorkflow } from "@/lib/workflows/use-workflows";
import { cn } from "@/lib/utils";
import { WorkflowGrid } from "./workflow-card";
import { WorkflowGlyph } from "./workflow-icon";
import { WorkflowSteps } from "./workflow-steps";
import { WorkflowDialog } from "./workflow-dialog";

/** The start screen shows a few; the collection has them all. */
const SHOWN = 6;

/** Workflows to start from, under the start screen's question, the project's own first (MIN-1284). */
export function WorkflowStarters({ projectId, onStart, onSeeAll }: {
  projectId: string | null;
  /** Attaches it to the message being written. */
  onStart: (use: WorkflowUse) => void;
  onSeeAll?: () => void;
}) {
  const t = useTranslations("Workflows");
  const builtin = useBuiltinWorkflows();
  const { workflows: own } = useProjectWorkflows(projectId);
  const [opened, setOpened] = useState<ShownWorkflow | null>(null);
  return (
    <section className="mt-7 flex w-full flex-col gap-2 text-left">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">{t("startHeading")}</h2>
        {onSeeAll ? <Button variant="ghost" size="sm" className="-mr-3" onClick={onSeeAll}>{t("seeAll")}</Button> : null}
      </div>
      <WorkflowGrid workflows={[...own, ...builtin].slice(0, SHOWN)} onOpen={setOpened} />
      {opened ? (
        <WorkflowDialog
          workflow={opened}
          projectId={projectId}
          onClose={() => setOpened(null)}
          onStart={(use) => {
            setOpened(null);
            onStart(use);
          }}
        />
      ) : null}
    </section>
  );
}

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
      <div className={cn(CODE_COLUMN, "flex min-h-full flex-col items-center justify-center gap-3 py-8 text-center")}>
        <h1 className="max-w-full text-2xl leading-normal font-semibold tracking-tight [overflow-wrap:anywhere]">
          {use.kind === "create" ? t("createQuestion") : t("editQuestion", { title: use.title })}
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
          {t(use.kind === "create" ? "createHint" : "editHint", { project })}
        </p>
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
      <div className="mx-auto flex w-full max-w-xl flex-col gap-7">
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
