"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Download04Icon } from "@hugeicons/core-free-icons";

import { PAGE_SCROLL, PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/lib/types";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { WORKFLOW_CATEGORIES, type WorkflowCategory } from "@/lib/workflows/schema";
import { useBuiltinWorkflows, useProjectWorkflows, type ShownWorkflow } from "@/lib/workflows/use-workflows";
import { cn } from "@/lib/utils";
import { ImportWorkflowDialog } from "./import-workflow-dialog";
import { WorkflowGrid } from "./workflow-card";
import { WorkflowDialog } from "./workflow-dialog";
import { WorkflowProjectChoice } from "./workflow-project-choice";

const CATEGORIES = ["all", ...WORKFLOW_CATEGORIES] as const;

/** Every workflow the person can use: the project's own, then minddy's (MIN-1284). */
export function WorkflowCollection({ project, projects, onProjectChange, shareToken = null, onImportClosed, onStart }: {
  /** The project whose workflows show, and that new ones go to; null without one to write in. */
  project: Project | null;
  projects: Project[];
  onProjectChange: (projectId: string) => void;
  /** The shared workflow the address asks to add. */
  shareToken?: string | null;
  /** The address no longer has to ask. */
  onImportClosed: () => void;
  /** Opens the conversation that uses, writes or changes a workflow. */
  onStart: (use: WorkflowUse) => void;
}) {
  const t = useTranslations("Workflows");
  const builtin = useBuiltinWorkflows();
  const { workflows: own, loading, failed } = useProjectWorkflows(project?.id ?? null);
  const [category, setCategory] = useState<WorkflowCategory | "all">("all");
  const [opened, setOpened] = useState<ShownWorkflow | null>(null);
  const [importing, setImporting] = useState(shareToken !== null);
  const [asked, setAsked] = useState(shareToken);
  // Another shared page followed while the collection is on screen.
  if (asked !== shareToken) {
    setAsked(shareToken);
    if (shareToken !== null) setImporting(true);
  }
  const closeImport = () => {
    setImporting(false);
    onImportClosed();
  };
  const inCategory = (workflow: ShownWorkflow) => category === "all" || workflow.category === category;
  const shownOwn = own.filter(inCategory);
  const shownBuiltin = builtin.filter(inCategory);
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", PAGE_SCROLL)}>
      <div className="mx-auto flex w-full max-w-content flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <PageHeading title={t("title")} description={t("subtitle")} />
          {project ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setImporting(true)}>
                <HugeiconsIcon icon={Download04Icon} className="size-4" />
                {t("import")}
              </Button>
              <Button onClick={() => onStart({ kind: "create", projectId: project.id })}>
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
                {t("new")}
              </Button>
            </div>
          ) : null}
        </div>
        <div role="group" aria-label={t("categories")} className="-mx-3 flex flex-wrap gap-1">
          {CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
              className={cn(
                "h-8 rounded-full px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring touch:h-10",
                category === name ? "bg-control text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`category_${name}`)}
            </button>
          ))}
        </div>
        {project && (loading || failed || own.length > 0 || projects.length > 1) ? (
          <section className="flex flex-col gap-3">
            <h2 className="flex min-w-0 text-sm font-medium text-muted-foreground">
              <WorkflowProjectChoice project={project} projects={projects} onProjectChange={onProjectChange}
                text={t("ownSection", { project: project.name })} />
            </h2>
            {loading ? <Skeleton className="h-32 w-full rounded-xl" />
              : failed ? <p role="alert" className="text-sm text-destructive">{t("loadFailed")}</p>
              : shownOwn.length > 0 ? <WorkflowGrid workflows={shownOwn} onOpen={setOpened} />
              : <p className="text-sm text-muted-foreground">{t(own.length > 0 ? "noneInCategory" : "noneInProject")}</p>}
          </section>
        ) : null}
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">{t("builtinSection")}</h2>
          <WorkflowGrid workflows={shownBuiltin} onOpen={setOpened} />
        </section>
      </div>
      {opened ? (
        <WorkflowDialog workflow={opened} projectId={project?.id ?? null} onClose={() => setOpened(null)} onStart={onStart} />
      ) : null}
      {importing && project ? (
        <ImportWorkflowDialog
          key={shareToken}
          project={project}
          projects={projects}
          onProjectChange={onProjectChange}
          link={shareToken ? `${window.location.origin}/w/${shareToken}` : ""}
          onClose={closeImport}
          onAdded={(added) => {
            closeImport();
            setCategory("all");
            setOpened({ ...added, own: added });
          }}
        />
      ) : null}
    </div>
  );
}
