"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, MoreHorizontalIcon, PencilEdit02Icon } from "@hugeicons/core-free-icons";

import { ROUTINE_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SplitButton } from "@/components/ui/split-button";
import { routineHref } from "@/lib/app-urls";
import { useAuth } from "@/lib/auth-context";
import { useCodeProjectChoices } from "@/lib/code-agent/use-code-projects";
import { displayName } from "@/lib/display-name";
import { useProjects } from "@/lib/projects-context";
import { projectWorkflowsKey } from "@/lib/query-keys";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import type { ProjectWorkflow } from "@/lib/workflows/schema";
import type { ShownWorkflow } from "@/lib/workflows/use-workflows";
import { trashWorkflowApi } from "@/lib/workflows-api";
import { useMembersQuery } from "@/lib/use-members-query";
import { WorkflowShare } from "./workflow-share";
import { WorkflowFacts, WorkflowSteps } from "./workflow-steps";
import { WINDOW_ACTION_CLASS, WorkflowWindow } from "./workflow-window";

const CreateRoutineWizard = dynamic(
  () => import("@/components/routines/create-routine-wizard").then((module) => module.CreateRoutineWizard), { ssr: false });

/**
 * What a workflow does, in what order and with what result, before it is used
 * (MIN-1284). A project's own is also shared, changed in a conversation, or
 * trashed by whoever may write in the project.
 */
export function WorkflowDialog({ workflow, projectId, onClose, onStart }: {
  workflow: ShownWorkflow;
  /** The project it is used in, or null outside any. */
  projectId: string | null;
  onClose: () => void;
  /** Uses it, or changes it, in a conversation the person goes on to write. */
  onStart: (use: WorkflowUse) => void;
}) {
  const t = useTranslations("Workflows");
  const router = useRouter();
  const { user } = useAuth();
  const { projects } = useProjects();
  const { writable } = useCodeProjectChoices();
  const [routine, setRoutine] = useState(false);
  const { own, id, title } = workflow;
  const canWrite = own !== null && writable.some((project) => project.id === own.projectId);
  // Only the owner of a project creates its routines (lib/server/routines.ts).
  const ownsProject = projectId !== null && projects.some((project) => project.id === projectId && project.owner_id === user?.id);
  const use = () => onStart({ kind: "follow", id, title });
  const { members } = useMembersQuery(own?.projectId ?? null, own !== null);
  const author = own?.createdBy ? members.find((member) => member.user_id === own.createdBy) : undefined;
  const origin = own === null ? t("originMinddy") : author ? t("originAuthor", { name: displayName(author) }) : t("originProject");
  if (routine) {
    return (
      <CreateRoutineWizard open initialProjectId={projectId} start={{ workflow }}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onCreated={(created) => router.push(routineHref(created.id, created.project_id))} />
    );
  }
  return (
    <WorkflowWindow
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      workflow={workflow}
      actions={own && canWrite ? (
        <MoreActions workflow={own} onDeleted={onClose}
          onEdit={() => onStart({ kind: "edit", projectId: own.projectId, id, title })} />
      ) : null}
      footer={<>
        {own && canWrite ? <WorkflowShare workflow={own} /> : null}
        {ownsProject ? (
          <SplitButton
            className="ml-auto"
            onClick={use}
            menuLabel={t("useOptions")}
            menu={(
              <DropdownMenuItem onSelect={() => setRoutine(true)}>
                <AppIcon icon={ROUTINE_ICON} className="size-4" />
                {t("makeRoutine")}
              </DropdownMenuItem>
            )}
          >
            {t("use")}
          </SplitButton>
        ) : <Button className="ml-auto" onClick={use}>{t("use")}</Button>}
      </>}
    >
      <WorkflowSteps steps={workflow.steps} />
      <div className="border-t border-border pt-6">
        <WorkflowFacts facts={[
          { label: t("youGet"), value: workflow.result },
          { label: t("changesCode"), value: workflow.changesCode ? t("changesCodeYes") : t("changesCodeNo") },
          { label: t("origin"), value: origin },
        ]} />
      </div>
    </WorkflowWindow>
  );
}

function MoreActions({ workflow, onEdit, onDeleted }: {
  workflow: ProjectWorkflow;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const t = useTranslations("Workflows");
  const tCommon = useTranslations("Common");
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    setDeleting(true);
    try {
      await trashWorkflowApi(workflow.projectId, workflow.id);
      client.setQueryData<ProjectWorkflow[]>(projectWorkflowsKey(workflow.projectId),
        (held) => held?.filter((candidate) => candidate.id !== workflow.id));
      onDeleted();
    } catch {
      toast.error(t("deleteFailed"));
      setDeleting(false);
    }
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" className={WINDOW_ACTION_CLASS} aria-label={tCommon("moreActions")}>
            <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>
            <HugeiconsIcon icon={PencilEdit02Icon} className="size-4" />
            {tCommon("edit")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
            <HugeiconsIcon icon={Delete02Icon} className="size-4" />
            {tCommon("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDeleteDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("deleteTitle", { title: workflow.title })}
        description={t("deleteDescription")}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        onConfirm={remove}
        isLoading={deleting}
      />
    </>
  );
}
