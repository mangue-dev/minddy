"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Download01Icon } from "@hugeicons/core-free-icons";
import { motion } from "framer-motion";

import { AppContentHeader } from "@/components/app-content-header";
import { PAGE_SCROLL } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { transitions } from "@/lib/motion";
import type { Project } from "@/lib/types";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { WORKFLOW_CATEGORIES, type WorkflowCategory } from "@/lib/workflows/schema";
import { useBuiltinWorkflows, useProjectWorkflows, type ShownWorkflow } from "@/lib/workflows/use-workflows";
import { cn } from "@/lib/utils";
import { ImportWorkflowDialog } from "./import-workflow-dialog";
import { WorkflowGrid } from "./workflow-card";
import { WorkflowDialog } from "./workflow-dialog";
import { WorkflowProjectChoice } from "./workflow-project-choice";

/** The page opens from top to bottom: the filters, then each section with its cards. */
const ENTER = "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ease-out fill-mode-backwards";

const OWN_AFTER = 0.04;
const BUILTIN_AFTER = 0.1;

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
  // From the first filter on, cards come and go at once: the page is no longer opening.
  const [filtered, setFiltered] = useState(false);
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
    <>
      <AppContentHeader contentClassName="justify-end gap-1.5">
        {project ? (
          <>
            <Button variant="outline" size="sm" onClick={() => setImporting(true)}>
              <HugeiconsIcon icon={Download01Icon} className="size-4" />
              <span className="max-[22.5rem]:sr-only">{t("import")}</span>
            </Button>
            <Button size="sm" onClick={() => onStart({ kind: "create", projectId: project.id })}>
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              {t("new")}
            </Button>
          </>
        ) : null}
      </AppContentHeader>
      {/* The gutter stays when a filter leaves nothing to scroll, so the cards don't jump sideways. */}
      <motion.div layoutScroll className={cn("min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]", PAGE_SCROLL)}>
        <h1 className="sr-only">{t("title")}</h1>
        <div className="mx-auto flex w-full max-w-content flex-col gap-6">
          <div role="group" aria-label={t("categories")} className={cn("-mx-3 flex flex-wrap gap-1", ENTER)}>
            {CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => {
                  setFiltered(true);
                  setCategory(name);
                }}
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
              <h2 className={cn("flex min-w-0 text-sm font-medium text-muted-foreground", ENTER)}
                style={{ animationDelay: `${OWN_AFTER}s` }}>
                <WorkflowProjectChoice project={project} projects={projects} onProjectChange={onProjectChange}
                  text={t("ownSection", { project: project.name })} />
              </h2>
              {loading ? <Skeleton className="h-32 w-full rounded-xl" />
                : failed ? <p role="alert" className="text-sm text-destructive">{t("loadFailed")}</p>
                : shownOwn.length > 0 ? <WorkflowGrid workflows={shownOwn} enterAfter={filtered ? null : OWN_AFTER} onOpen={setOpened} />
                : <p className="text-sm text-muted-foreground">{t(own.length > 0 ? "noneInCategory" : "noneInProject")}</p>}
            </section>
          ) : null}
          <motion.section layout="position" transition={{ layout: transitions.spring }} className="flex flex-col gap-3">
            <h2 className={cn("text-sm font-medium text-muted-foreground", ENTER)}
              style={{ animationDelay: `${BUILTIN_AFTER}s` }}>{t("builtinSection")}</h2>
            <WorkflowGrid workflows={shownBuiltin} enterAfter={filtered ? null : BUILTIN_AFTER} onOpen={setOpened} />
          </motion.section>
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
      </motion.div>
    </>
  );
}
