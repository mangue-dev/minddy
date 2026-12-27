"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { Routine, updateRoutineApi } from "@/lib/routines-api";
import { routineWorkflowOutdated, type RoutineWorkflow } from "@/lib/workflows/routine";
import { useBuiltinWorkflows, useProjectWorkflows } from "@/lib/workflows/use-workflows";
import { WorkflowInstructions, WorkflowSteps } from "./workflow-steps";
import { WorkflowWindow } from "./workflow-window";

/**
 * The workflow a routine follows, among its settings (MIN-1284). Its owner
 * reads a version the project changed since, in full, before the agent follows
 * it: nobody watches that agent.
 */
export function RoutineWorkflowSetting({ routine, workflow, isOwner, onSave }: {
  routine: Routine;
  workflow: RoutineWorkflow;
  isOwner: boolean;
  /** Tells its own failure, then rejects. */
  onSave: (patch: Parameters<typeof updateRoutineApi>[1]) => Promise<void>;
}) {
  const t = useTranslations("Workflows");
  const builtin = useBuiltinWorkflows();
  const { workflows: own } = useProjectWorkflows(isOwner && workflow.title !== null ? routine.project_id : null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const current = [...builtin, ...own].find((candidate) => candidate.id === workflow.id);
  const outdated = isOwner && routineWorkflowOutdated(workflow);
  const deleted = workflow.version !== null && workflow.latest === null;
  const note = outdated ? t("routineOutdated") : deleted ? t("routineDeleted") : null;
  const save = async (patch: { workflow: string | null; workflowVersion?: number }) => {
    setSaving(true);
    try {
      await onSave(patch);
      setOpen(false);
    } catch {
      // The routine's page said why.
    } finally {
      setSaving(false);
    }
  };
  const detach = (
    <Button variant="outline" size={open ? "default" : "sm"} disabled={saving} onClick={() => void save({ workflow: null })}>
      {t("routineDetach")}
    </Button>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <span className="text-sm font-medium">{t("routineLabel")}</span>
      <div className="ml-auto flex min-w-0 flex-col items-end text-right text-xs">
        <span className="text-muted-foreground [overflow-wrap:anywhere]">{workflow.title ?? current?.title}</span>
        {note ? <span className="text-warning-strong">{note}</span> : null}
      </div>
      {isOwner && deleted ? detach : null}
      {isOwner && current ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{t(outdated ? "routineReview" : "routineView")}</Button>
      ) : null}
      {open && current ? (
        <WorkflowWindow
          open
          onOpenChange={setOpen}
          workflow={current}
          footer={<>
            {detach}
            {outdated && current.own ? (
              <Button className="ml-auto" disabled={saving}
                onClick={() => void save({ workflow: current.id, workflowVersion: current.own?.version })}>
                {t("routineAccept")}
              </Button>
            ) : null}
          </>}
        >
          {/* A change is accepted on what the agent will be told, not on its summary. */}
          {outdated && current.own ? <WorkflowInstructions instructions={current.own.instructions} /> : <WorkflowSteps steps={current.steps} />}
        </WorkflowWindow>
      ) : null}
    </div>
  );
}
