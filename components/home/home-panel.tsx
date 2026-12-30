"use client";

import { useId, type ReactNode } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import Link from "@/components/app-link";
import { HomeLink } from "@/components/home/home-link";
import { AppIcon } from "@/components/icon";
import { NotificationAvatar } from "@/components/inbox-row";
import { IssueCardStatus } from "@/components/issue-card-face";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { PR_STATE_ICONS } from "@/components/pull-requests/pr-state-styles";
import { PullRequestLink } from "@/components/pull-requests/pull-request-link";
import { GROUP_SURFACE } from "@/components/ui/card";
import { TruncatedText } from "@/components/ui/truncated-text";
import { agentSessionHref, issueHref } from "@/lib/app-urls";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { compactAge } from "@/lib/compact-age";
import { parseDueDate } from "@/lib/due-date";
import { calendarDayInTz, daysUntilDue } from "@/lib/due-soon";
import { browserTimeZone } from "@/lib/global-board-api";
import { PANEL_ROWS, type ReviewRow, type WaitingItem } from "@/lib/home-work";
import { openInboxAtNotification, showInbox } from "@/lib/inbox-launcher";
import { notificationActor, notificationSentence } from "@/lib/notification-line";
import { notificationPullRequestId, notificationTargetPath } from "@/lib/notification-target";
import { useProjects } from "@/lib/projects-context";
import { prIdentifier } from "@/lib/repo-providers";
import type { MyNotification } from "@/lib/types";
import { useOpenPullRequest } from "@/lib/use-open-pull-request";
import { useAppRouter } from "@/lib/use-app-router";
import { useLiveNow } from "@/lib/use-live-now";
import { useNotificationLabels, useNotificationPlainText } from "@/lib/use-notification-text";
import { useNotifications } from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

const SEE_ALL =
  "shrink-0 text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:underline";
const ROW =
  "flex h-10 w-full min-w-0 items-center gap-2.5 rounded-sm px-2 text-left text-sm outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover active:bg-control-hover";

/** A few rows, with the way to all of them when one screen lists them. */
function HomePanel({ title, action, children, testId }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  testId: string;
}) {
  const headingId = useId();
  return (
    <section
      {...GROUP_SURFACE}
      aria-labelledby={headingId}
      data-testid={testId}
      className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl bg-control px-3 pt-4 pb-3"
    >
      <div className="flex min-h-6 items-center justify-between gap-3 px-2">
        <h2 id={headingId} className="min-w-0 truncate text-sm font-medium">{title}</h2>
        {action}
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

/** What asks something of the reader, the most pressing first. */
export function HomeWaitingPanel({ items }: { items: readonly WaitingItem[] }) {
  const t = useTranslations("Home");
  if (items.length === 0) return null;
  return (
    <HomePanel testId="home-waiting" title={t("waitingTitle")}>
      {items.map((item) => (
        <li key={item.kind === "session" ? item.session.id : item.kind === "issue" ? item.issue.id : item.pullRequest.prId}>
          <WaitingRow item={item} />
        </li>
      ))}
    </HomePanel>
  );
}

function WaitingRow({ item }: { item: WaitingItem }) {
  const t = useTranslations("Home");
  const tPullRequests = useTranslations("PullRequests");
  const dueLabel = useDueLabel();
  const { projects } = useProjects();
  switch (item.kind) {
    case "session": {
      const { session, state } = item;
      const agent = CODE_AGENT_CLI_LABELS[session.cli];
      return (
        <HomeLink href={agentSessionHref(session.id)} className={ROW}>
          <McpAgentLogo agent={session.cli} size={16} />
          <RowText
            reference={session.issueRef ?? session.pullRequestRef ?? null}
            title={session.title ?? agent}
            state={t(state === "waiting" ? "stateWaiting" : state === "failed" ? "stateFailed" : "stateFinished")}
            attention={state !== "finished"}
          />
        </HomeLink>
      );
    }
    case "pull_request": {
      const { pullRequest } = item;
      const reference = prIdentifier(pullRequest.provider, pullRequest.pr_number);
      return (
        <PullRequestLink prId={pullRequest.prId} className={ROW}>
          <PullRequestGlyph />
          <RowText reference={reference} title={pullRequest.title ?? reference} state={tPullRequests("readinessChangesRequested")} attention />
        </PullRequestLink>
      );
    }
    case "issue": {
      const { issue } = item;
      const project = projects.find((candidate) => candidate.id === issue.project_id);
      return (
        <HomeLink href={issueHref(project ?? issue.project_id, issue)} className={ROW}>
          <IssueCardStatus value={issue.status} />
          <RowText
            reference={project ? `${project.key}-${issue.number}` : null}
            title={issue.title}
            state={issue.due_date ? dueLabel(issue.due_date) : null}
            attention
          />
        </HomeLink>
      );
    }
  }
}

function RowText({ reference, title, state, attention = false }: {
  reference: string | null;
  title: string;
  state: string | null;
  /** The state asks something of the reader. */
  attention?: boolean;
}) {
  return (
    <>
      {/* On a phone the title needs the room. */}
      {reference && <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums @md/home:inline">{reference}</span>}
      <TruncatedText text={title} className="flex-1 truncate" />
      {state && <span className={cn("shrink-0 text-xs", attention ? "text-warning-strong" : "text-muted-foreground")}>{state}</span>}
    </>
  );
}

/** "Due Tuesday": the weekday within six days, the date past them. */
function useDueLabel(): (dueDate: string) => string | null {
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

/** Every pull request on Home is open. */
function PullRequestGlyph() {
  return <AppIcon icon={PR_STATE_ICONS.open} aria-hidden className="size-4 shrink-0 text-success" />;
}

/** The reviews asked of the reader, and their own pull requests that can be merged. */
export function HomeReviewPanel({ rows }: { rows: readonly ReviewRow[] }) {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const tPullRequests = useTranslations("PullRequests");
  if (rows.length === 0) return null;
  return (
    <HomePanel
      testId="home-review"
      title={tNav("pullRequests")}
      action={<Link href="/pull-requests" className={SEE_ALL}>{t("seeAll")}</Link>}
    >
      {rows.map(({ state, pullRequest }) => {
        const reference = prIdentifier(pullRequest.provider, pullRequest.pr_number);
        return (
          <li key={pullRequest.prId}>
            <PullRequestLink prId={pullRequest.prId} className={ROW}>
              <PullRequestGlyph />
              <RowText
                reference={reference}
                title={pullRequest.title ?? reference}
                state={tPullRequests(state === "requested" ? "cardReviewRequested" : "readinessReady")}
                attention={state === "requested"}
              />
            </PullRequestLink>
          </li>
        );
      })}
    </HomePanel>
  );
}

/** The unread notifications, one sentence each. Opening one reads it, as in the inbox. */
export function HomeInboxPanel({ unread }: { unread: readonly MyNotification[] }) {
  const t = useTranslations("Home");
  const tNav = useTranslations("Nav");
  const locale = useLocale();
  const router = useAppRouter();
  const openPullRequest = useOpenPullRequest();
  const now = useLiveNow().getTime();
  const labels = useNotificationLabels();
  const plainText = useNotificationPlainText();
  const { markRead } = useNotifications();
  if (unread.length === 0) return null;

  const open = (notification: MyNotification) => {
    const path = notificationTargetPath(notification);
    // A note without a target is read in the inbox itself.
    if (!path) return openInboxAtNotification(notification.id);
    void markRead([notification.id]).catch((error) => toast.error((error as Error).message));
    const prId = notificationPullRequestId(notification);
    if (prId) openPullRequest(prId);
    else router.push(path);
  };

  return (
    <HomePanel
      testId="home-inbox"
      title={tNav("inbox")}
      action={<button type="button" onClick={showInbox} className={SEE_ALL}>{t("seeAll")}</button>}
    >
      {unread.slice(0, PANEL_ROWS).map((notification) => (
        <li key={notification.id}>
          <button type="button" onClick={() => open(notification)} className={ROW}>
            <NotificationAvatar size="sm" actor={notificationActor(notification, labels)} notification={notification} />
            <TruncatedText text={notificationSentence(notification, plainText(notification), locale)} className="flex-1 truncate" />
            <time dateTime={notification.created_at} className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {compactAge(Math.max(0, now - Date.parse(notification.created_at)), locale)}
            </time>
          </button>
        </li>
      ))}
    </HomePanel>
  );
}
