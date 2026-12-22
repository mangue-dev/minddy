"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link02Icon, Unlink01Icon } from "@hugeicons/core-free-icons";

import { AppIcon } from "@/components/icon";
import { PropertyRow, TRIGGER } from "@/components/issue-property-fields";
import { PullRequestHoverCard } from "@/components/pull-requests/pr-hover-card";
import { PullRequestPalettePicker } from "@/components/pull-requests/pr-link-target-picker";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { usePrUnlinkConfirmation } from "@/components/pull-requests/pr-unlink-confirmation";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TruncatedText } from "@/components/ui/truncated-text";
import { pullRequestHref } from "@/lib/app-urls";
import type { LinkedIssuePr } from "@/lib/issue-pr";
import { useLinkIssuesToPullRequest } from "@/lib/use-link-issues-to-pull-request";
import { useProjectGitLinkQuery } from "@/lib/use-project-git-link-query";
import { useIssuePullRequestsQuery } from "@/lib/use-pull-request-queries";
import { cn } from "@/lib/utils";

/** Pull requests listed before "Show more". */
const COLLAPSED_PULL_REQUESTS = 5;

const STATE_LABELS = {
  draft: "prStateDraft",
  open: "prStateOpen",
  merged: "prStateMerged",
  closed: "prStateClosed",
} as const satisfies Record<LinkedIssuePr["state"], string>;

/**
 * Every pull request linked to an issue, in any state, as one more row of the
 * property table (MIN-1227): the panel's header chip shows only the one under
 * way. Each opens its review; a member links another or removes one here.
 * Absent for a project without a linked repository, and for a reader when the
 * issue has none.
 */
export const IssuePullRequestsSection = memo(function IssuePullRequestsSection({
  issueId,
  projectId,
  identifier,
  readOnly = false,
}: {
  issueId: string;
  projectId: string;
  /** "MIN-42", named by the picker and the unlink confirmation. */
  identifier: string;
  /** Project readers open the pull requests without linking or unlinking. */
  readOnly?: boolean;
}) {
  const t = useTranslations("IssueUI");
  const tPr = useTranslations("PullRequests");
  const tCommon = useTranslations("Common");
  const router = useRouter();
  const { link: repository } = useProjectGitLinkQuery(projectId);
  const pullRequests = useIssuePullRequestsQuery(issueId);
  const linkIssues = useLinkIssuesToPullRequest();
  const { isPending: unlinking, requestUnlink } = usePrUnlinkConfirmation();
  const [picking, setPicking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const linkedIds = useMemo(() => pullRequests.map((pr) => pr.prId), [pullRequests]);
  const open = useCallback((prId: string) => router.push(pullRequestHref(prId)), [router]);

  const canLink = !readOnly && !!repository;
  if (pullRequests.length === 0 && !canLink) return null;
  const shown = expanded ? pullRequests : pullRequests.slice(0, COLLAPSED_PULL_REQUESTS);

  return (
    <div className="rounded-lg">
      <PropertyRow label={t("codePullRequests")}>
        {canLink && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={tPr("linkToPullRequest")}
                aria-haspopup="dialog"
                className={cn(TRIGGER, "text-muted-foreground")}
                onClick={() => setPicking(true)}
              >
                <HugeiconsIcon icon={Link02Icon} className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{tPr("linkToPullRequest")}</TooltipContent>
          </Tooltip>
        )}
      </PropertyRow>
      {pullRequests.length > 0 && (
        <ul className="-mx-1.5 flex flex-col pb-2">
          {shown.map((pr) => (
            <PullRequestRow
              key={pr.prId}
              pr={pr}
              onOpen={open}
              onUnlink={readOnly ? undefined : () => requestUnlink({ prId: pr.prId, issueId, identifier })}
              unlinking={unlinking}
            />
          ))}
        </ul>
      )}
      {pullRequests.length > COLLAPSED_PULL_REQUESTS && !expanded && (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 mb-2 text-muted-foreground"
          onClick={() => setExpanded(true)}
        >
          {tCommon("showMore")}
        </Button>
      )}
      {picking && (
        <PullRequestPalettePicker
          projectId={projectId}
          subject={identifier}
          linkedPullRequestIds={linkedIds}
          onClose={() => setPicking(false)}
          onSelect={(target) => {
            setPicking(false);
            void linkIssues([issueId], {
              prId: target.prId, prNumber: target.pr_number, state: target.pr_state,
            });
          }}
        />
      )}
    </div>
  );
});

function PullRequestRow({
  pr,
  onOpen,
  onUnlink,
  unlinking,
}: {
  pr: LinkedIssuePr;
  onOpen: (prId: string) => void;
  /** Asks to unlink the pull request; absent for readers. */
  onUnlink?: () => void;
  unlinking: boolean;
}) {
  const t = useTranslations("IssueUI");
  const tAgent = useTranslations("Agent");
  const unlinkLabel = t("unlinkPullRequest", { number: pr.prNumber });
  return (
    <li className="group/prrow flex min-h-8 items-center gap-1 rounded-md hover:bg-muted/60">
      <PullRequestHoverCard pr={pr} onOpen={() => onOpen(pr.prId)}>
        <button
          type="button"
          onClick={() => onOpen(pr.prId)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AppIcon
            icon={PR_STATE_ICONS[pr.state]}
            // The state's color without its badge background.
            className={cn("size-4 shrink-0 text-muted-foreground", PR_STATE_STYLES[pr.state], "bg-transparent dark:bg-transparent")}
          />
          <span className="sr-only">{tAgent(STATE_LABELS[pr.state])}</span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">#{pr.prNumber}</span>
          {pr.title && <TruncatedText text={pr.title} className="block min-w-0 flex-1 truncate text-sm" />}
        </button>
      </PullRequestHoverCard>
      {onUnlink && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={unlinkLabel}
              disabled={unlinking}
              className="mr-1 size-6 shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/prrow:opacity-100 focus-visible:opacity-100 touch:opacity-100"
              onClick={onUnlink}
            >
              <HugeiconsIcon icon={Unlink01Icon} className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">{unlinkLabel}</TooltipContent>
        </Tooltip>
      )}
    </li>
  );
}
