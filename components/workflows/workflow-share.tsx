"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon, Unlink04Icon, Upload06Icon, ViewIcon } from "@hugeicons/core-free-icons";

import { ShareLinkField } from "@/components/pages/share-choices";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger,
} from "@/components/ui/responsive-popover";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchWorkflowShareApi, revokeWorkflowShareApi, shareWorkflowApi } from "@/lib/workflows-api";
import type { ProjectWorkflow } from "@/lib/workflows/schema";
import { writeWorkflowFile } from "@/lib/workflows/skill-file";

const shareKey = (workflowId: string) => ["workflow-share", workflowId] as const;

/** Gives the method away: by a link, which can be disabled, or as a file. */
export function WorkflowShare({ workflow }: { workflow: ProjectWorkflow }) {
  const t = useTranslations("Workflows");
  const tCommon = useTranslations("Common");
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { projectId, id, title } = workflow;
  const { data: share, isPending, isError } = useQuery({
    queryKey: shareKey(id),
    queryFn: ({ signal }) => fetchWorkflowShareApi(projectId, id, signal),
    enabled: open,
  });
  const failed = () => toast.error(t("shareFailed"));
  const create = useMutation({
    mutationFn: () => shareWorkflowApi(projectId, id),
    onSuccess: (created) => client.setQueryData(shareKey(id), created),
    onError: failed,
  });
  const revoke = useMutation({
    mutationFn: () => revokeWorkflowShareApi(projectId, id),
    onSuccess: () => {
      client.setQueryData(shareKey(id), null);
      setConfirming(false);
    },
    onError: failed,
  });

  const download = () => {
    const url = URL.createObjectURL(new Blob([writeWorkflowFile(workflow)], { type: "text/markdown" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    // A skill's file keeps this name: its folder names the skill.
    anchor.download = "SKILL.md";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <ResponsivePopover open={open} onOpenChange={setOpen}>
        <ResponsivePopoverTrigger asChild>
          <Button variant="outline">
            <HugeiconsIcon icon={Upload06Icon} className="size-4" />
            {tCommon("share")}
          </Button>
        </ResponsivePopoverTrigger>
        <ResponsivePopoverContent align="start" side="top" className="w-[25rem] gap-4 p-4" mobileTitle={tCommon("share")}>
          <div className="flex flex-col gap-4 app-mobile:px-2 app-mobile:pb-2">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold app-mobile:hidden">{t("shareTitle", { title })}</p>
              <p className="text-md text-muted-foreground">{t("shareHint")}</p>
            </div>
            {share ? <ShareLinkField url={`${window.location.origin}/w/${share.token}`} title={title} /> : null}
            <div className="flex flex-wrap items-center gap-2">
              {isPending ? <Skeleton className="h-9 w-28 rounded-full" />
                : share ? null
                : (
                  <Button disabled={create.isPending || isError} onClick={() => create.mutate()}>
                    {t("createLink")}
                  </Button>
                )}
              <AppTooltip label={t("downloadHint")}>
                <Button variant="outline" onClick={download}>
                  <HugeiconsIcon icon={Download01Icon} className="size-4" />
                  {t("download")}
                </Button>
              </AppTooltip>
            </div>
            {isError ? <p role="alert" className="text-md text-destructive">{t("shareFailed")}</p> : null}
            <div className="flex flex-col gap-1">
              <div className="flex gap-3 px-2 py-1.5">
                <Row icon={ViewIcon} title={t("onlyMethod")}>{t("onlyMethodHint")}</Row>
              </div>
              {share ? (
                <RowButton onClick={() => setConfirming(true)}>
                  <Row icon={Unlink04Icon} title={t("disableLink")} />
                </RowButton>
              ) : null}
            </div>
          </div>
        </ResponsivePopoverContent>
      </ResponsivePopover>
      <ConfirmDeleteDialog
        open={confirming}
        onOpenChange={setConfirming}
        icon={Unlink04Icon}
        overFloatingSurface
        title={t("disableLinkTitle")}
        description={t("disableLinkDescription")}
        confirmLabel={t("disableLink")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => revoke.mutate()}
        closeOnConfirm={false}
        isLoading={revoke.isPending}
      />
    </>
  );
}

function RowButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="flex gap-3 rounded-lg px-2 py-1.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
      {children}
    </button>
  );
}

function Row({ icon, title, children }: { icon: typeof ViewIcon; title: string; children?: ReactNode }) {
  return (
    <>
      <HugeiconsIcon icon={icon} aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        {children ? <span className="text-md text-muted-foreground">{children}</span> : null}
      </span>
    </>
  );
}
