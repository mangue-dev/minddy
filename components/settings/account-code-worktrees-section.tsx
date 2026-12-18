"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Delete02Icon, FolderGitIcon } from "@hugeicons/core-free-icons";

import { AppIcon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { MetaList } from "@/components/ui/meta-list";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyScene } from "@/components/empty-scene";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { SettingsEmpty, SettingsGroup, SettingsListRow, SettingsRow } from "@/components/settings/settings-ui";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import {
  cleanUpCodeWorktrees, codeWorktreesQueryKey, useCodeWorktrees, useRemoveCodeWorktree, type CodeWorktreeRow,
} from "@/lib/code-agent/use-code-worktrees";
import { useOptionalProjects } from "@/lib/projects-context";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { formatStorageSize } from "@/lib/storage-usage";

/**
 * Account → Code, in the desktop app only (MIN-1132): the worktrees minddy
 * made on this computer, the room they take, and removing them. minddy
 * removes those whose work is over by itself (`worktree-cleanup.ts`); this
 * list is for seeing them and for removing one sooner.
 */
export function AccountCodeWorktreesSection() {
  const t = useTranslations("Account");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const bridge = useCodeBridge();
  const client = useQueryClient();
  const { data: worktrees, isPending, isError } = useCodeWorktrees(bridge);
  const remove = useRemoveCodeWorktree(bridge);
  const [cleaning, setCleaning] = useState(false);
  const [removing, setRemoving] = useState<CodeWorktreeRow | null>(null);

  if (!bridge) return null;

  const cleanUp = async () => {
    setCleaning(true);
    try {
      const count = await cleanUpCodeWorktrees(bridge);
      toast.success(t("worktreesCleaned", { count }));
    } catch {
      toast.error(t("worktreesError"));
    } finally {
      await client.invalidateQueries({ queryKey: codeWorktreesQueryKey });
      setCleaning(false);
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const result = await remove(removing.id, removing.changes > 0);
    if (result?.status === "removed" || result?.status === "missing") return;
    if (result?.status === "busy") toast.error(t("worktreeRemoveBusy"));
    else toast.error(t("worktreeRemoveFailed"), result?.message ? { description: result.message } : undefined);
  };

  const total = (worktrees ?? []).reduce((sum, worktree) => sum + (worktree.sizeBytes ?? 0), 0);
  const sorted = [...(worktrees ?? [])].sort((a, b) => (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0));

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountCodeWorktrees}
      title={t("worktreesTitle")}
      help={t("worktreesHelp")}
      action={
        <Button type="button" variant="ghost" size="sm" disabled={cleaning || isPending}
          onClick={() => void cleanUp()}>
          {t(cleaning ? "worktreesCleaning" : "worktreesClean")}
        </Button>
      }
    >
      {isPending ? (
        <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" label={t("worktreesTitle")} />
      ) : isError ? (
        <SettingsEmpty>{t("worktreesError")}</SettingsEmpty>
      ) : sorted.length === 0 ? (
        <EmptyScene size="compact" icon={FolderGitIcon} title={t("worktreesEmpty")} />
      ) : (
        <>
          <SettingsRow
            label={t("worktreesSpace")}
            hint={t("worktreesCount", { count: sorted.length })}
            control={<span className="text-sm tabular-nums">{formatStorageSize(total, locale)}</span>}
          />
          {sorted.map((worktree) => (
            <WorktreeRow key={worktree.id} worktree={worktree} onRemove={() => setRemoving(worktree)} />
          ))}
        </>
      )}
      <ConfirmDeleteDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={removing ? t("worktreeRemoveTitle", { name: removing.branch ?? removing.folderName }) : ""}
        description={removing && removing.changes > 0
          ? t("worktreeRemoveDirtyDescription", { count: removing.changes })
          : t("worktreeRemoveDescription")}
        confirmLabel={t("worktreeRemoveConfirm")}
        cancelLabel={tCommon("cancel")}
        onConfirm={confirmRemove}
      />
    </SettingsGroup>
  );
}

function WorktreeRow({ worktree, onRemove }: { worktree: CodeWorktreeRow; onRemove: () => void }) {
  const t = useTranslations("Account");
  const locale = useLocale();
  const format = useFormatter();
  const projects = useOptionalProjects();
  const project = projects?.projects.find((candidate) => candidate.id === worktree.projectId);
  const name = worktree.branch ?? worktree.folderName;

  const state = worktree.inUse
    ? t("worktreeInUse")
    : worktree.changes > 0
      ? t("worktreeChanges", { count: worktree.changes })
      : worktree.work?.verdict === "finished"
        ? t("worktreeFinished")
        : null;

  return (
    <SettingsListRow
      title={name}
      subtitle={
        <MetaList
          items={[
            project?.name,
            worktree.sizeBytes !== null && formatStorageSize(worktree.sizeBytes, locale),
            state,
            worktree.usedAt && t("worktreeUsed", { date: format.dateTime(new Date(worktree.usedAt), { dateStyle: "medium" }) }),
          ]}
        />
      }
      action={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("worktreeRemoveLabel", { name })}
              onClick={onRemove}>
              <AppIcon icon={Delete02Icon} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("worktreeRemoveLabel", { name })}</TooltipContent>
        </Tooltip>
      }
    />
  );
}
