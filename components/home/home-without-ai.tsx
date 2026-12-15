"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import Link from "@/components/app-link";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { MetaList } from "@/components/ui/meta-list";
import { TruncatedText } from "@/components/ui/truncated-text";
import { ProjectOrb } from "@/components/project-orb";
import { IssueCardDueDate, IssueCardStatus } from "@/components/issue-card-face";
import { InboxNotificationRow } from "@/components/inbox-row";
import { formatCycleRange } from "@/components/cycle/cycle-header";
import { issueHref, projectPath } from "@/lib/app-urls";
import { showInbox } from "@/lib/inbox-launcher";
import { isClosedStatus } from "@/lib/issue-constants";
import { CYCLE_VIEW_PATH } from "@/lib/mention-target";
import { notificationTargetPath } from "@/lib/notification-target";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { applyProjectOrder } from "@/lib/project-order";
import { useProjects } from "@/lib/projects-context";
import { useAppRouter } from "@/lib/use-app-router";
import { useHiddenProjects, visibleNavigationProjects } from "@/lib/use-hidden-projects";
import { useHomeSummaryQuery } from "@/lib/use-home-summary-query";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useNotifications } from "@/lib/use-notifications";
import { useProjectOrder } from "@/lib/use-project-order";
import {
  UNREAD_SHOWN,
  WAITING_ISSUES_SHOWN,
  orderWaitingIssues,
  recentProjects,
} from "@/lib/home-without-ai";
import type { HomeSummaryIssue, Project } from "@/lib/types";

const ROW_LINK =
  "-mx-2 flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60";

const SECTION_ACTION =
  "shrink-0 text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:underline";

/**
 * Whether Home without AI still waits for one of its reads, so the page can
 * reveal it in one step (see `useHomeReveal` in app/(app)/home/page.tsx).
 * Disabled, it reads nothing: Home with AI does not pay for this view.
 */
export function useHomeWithoutAiLoading(enabled: boolean): boolean {
  const summary = useHomeSummaryQuery({ enabled });
  const { loading: projectsLoading } = useProjects();
  const { loading: notificationsLoading } = useNotifications();
  return enabled && (summary.loading || projectsLoading || notificationsLoading);
}

/**
 * Home without AI (MIN-1168). Numo's conversation is the whole of Home; with
 * no AI provider it has nothing to show, so Home lists what minddy knows
 * without a model: the issues waiting for the reader, the current cycle, the
 * unread notifications and the projects that moved last. Each part leaves
 * when it has nothing to show; an account with no project gets one way to
 * create its first.
 */
export function HomeWithoutAi() {
  const { projects, loading: projectsLoading } = useProjects();
  const { hiddenProjectIds } = useHiddenProjects();
  const { order } = useProjectOrder();
  const summary = useHomeSummaryQuery();

  const listed = useMemo(
    () => visibleNavigationProjects(applyProjectOrder(projects, order), hiddenProjectIds),
    [projects, order, hiddenProjectIds],
  );
  const projectsById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);

  if (projectsLoading) return null;
  if (projects.length === 0) return <NoProject />;

  return (
    <div className="flex flex-col gap-8" data-testid="home-without-ai">
      <WaitingIssues
        assigned={summary.assigned}
        dueSoon={summary.dueSoon}
        projectsById={projectsById}
      />
      <CurrentCycle cycles={summary.cycles} cycleIssues={summary.cycleIssues} />
      <UnreadNotifications />
      <RecentProjects projects={recentProjects(listed, summary.recentProjectIds)} />
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-sm font-medium text-muted-foreground">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function WaitingIssues({
  assigned,
  dueSoon,
  projectsById,
}: {
  assigned: HomeSummaryIssue[];
  dueSoon: HomeSummaryIssue[];
  projectsById: ReadonlyMap<string, Project>;
}) {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const shown = useMemo(
    () => orderWaitingIssues(assigned, new Set(dueSoon.map((issue) => issue.id))).slice(0, WAITING_ISSUES_SHOWN),
    [assigned, dueSoon],
  );
  if (shown.length === 0) return null;

  return (
    <Section
      title={t("waitingTitle")}
      action={<Link href="/all" className={SECTION_ACTION}>{tNav("allIssues")}</Link>}
    >
      <ul className="flex flex-col" data-testid="home-waiting-issues">
        {shown.map((issue) => {
          const project = projectsById.get(issue.project_id);
          return (
            <li key={issue.id}>
              <Link href={issueHref(project ?? issue.project_id, issue)} className={ROW_LINK}>
                <IssueCardStatus value={issue.status} />
                {project && (
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {project.key}-{issue.number}
                  </span>
                )}
                <TruncatedText text={issue.title} className="min-w-0 flex-1" />
                {issue.due_date && <IssueCardDueDate value={issue.due_date} recurrence={null} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function CurrentCycle({
  cycles,
  cycleIssues,
}: {
  cycles: ReturnType<typeof useHomeSummaryQuery>["cycles"];
  cycleIssues: HomeSummaryIssue[];
}) {
  const t = useTranslations("Home");
  const tCycles = useTranslations("Cycles");
  const format = useFormatter();
  const current = cycles?.enabled ? cycles.current : null;
  if (!current) return null;
  const done = cycleIssues.filter((issue) => isClosedStatus(issue.status)).length;

  return (
    <Section
      title={tCycles("currentCycle")}
      action={<Link href={CYCLE_VIEW_PATH} className={SECTION_ACTION}>{t("cycleOpen")}</Link>}
    >
      <MetaList
        className="text-sm"
        items={[
          <span key="range" className="font-medium">{formatCycleRange(format, current)}</span>,
          cycleIssues.length > 0 && (
            <span key="progress" className="text-muted-foreground">
              {t("cycleProgress", { done, total: cycleIssues.length })}
            </span>
          ),
        ]}
      />
    </Section>
  );
}

function UnreadNotifications() {
  const tInbox = useTranslations("Inbox");
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Nav");
  const router = useAppRouter();
  const mobile = useMobileLayout() === true;
  const { notifications, markRead, markUnread, remove } = useNotifications();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const unread = notifications.filter((notification) => !notification.read_at).slice(0, UNREAD_SHOWN);
  if (unread.length === 0 && deleteTargetId === null) return null;

  const act = (promise: Promise<void>) => void promise.catch((error) => toast.error((error as Error).message));

  return (
    <Section
      title={tInbox("filterUnread")}
      action={(
        <button type="button" onClick={showInbox} className={SECTION_ACTION}>
          {tNav("inbox")}
        </button>
      )}
    >
      {/* The inbox's own rows: opening one reads it, as in the inbox. */}
      <ul className="-mx-4 flex flex-col overflow-hidden rounded-2xl" data-testid="home-unread">
        {unread.map((notification) => (
          <InboxNotificationRow
            key={notification.id}
            notification={notification}
            swipeable={mobile}
            actions={{
              onOpen: () => {
                act(markRead([notification.id]));
                const path = notificationTargetPath(notification);
                if (path) router.push(path);
              },
              onToggleRead: () => act(notification.read_at ? markUnread([notification.id]) : markRead([notification.id])),
              onDelete: () => setDeleteTargetId(notification.id),
            }}
          />
        ))}
      </ul>
      <ConfirmDeleteDialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title={tInbox("deleteConfirmTitle")}
        description={tInbox("deleteConfirmDescription")}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => {
          if (deleteTargetId) act(remove([deleteTargetId]));
        }}
      />
    </Section>
  );
}

function RecentProjects({ projects }: { projects: Project[] }) {
  const t = useTranslations("Home");
  if (projects.length === 0) return null;
  return (
    <Section title={t("recentProjectsTitle")}>
      <ul className="flex flex-col" data-testid="home-recent-projects">
        {projects.map((project) => (
          <li key={project.id}>
            <Link href={projectPath(project)} className={ROW_LINK}>
              <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />
              <TruncatedText text={project.name} className="min-w-0 flex-1" />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** No project at all: the one thing to do is create the first. */
function NoProject() {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const { openCreateProject } = useProjects();
  return (
    <section className="flex flex-col items-start gap-3" data-testid="home-no-project">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">{t("noProject")}</h2>
        <p className="text-sm text-muted-foreground">{t("noProjectBody")}</p>
      </div>
      <Button size="sm" onClick={openCreateProject}>
        {tNav("newProject")}
      </Button>
    </section>
  );
}
