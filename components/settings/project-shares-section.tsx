"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { DatabaseIcon, File02Icon, Link01Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "@/components/app-link";
import { EmptyScene } from "@/components/empty-scene";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsEmpty, SettingsGroup, SettingsListRow } from "@/components/settings/settings-ui";
import { pageShareKey } from "@/components/pages/page-publish-dialog";
import { pagePath, projectHref, recordRef } from "@/lib/app-urls";
import { fetchClientRead } from "@/lib/client-read";
import { deletePageShareApi } from "@/lib/pages-api";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { deleteViewShareApi } from "@/lib/views-api";
import type { ProjectShareSummary, ShareDayStats } from "@/lib/types";

/**
 * Project settings → Shared items (MIN-1065): every page, database and view
 * of the project that has a link, what the link grants, and how much it is
 * used. A link is disabled from here without opening the item it shares.
 *
 * The statistics are counts per day. Nothing identifies a visitor.
 */

const sharesKey = (projectId: string) => ["project-shares", projectId] as const;

async function fetchProjectShares(projectId: string): Promise<ProjectShareSummary[]> {
  const response = await fetchClientRead(`/api/projects/${projectId}/shares`);
  const data = (await response.json().catch(() => null)) as
    | { shares?: ProjectShareSummary[]; error?: string }
    | null;
  if (!response.ok || !data?.shares) throw new Error(data?.error || "Request failed");
  return data.shares;
}

const KIND_ICON = { page: File02Icon, database: DatabaseIcon, view: ViewIcon } as const;

/** Visits per day over the period, as a bare line: the shape, not the numbers. */
function VisitsSparkline({ days, label }: { days: ShareDayStats[]; label: string }) {
  const width = 96;
  const height = 24;
  const max = Math.max(1, ...days.map((day) => day.views));
  const step = days.length > 1 ? width / (days.length - 1) : width;
  const points = days
    .map((day, index) =>
      `${(index * step).toFixed(1)},${(height - 2 - (day.views / max) * (height - 4)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className="shrink-0 text-brand app-mobile:hidden"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShareRow({
  projectId,
  share,
  onDisable,
}: {
  projectId: string;
  share: ProjectShareSummary;
  onDisable: (share: ProjectShareSummary) => void;
}) {
  const t = useTranslations("SharedItems");
  const tPublish = useTranslations("PublishPage");
  const tPages = useTranslations("Pages");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const linkCopy = useCopyFeedback();

  const title = share.title.trim() || tPages("untitled");
  const totals = share.days.reduce(
    (sum, day) => ({
      views: sum.views + day.views,
      visitors: sum.visitors + day.visitors,
      comments: sum.comments + day.comments,
      edits: sum.edits + day.edits,
    }),
    { views: 0, visitors: 0, comments: 0, edits: 0 },
  );
  const href = share.kind === "view"
    ? projectHref(projectId, undefined, { view: recordRef(share.target_id) })
    : pagePath(projectId, share.target_id);
  const copyLink = async () => {
    const url = `${window.location.origin}/${share.kind === "view" ? "share" : "p"}/${share.token}`;
    if (!(await linkCopy.copy(url))) toast.error(tc("copyFailed"));
  };

  const access = share.access === "edit"
    ? tPublish("accessEdit")
    : share.access === "comment" ? tPublish("accessComment") : tPublish("accessRead");
  const usage = [
    t("visits", { count: totals.views }),
    t("visitors", { count: totals.visitors }),
    ...(share.access === "read" ? [] : [
      t("comments", { count: totals.comments }),
      ...(share.access === "edit" ? [t("edits", { count: totals.edits })] : []),
      t("guests", { count: share.guests_active }),
    ]),
    share.last_visit_at
      ? t("lastVisit", { time: format.relativeTime(new Date(share.last_visit_at), new Date()) })
      : t("neverVisited"),
  ];

  return (
    <SettingsListRow
      stackOnPhone
      truncateSubtitle={false}
      avatar={
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {share.icon
            ? <span aria-hidden>{share.icon}</span>
            : <HugeiconsIcon icon={KIND_ICON[share.kind]} className="size-4" />}
        </span>
      }
      title={
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{title}</span>
          {share.disabled && <Badge variant="secondary">{t("disabled")}</Badge>}
        </span>
      }
      subtitle={
        <>
          <span className="block">
            {[
              t(share.kind === "page" ? "kindPage" : share.kind === "database" ? "kindDatabase" : "kindView"),
              share.level === "public" ? tPublish("levelPublic") : tPublish("levelPassword"),
              access,
            ].join(" · ")}
          </span>
          <span className="block">{usage.join(" · ")}</span>
        </>
      }
      action={
        <>
          <VisitsSparkline days={share.days} label={t("sparklineLabel")} />
          <Button asChild variant="ghost" size="sm">
            <Link href={href}>{tc("open")}</Link>
          </Button>
          {!share.disabled && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={copyLink}>
                <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
                {tPublish("copyLink")}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => onDisable(share)}>
                {t("disable")}
              </Button>
            </>
          )}
        </>
      }
    />
  );
}

export function ProjectSharesSection({ projectId }: { projectId: string }) {
  const t = useTranslations("SharedItems");
  const tPages = useTranslations("Pages");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const { data: shares, isPending, isError } = useQuery({
    queryKey: sharesKey(projectId),
    queryFn: () => fetchProjectShares(projectId),
    staleTime: 30_000,
  });
  const [target, setTarget] = useState<ProjectShareSummary | null>(null);

  const disable = useMutation({
    mutationFn: (share: ProjectShareSummary) =>
      share.kind === "view"
        ? deleteViewShareApi(share.target_id)
        : deletePageShareApi(projectId, share.target_id),
    onSuccess: (_result, share) => {
      queryClient.setQueryData<ProjectShareSummary[]>(sharesKey(projectId), (current) =>
        current?.map((item) =>
          item.id === share.id ? { ...item, disabled: true, guests_active: 0 } : item));
      // The item's own Share dialog reads the same link.
      if (share.kind !== "view") {
        void queryClient.invalidateQueries({ queryKey: pageShareKey(share.target_id) });
      }
      void queryClient.invalidateQueries({ queryKey: sharesKey(projectId) });
      toast.success(t("disabledToast"));
    },
    onError: (err) => toast.error((err as Error).message),
  });

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.projectShares}
        title={t("title")}
        help={t("help")}
      >
        {isPending ? (
          <div aria-busy className="flex flex-col gap-3 py-3.5">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        ) : isError ? (
          <SettingsEmpty>{t("loadFailed")}</SettingsEmpty>
        ) : shares.length === 0 ? (
          <EmptyScene size="compact" icon={Link01Icon} title={t("empty")} />
        ) : (
          shares.map((share) => (
            <ShareRow key={share.id} projectId={projectId} share={share} onDisable={setTarget} />
          ))
        )}
      </SettingsGroup>
      <ConfirmDeleteDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={t("disableTitle", { name: target?.title.trim() || tPages("untitled") })}
        description={t("disableDescription")}
        confirmLabel={t("disable")}
        cancelLabel={tc("cancel")}
        onConfirm={() => (target ? disable.mutateAsync(target).catch(() => undefined) : undefined)}
      />
    </>
  );
}
