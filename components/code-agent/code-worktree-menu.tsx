"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, FolderGitIcon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CodeWorktreeState } from "@/lib/code-agent/desktop";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";

/**
 * The conversation's worktree on this computer (MIN-1132), for its owner:
 * its folder, and removing it. A worktree with uncommitted changes asks
 * first, since they go with it; a clean one goes at once, as its branch
 * keeps every commit and the next message makes the worktree again.
 */
export function CodeWorktreeMenu({ sessionId, busy }: { sessionId: string; busy: boolean }) {
  const t = useTranslations("CodeAgent");
  const tCommon = useTranslations("Common");
  const bridge = useCodeBridge();
  const [worktree, setWorktree] = useState<CodeWorktreeState | null>(null);
  const [dirty, setDirty] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);

  const refresh = useCallback(async () => {
    if (!bridge) return;
    setWorktree(await bridge.worktree(sessionId).catch(() => null));
  }, [bridge, sessionId]);

  // A worktree appears when the CLI starts, and its branch can change during a turn.
  useEffect(() => {
    if (!busy) void refresh();
  }, [busy, refresh]);

  if (!bridge || !worktree?.removable) return null;

  const remove = async (force: boolean) => {
    setRemoving(true);
    try {
      const result = await bridge.removeWorktree(sessionId, force);
      if (result.status === "dirty") {
        setDirty(result.changes);
        return;
      }
      setDirty(null);
      if (result.status === "removed") toast.success(t("worktreeRemoved"));
      else if (result.status === "busy") toast.error(t("worktreeBusy"));
      else if (result.status === "failed") toast.error(result.message ?? t("worktreeRemoveFailed"));
      await refresh();
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t("worktreeActions")}>
            <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="flex items-center gap-2 font-normal text-muted-foreground">
            <HugeiconsIcon icon={FolderGitIcon} className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{worktree.folderName}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" disabled={busy || removing} onSelect={() => void remove(false)}>
            <HugeiconsIcon icon={Delete02Icon} />
            {t("worktreeRemove")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDeleteDialog
        open={dirty !== null}
        onOpenChange={(open) => {
          if (!open) setDirty(null);
        }}
        title={t("worktreeRemoveTitle", { folder: worktree.folderName })}
        description={t("worktreeRemoveDescription", { count: dirty ?? 0 })}
        confirmLabel={t("worktreeRemove")}
        cancelLabel={tCommon("cancel")}
        isLoading={removing}
        closeOnConfirm={false}
        onConfirm={() => remove(true)}
      />
    </>
  );
}
