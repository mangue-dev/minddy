"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import {
  fetchProjectShares,
  projectSharesKey,
  setShareOnBoardApi,
  type ProjectShares,
} from "@/lib/project-shares";
import type { ProjectShareSummary } from "@/lib/types";

/**
 * Whether a link sits on the project's collaboration board (MIN-1060): the
 * one switch behind every place that offers it, the Sharing settings and the
 * share dialogs of a view, a page and a database. It writes at once, like the
 * other switches of the settings, and the list every surface reads follows.
 */
export function useShareOnBoard(projectId: string) {
  const queryClient = useQueryClient();
  const key = projectSharesKey(projectId);
  return useMutation({
    mutationFn: ({ share, onBoard }: { share: ProjectShareSummary; onBoard: boolean }) =>
      setShareOnBoardApi(projectId, share.id, onBoard),
    onMutate: ({ share, onBoard }) => {
      const previous = queryClient.getQueryData<ProjectShares>(key);
      queryClient.setQueryData<ProjectShares>(key, (current) => current && {
        ...current,
        shares: current.shares.map((item) =>
          item.id === share.id ? { ...item, on_board: onBoard } : item),
      });
      return { previous };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(key, context?.previous);
      toast.error((error as Error).message);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  });
}

/**
 * "Include on the collaboration board", for the link of one view, page or
 * database. Renders nothing while the board is off or the item has no live
 * link: there is nothing to include, or nowhere to include it.
 */
export function ShareBoardSwitch({
  projectId,
  kind,
  targetId,
  enabled = true,
}: {
  projectId: string;
  kind: "view" | "page";
  targetId: string;
  /** False while the surface that holds the switch is closed. */
  enabled?: boolean;
}) {
  const t = useTranslations("SharedItems");
  const id = useId();
  const { data } = useQuery({
    queryKey: projectSharesKey(projectId),
    queryFn: () => fetchProjectShares(projectId),
    enabled,
    staleTime: 30_000,
  });
  const toggle = useShareOnBoard(projectId);
  const share = data?.shares.find((item) =>
    (item.kind === "view") === (kind === "view") && item.target_id === targetId && !item.disabled);
  if (!data?.boardEnabled || !share) return null;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 space-y-0.5">
        <label htmlFor={id} className="text-sm font-medium">{t("includeOnBoard")}</label>
        <p className="text-xs text-muted-foreground">
          {share.level === "password" ? t("includeOnBoardProtected") : t("includeOnBoardHint")}
        </p>
      </div>
      <Switch
        id={id}
        checked={share.on_board}
        onCheckedChange={(onBoard) => toggle.mutate({ share, onBoard })}
      />
    </div>
  );
}
