"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download04Icon, File02Icon } from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { isImeComposing } from "@/lib/keyboard/ime";
import { HttpResponseError } from "@/lib/backend-availability";
import { projectWorkflowsKey } from "@/lib/query-keys";
import type { Project } from "@/lib/types";
import { addWorkflowApi, previewWorkflowImportApi } from "@/lib/workflows-api";
import type { WorkflowPreview } from "@/lib/workflows/import";
import type { ProjectWorkflow } from "@/lib/workflows/schema";
import { cn } from "@/lib/utils";
import { WorkflowFacts, WorkflowInstructions } from "./workflow-steps";
import { WorkflowProjectChoice } from "./workflow-project-choice";
import { WorkflowWindow } from "./workflow-window";

/** The server's own words when it has some: they say what to fix in the link. */
function reasonOf(error: unknown, fallback: string): string {
  return error instanceof HttpResponseError && error.status < 500 ? error.message : fallback;
}

/**
 * Adds a workflow from elsewhere to a project (MIN-1284): where it comes from,
 * then everything its instructions say, since the agent will follow them on a
 * computer of the team. What is added is a copy, which the project can change.
 */
export function ImportWorkflowDialog({ project, projects, onProjectChange, link = "", onClose, onAdded }: {
  project: Project;
  /** Where else it can go. */
  projects: Project[];
  onProjectChange: (projectId: string) => void;
  /** The address to read, when a shared page led here. */
  link?: string;
  onClose: () => void;
  onAdded: (workflow: ProjectWorkflow) => void;
}) {
  const t = useTranslations("Workflows");
  const tCommon = useTranslations("Common");
  const [preview, setPreview] = useState<WorkflowPreview | null>(null);
  const [address, setAddress] = useState(link);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const read = async (source: () => Promise<Parameters<typeof previewWorkflowImportApi>[1]>) => {
    if (reading) return;
    setReading(true);
    setProblem(null);
    try {
      setPreview(await previewWorkflowImportApi(project.id, await source()));
    } catch (error) {
      setProblem(reasonOf(error, t("importFailed")));
    } finally {
      setReading(false);
    }
  };
  const readAddress = () => {
    if (address.trim()) void read(async () => ({ url: address.trim() }));
  };

  if (preview) return <ImportPreview project={project} preview={preview} onClose={onClose} onAdded={onAdded} />;
  return (
    <Dialog open onOpenChange={(open) => {
      if (!open) onClose();
    }}>
      <DialogContent>
        <DialogHeader icon={Download04Icon}>
          <DialogTitle>{t("importTitle")}</DialogTitle>
          <DialogDescription>{t("importHint")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <Input
            type="url"
            inputMode="url"
            autoComplete="off"
            aria-label={t("importUrl")}
            aria-invalid={problem !== null || undefined}
            placeholder={t("importUrlPlaceholder")}
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setProblem(null);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || isImeComposing(event)) return;
              event.preventDefault();
              readAddress();
            }}
          />
          <FileDrop disabled={reading} onFile={(file) => void read(async () => ({ file: await file.text(), name: file.name }))} />
          <p role="alert" className="text-md text-destructive empty:hidden">{problem}</p>
          <WorkflowProjectChoice project={project} projects={projects} onProjectChange={onProjectChange}
            text={t("addTo", { project: project.name })} className="self-start text-sm" />
        </div>
        <DialogFooter>
          <Button disabled={!address.trim() || reading} onClick={readAddress}>{t("viewWorkflow")}</Button>
          <Button variant="outline" onClick={onClose}>{tCommon("cancel")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FileDrop({ disabled, onFile }: { disabled: boolean; onFile: (file: File) => void }) {
  const t = useTranslations("Workflows");
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".md,text/markdown,text/plain"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          // The same file again must read again.
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          const file = event.dataTransfer.files[0];
          if (file) onFile(file);
        }}
        className={cn(
          "flex w-full flex-col items-center gap-2 rounded-xl bg-control px-6 py-8 text-sm text-muted-foreground outline-none transition-colors hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60",
          over && "bg-control-hover ring-2 ring-ring",
        )}
      >
        <HugeiconsIcon icon={File02Icon} aria-hidden className="size-5" />
        {/* Nothing is dragged on a phone. */}
        <span className="touch:hidden">{t("dropFile")}</span>
        <span className="hidden touch:inline">{t("chooseFile")}</span>
      </button>
    </>
  );
}

function ImportPreview({ project, preview, onClose, onAdded }: {
  project: Pick<Project, "id" | "name">;
  preview: WorkflowPreview;
  onClose: () => void;
  onAdded: (workflow: ProjectWorkflow) => void;
}) {
  const t = useTranslations("Workflows");
  const client = useQueryClient();
  const [adding, setAdding] = useState(false);
  const { workflow, missingSkills, sharedBy } = preview;
  const add = async () => {
    setAdding(true);
    try {
      const added = await addWorkflowApi(project.id, workflow);
      void client.invalidateQueries({ queryKey: projectWorkflowsKey(project.id) });
      toast.success(t("addedTo", { project: project.name }));
      onAdded(added);
    } catch (error) {
      toast.error(reasonOf(error, t("addFailed")));
      setAdding(false);
    }
  };
  return (
    <WorkflowWindow
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      workflow={workflow}
      footer={<Button className="ml-auto" disabled={adding} onClick={() => void add()}>{t("addTo", { project: project.name })}</Button>}
    >
      <WorkflowInstructions instructions={workflow.instructions} />
      <div className="border-t border-border pt-6">
        <WorkflowFacts facts={[
          { label: t("youGet"), value: workflow.result },
          { label: t("changesCode"), value: workflow.changesCode ? t("changesCodeYes") : t("changesCodeNo") },
          missingSkills.length > 0 ? {
            label: t("missingSkills"),
            value: (
              <span className="text-warning-strong">
                {t("missingFrom", { skills: missingSkills.join(", "), project: project.name })}
              </span>
            ),
          } : null,
          { label: t("origin"), value: sharedBy ? t("sharedBy", { name: sharedBy }) : null },
        ]} />
      </div>
    </WorkflowWindow>
  );
}
