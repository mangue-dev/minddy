"use client";

import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Note01Icon } from "@hugeicons/core-free-icons";
import Link from "@/components/app-link";
import { BOARD_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { IssueCardStatus } from "@/components/issue-card-face";
import { ProjectOrb } from "@/components/project-orb";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { PageIconGlyph } from "@/components/page-icon";
import { PR_STATE_ICONS } from "@/components/pull-requests/pr-state-styles";
import { GROUP_SURFACE } from "@/components/ui/card";
import { TruncatedText } from "@/components/ui/truncated-text";
import { agentSessionHref, issueHref, pagePath, projectPath, pullRequestHref } from "@/lib/app-urls";
import { useOptionalAppTabSession } from "@/lib/app-tab-session-context";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { parseDueDate } from "@/lib/due-date";
import { calendarDayInTz, daysUntilDue } from "@/lib/due-soon";
import { browserTimeZone } from "@/lib/global-board-api";
import type { ResumeItem } from "@/lib/home-resume";
import { useOpenPullRequest } from "@/lib/use-open-pull-request";
import { prIdentifier } from "@/lib/repo-providers";
import type { HomeSummaryIssue, Project } from "@/lib/types";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";

/**
 * One piece of work to pick up again (MIN-1354): what it is, where it stands,
 * its title, and when it last moved. The whole card is the link, which opens
 * in its own tab: Home stays where it is.
 *
 * Its padding is the same on every side and its corners follow the round icon
 * in the first one: 9px of icon and 16px of padding make the 24px radius. On a
 * phone it is a row of the section's own panel instead (`CardSection` in app/(app)/home/page.tsx):
 * the title on one line, what it is and where it stands under it.
 */
export function HomeCard({ href, onOpen, lead, reference, state, attention = false, title, foot }: {
  href: string;
  /** Opens it in place on a plain click, instead of going to `href`. */
  onOpen?: () => void;
  lead: ReactNode;
  reference: string | null;
  state?: string | null;
  /** The state asks something of the reader. */
  attention?: boolean;
  title: string;
  foot: string | null;
}) {
  const openBeside = useOpenBesideHome();
  return (
    <Link
      {...GROUP_SURFACE}
      href={href}
      onNavigate={(event) => {
        if (onOpen) onOpen();
        else if (!openBeside(href)) return;
        event.preventDefault();
      }}
      className={cn(
        "grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 rounded-sm px-2 py-2.5 outline-none transition-colors hover:bg-(--floating-control-hover) focus-visible:bg-(--floating-control-hover) active:bg-(--floating-control-hover)",
        "@md/home:flex @md/home:min-h-33 @md/home:flex-col @md/home:items-stretch @md/home:gap-2.5 @md/home:rounded-2xl @md/home:bg-control @md/home:p-4 @md/home:hover:bg-control-hover @md/home:focus-visible:bg-control-hover @md/home:active:bg-control-hover",
      )}
    >
      <span className="contents text-xs @md/home:flex @md/home:min-w-0 @md/home:items-center @md/home:gap-2">
        <span className="row-span-2 flex size-4.5 shrink-0 items-center justify-center">{lead}</span>
        {reference && <span className="col-start-2 row-start-2 min-w-0 truncate text-muted-foreground tabular-nums">{reference}</span>}
        {state && (
          <span className={cn("col-start-3 row-start-2 ml-auto shrink-0", attention ? "text-warning-strong" : "text-muted-foreground")}>{state}</span>
        )}
      </span>
      <TruncatedText
        text={title}
        className="col-span-2 col-start-2 row-start-1 truncate text-sm leading-[1.35] font-medium wrap-break-word @md/home:line-clamp-2 @md/home:whitespace-normal"
      />
      {foot && <span className="mt-auto hidden truncate text-xs text-muted-foreground @md/home:block">{foot}</span>}
    </Link>
  );
}

/**
 * Opens a card's destination in the tab that shows it, or in a new one.
 * False without tabs (a phone), where it opens in place.
 */
function useOpenBesideHome(): (href: string) => boolean {
  const session = useOptionalAppTabSession();
  return (href) => session?.openBeside(href) ?? false;
}

/** The way back to the board the reader was on. */
export function HomeBoardCard({ project, at }: { project: Project | null; at: number }) {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const timeAgo = useTimeAgo();
  return (
    <HomeCard
      href={project ? projectPath(project) : "/all"}
      lead={project
        ? <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4" />
        : <AppIcon icon={BOARD_ICON} aria-hidden className="size-4 text-muted-foreground" />}
      reference={t("board")}
      title={project?.name ?? tNav("myIssues")}
      foot={t("boardVisited", { time: timeAgo(new Date(at).toISOString()) ?? "" })}
    />
  );
}

/** "Due Tuesday": the weekday within six days, the date past them. */
export function useDueLabel(): (dueDate: string) => string | null {
  const t = useTranslations("Home");
  const format = useFormatter();
  const now = useLiveNow();
  return (dueDate) => {
    const timeZone = browserTimeZone();
    const days = daysUntilDue(dueDate, calendarDayInTz(now, timeZone), timeZone);
    const date = parseDueDate(dueDate);
    if (days === null || !date) return null;
    if (days < 0) return t("dueLate");
    if (days === 0) return t("dueToday");
    if (days === 1) return t("dueTomorrow");
    return days < 7
      ? t("dueOn", { day: format.dateTime(date, { weekday: "long" }) })
      : t("dueOnDate", { date: format.dateTime(date, { day: "numeric", month: "short" }) });
  };
}

export function HomeResumeCard({ item, projectsById }: { item: ResumeItem; projectsById: ReadonlyMap<string, Project> }) {
  const t = useTranslations("Home");
  const tStatus = useTranslations("Status");
  const tPullRequests = useTranslations("PullRequests");
  const timeAgo = useTimeAgo();
  const dueLabel = useDueLabel();
  const openPullRequest = useOpenPullRequest();

  switch (item.kind) {
    case "session": {
      const { session, state } = item;
      const agent = CODE_AGENT_CLI_LABELS[session.cli];
      const reference = session.issueRef ?? session.pullRequestRef;
      const when = timeAgo(session.updatedAt);
      const labels = {
        waiting: t("stateWaiting"), failed: t("stateFailed"), finished: t("stateFinished"),
      } as const;
      return (
        <HomeCard
          href={agentSessionHref(session.id)}
          lead={<McpAgentLogo agent={session.cli} size={16} />}
          reference={reference ?? agent}
          state={state in labels ? labels[state as keyof typeof labels] : null}
          attention={state === "waiting" || state === "failed"}
          title={session.title ?? agent}
          // Without a record, the agent already names the card.
          foot={reference && when ? t("agentMoved", { agent, time: when }) : when}
        />
      );
    }
    case "pull_request": {
      const { pullRequest, state } = item;
      const changes = state === "changes_requested";
      const open = pullRequest.pr_state === "open";
      return (
        <HomeCard
          href={pullRequestHref(pullRequest.prId)}
          onOpen={() => openPullRequest(pullRequest.prId)}
          lead={<PullRequestGlyph open={open} />}
          reference={prIdentifier(pullRequest.provider, pullRequest.pr_number)}
          state={changes ? tPullRequests("readinessChangesRequested") : tPullRequests(open ? "stateOpen" : "stateDraft")}
          attention={changes}
          title={pullRequest.title ?? prIdentifier(pullRequest.provider, pullRequest.pr_number)}
          foot={t("pullRequestMoved", { time: timeAgo(pullRequest.updated_at) ?? "" })}
        />
      );
    }
    case "issue":
      return (
        <HomeIssueCard
          issue={item.issue}
          project={projectsById.get(item.issue.project_id)}
          state={item.state === "due" && item.issue.due_date ? dueLabel(item.issue.due_date) : tStatus(item.issue.status)}
          attention={item.state === "due"}
          foot={t("issueMoved", { time: timeAgo(item.issue.updated_at) ?? "" })}
        />
      );
    case "page":
      return (
        <HomeCard
          href={pagePath(projectsById.get(item.page.project_id) ?? item.page.project_id, item.page.id)}
          lead={(
            <span aria-hidden className="text-sm leading-none text-muted-foreground">
              <PageIconGlyph icon={item.page.icon} fallback={<HugeiconsIcon icon={Note01Icon} className="size-4" />} />
            </span>
          )}
          reference={t("page")}
          title={item.page.title}
          foot={t("pageMoved", { time: timeAgo(item.page.updated_at) ?? "" })}
        />
      );
  }
}

/** An issue offered to start: its deadline when it is close, else its status, and its priority. */
export function HomeStartCard({ issue, project, due }: { issue: HomeSummaryIssue; project: Project | undefined; due: boolean }) {
  const t = useTranslations("Home");
  const tStatus = useTranslations("Status");
  const dueLabel = useDueLabel();
  const deadline = due && issue.due_date ? dueLabel(issue.due_date) : null;
  return (
    <HomeIssueCard
      issue={issue}
      project={project}
      state={deadline ?? tStatus(issue.status)}
      attention={deadline !== null}
      foot={issue.priority === "none" ? null : t("priority", { priority: issue.priority })}
    />
  );
}

function HomeIssueCard({ issue, project, state, attention, foot }: {
  issue: HomeSummaryIssue;
  project: Project | undefined;
  state: string | null;
  attention: boolean;
  foot: string | null;
}) {
  return (
    <HomeCard
      href={issueHref(project ?? issue.project_id, issue)}
      lead={<IssueCardStatus value={issue.status} />}
      reference={project ? `${project.key}-${issue.number}` : null}
      state={state}
      attention={attention}
      title={issue.title}
      foot={foot}
    />
  );
}

export function PullRequestGlyph({ open }: { open: boolean }) {
  return (
    <AppIcon
      icon={PR_STATE_ICONS[open ? "open" : "draft"]}
      aria-hidden
      className={cn("size-4 shrink-0", open ? "text-success" : "text-muted-foreground")}
    />
  );
}
