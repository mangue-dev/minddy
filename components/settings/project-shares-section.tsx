"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  DatabaseIcon,
  File02Icon,
  Link01Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  Unlink01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "@/components/app-link";
import { EmptyScene } from "@/components/empty-scene";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TruncatedText } from "@/components/ui/truncated-text";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { SettingsEmpty, SettingsGroup, SettingsListRow } from "@/components/settings/settings-ui";
import { PagePublishDialog, pageShareKey } from "@/components/pages/page-publish-dialog";
import { descendantIds } from "@/lib/pages";
import { usePagesQuery } from "@/lib/use-pages-query";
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
  onEdit,
}: {
  projectId: string;
  share: ProjectShareSummary;
  onDisable: (share: ProjectShareSummary) => void;
  /** Opens the link's own Share dialog: access, password, sub-pages, guests. */
  onEdit: (share: ProjectShareSummary) => void;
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
  const lastVisit = share.last_visit_at
    ? format.relativeTime(new Date(share.last_visit_at), new Date())
    : t("neverVisited");
  // What the link allows decides what there is to count.
  const stats: Array<{ label: string; value: string | number }> = [
    { label: t("statVisits"), value: totals.views },
    { label: t("statVisitors"), value: totals.visitors },
    ...(share.access === "read" ? [] : [{ label: t("statComments"), value: totals.comments }]),
    ...(share.access === "edit" ? [{ label: t("statEdits"), value: totals.edits }] : []),
    ...(share.access === "read" ? [] : [{ label: t("statGuests"), value: share.guests_active }]),
    { label: t("statLastVisit"), value: lastVisit },
  ];
  const visited = totals.views > 0;

  const kind = t(share.kind === "page" ? "kindPage" : share.kind === "database" ? "kindDatabase" : "kindView");
  return (
    <Collapsible className={share.disabled ? "opacity-60" : undefined}>
    <SettingsListRow
      stackOnPhone
      avatar={
        <span className="flex size-8 shrink-0 items-center justify-center text-muted-foreground">
          {share.icon
            ? <span aria-hidden>{share.icon}</span>
            : <HugeiconsIcon icon={KIND_ICON[share.kind]} className="size-4" />}
        </span>
      }
      title={
        <span className="flex min-w-0 items-center gap-2">
          {/* The name opens the item, as it does in every list of the app. */}
          <Link href={href} className="min-w-0 rounded-sm hover:underline">
            <TruncatedText text={title} className="truncate" />
          </Link>
          {share.disabled && <Badge variant="secondary">{t("disabled")}</Badge>}
        </span>
      }
      subtitle={[kind, share.level === "public" ? tPublish("levelPublic") : tPublish("levelPassword"), access].join(" · ")}
      action={
        <>
          {visited && <VisitsSparkline days={share.days} label={t("sparklineLabel")} />}
          {!share.disabled && (
            <Button type="button" variant="ghost" size="icon-sm" aria-label={tPublish("copyLink")} onClick={copyLink}>
              <CopyStateIcon copied={linkCopy.copied} checkClassName="text-success" />
            </Button>
          )}
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("stats")} className="group">
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                className="transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
              />
            </Button>
          </CollapsibleTrigger>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={tc("moreActions")}>
                <HugeiconsIcon icon={MoreHorizontalIcon} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={href}>
                  <HugeiconsIcon icon={KIND_ICON[share.kind]} />
                  {tc("open")}
                </Link>
              </DropdownMenuItem>
              {!share.disabled && share.kind !== "view" && (
                <DropdownMenuItem onSelect={() => onEdit(share)}>
                  <HugeiconsIcon icon={PencilEdit02Icon} />
                  {tc("edit")}
                </DropdownMenuItem>
              )}
              {!share.disabled && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => onDisable(share)}>
                    <HugeiconsIcon icon={Unlink01Icon} />
                    {t("disable")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
    <CollapsibleContent>
      {/* Aligned with the name above: the icon's width and the row's gap. */}
      <dl className="grid grid-cols-3 gap-x-6 gap-y-3 pb-4 pl-11 app-mobile:grid-cols-2 app-mobile:pl-0">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="truncate text-sm font-medium tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </CollapsibleContent>
    </Collapsible>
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
  // The link being edited, kept while its dialog closes so the dialog does
  // not lose its page under the closing animation.
  const [editing, setEditing] = useState<ProjectShareSummary | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  // Only read once a link is edited: its dialog says how many sub-pages leave.
  const { pages } = usePagesQuery(editing ? projectId : null);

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
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : isError ? (
          <SettingsEmpty>{t("loadFailed")}</SettingsEmpty>
        ) : shares.length === 0 ? (
          <EmptyScene size="compact" icon={Link01Icon} title={t("empty")} />
        ) : (
          shares.map((share) => (
            <ShareRow key={share.id} projectId={projectId} share={share} onDisable={setTarget} onEdit={(share) => { setEditing(share); setEditOpen(true); }} />
          ))
        )}
      </SettingsGroup>
      {editing && (
        <PagePublishDialog
          projectId={projectId}
          pageId={editing.target_id}
          title={editing.title.trim() || tPages("untitled")}
          descendantCount={descendantIds(pages, editing.target_id).length}
          database={editing.kind === "database"}
          icon={editing.icon}
          open={editOpen}
          onOpenChange={(open) => {
            setEditOpen(open);
            // What the dialog changed shows in the list behind it.
            if (!open) void queryClient.invalidateQueries({ queryKey: sharesKey(projectId) });
          }}
        />
      )}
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
