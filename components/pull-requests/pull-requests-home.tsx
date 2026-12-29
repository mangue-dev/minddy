"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { AppContentHeader } from "@/components/app-content-header";
import { CapabilityNotice } from "@/components/capability-notice";
import { EmptyScene } from "@/components/empty-scene";
import { GitConnectWizard, useLinkableProjects } from "@/components/git/git-connect-wizard";
import { PAGE_SCROLL } from "@/components/page-heading";
import { PageScroll } from "@/components/page-scroll";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/lib/i18n-keys";
import { useProjects } from "@/lib/projects-context";
import { GIT_CAPABILITIES, useGitAvailable } from "@/lib/use-capability";
import type { PullRequestSection } from "@/lib/pull-request-sections";

/** The review queues the home counts: the sections that hold open pull requests. */
export const HOME_QUEUES = ["created", "review", "team"] as const satisfies readonly PullRequestSection[];
export type PullRequestQueue = typeof HOME_QUEUES[number];

const QUEUE_LABELS: Record<PullRequestQueue, MessageKey<"PullRequests">> = {
  created: "sectionCreatedByMe",
  review: "sectionMyReview",
  team: "sectionTeamReview",
};

/**
 * The code review home (MIN-1091): what the pane shows when no pull request
 * is open in it, whether no repository is linked yet, the linked ones have no
 * pull request, or the checked sections hold none.
 *
 * It says why the pane is empty and offers what fills it: the review queues
 * that hold open pull requests (a button opens its queue) and, for a project
 * owner, the wizard that links a repository.
 */
export function PullRequestsHome({
  title,
  action,
  queueCounts,
  countsPartial = false,
  linkedProjectIds,
  onShowQueue,
}: {
  /** Why no pull request is open: no repository, none yet, none in the sections. */
  title: string;
  /** The gesture that answers `title`, when there is one. */
  action?: ReactNode;
  /** Open pull requests per queue, among the ones the list has loaded. */
  queueCounts: Record<PullRequestQueue, number>;
  /** The list holds more open pull requests than it loaded: counts are floors. */
  countsPartial?: boolean;
  /** Projects that already have a repository. */
  linkedProjectIds: readonly string[];
  onShowQueue: (queue: PullRequestQueue) => void;
}) {
  const t = useTranslations("PullRequests");
  const tSettings = useTranslations("Settings");
  const tNav = useTranslations("Nav");
  const { projects } = useProjects();
  // Only a project's owner links its repository, and a project holds one.
  const linkable = useLinkableProjects(linkedProjectIds);
  const [linking, setLinking] = useState(false);
  // A queue with nothing open has nothing to show or to open.
  const openQueues = HOME_QUEUES.filter((queue) => queueCounts[queue] > 0);
  const noRepository = linkedProjectIds.length === 0;
  // Without GitHub or GitLab on this instance (MIN-863), no new repository
  // can be linked; the repositories linked earlier keep their queues.
  const gitAvailable = useGitAvailable();
  const canLink = gitAvailable && linkable.length > 0;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col" data-testid="pull-requests-home">
      <AppContentHeader contentClassName="justify-end gap-2" mobileTitle={tNav("pullRequests")}>
        {/* With no repository at all, the scene below carries this button. */}
        {canLink && !noRepository ? (
          <Button variant="outline" size="sm" onClick={() => setLinking(true)}>
            {tSettings("gitLinkRepository")}
          </Button>
        ) : null}
      </AppContentHeader>
      <PageScroll className={PAGE_SCROLL}>
        <div className="mx-auto flex max-w-content min-w-0 flex-col items-center">
          <EmptyScene icon={GitPullRequestIcon} title={title}>
            {canLink && noRepository ? (
              <Button onClick={() => setLinking(true)}>{tSettings("gitLinkRepository")}</Button>
            ) : null}
            {action}
            {openQueues.map((queue) => (
              <Button key={queue} variant="outline" size="sm" onClick={() => onShowQueue(queue)}>
                {t(QUEUE_LABELS[queue])}
                <span className="text-muted-foreground tabular-nums">
                  {queueCounts[queue]}{countsPartial ? "+" : ""}
                </span>
              </Button>
            ))}
            {noRepository && !gitAvailable ? (
              <CapabilityNotice capability={GIT_CAPABILITIES} className="w-full items-center text-center" />
            ) : noRepository && !canLink && projects.length > 0 ? (
              <p className="w-full text-sm text-muted-foreground">{t("homeLinkOwnerOnly")}</p>
            ) : null}
          </EmptyScene>
        </div>
      </PageScroll>
      {canLink ? (
        <GitConnectWizard
          open={linking}
          onOpenChange={setLinking}
          target={{ kind: "pick", linkedProjectIds }}
        />
      ) : null}
    </div>
  );
}
