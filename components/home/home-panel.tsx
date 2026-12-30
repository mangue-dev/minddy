"use client";

import { useId, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import Link from "@/components/app-link";
import { PullRequestGlyph } from "@/components/home/home-resume-card";
import { NotificationAvatar } from "@/components/inbox-row";
import { PullRequestLink } from "@/components/pull-requests/pull-request-link";
import { GROUP_SURFACE } from "@/components/ui/card";
import { TruncatedText } from "@/components/ui/truncated-text";
import { compactAge } from "@/lib/compact-age";
import { PANEL_ROWS, type ReviewRow } from "@/lib/home-resume";
import { openInboxAtNotification, showInbox } from "@/lib/inbox-launcher";
import { notificationActor, notificationSentence } from "@/lib/notification-line";
import { notificationPullRequestId, notificationTargetPath } from "@/lib/notification-target";
import { prIdentifier } from "@/lib/repo-providers";
import type { MyNotification } from "@/lib/types";
import { useOpenPullRequest } from "@/lib/use-open-pull-request";
import { useAppRouter } from "@/lib/use-app-router";
import { useLiveNow } from "@/lib/use-live-now";
import { useNotificationLabels, useNotificationPlainText } from "@/lib/use-notification-text";
import { useNotifications } from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

export const SEE_ALL =
  "shrink-0 text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:underline";
const ROW =
  "flex h-10 w-full min-w-0 items-center gap-2.5 rounded-sm px-2 text-left text-sm outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover active:bg-control-hover";

/** A few rows of another screen, with the way to all of them. */
function HomePanel({ title, action, children, testId }: {
  title: string;
  action: ReactNode;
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
              <PullRequestGlyph open />
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{reference}</span>
              <TruncatedText text={pullRequest.title ?? reference} className="flex-1 truncate" />
              <span className={cn("shrink-0 text-xs", state === "requested" ? "text-warning-strong" : "text-muted-foreground")}>
                {tPullRequests(state === "requested" ? "cardReviewRequested" : "readinessReady")}
              </span>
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
