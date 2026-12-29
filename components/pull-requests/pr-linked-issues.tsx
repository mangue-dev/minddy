"use client";

import { cn } from "@/lib/utils";
import { COARSE_HIT_AREA } from "@/components/ui/touch-target";
import { TruncatedText } from "@/components/ui/truncated-text";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon, Link02Icon, Unlink04Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { usePrCompact } from "./pr-compact";
import { usePrUnlinkConfirmation } from "./pr-unlink-confirmation";
import { issueIdentifier } from "@/lib/issue-constants";
import { StatusIndicator } from "@/components/issue-indicators";
import type { PullRequestListItem } from "@/lib/agent-api";

export function linkedIssues(item: PullRequestListItem): NonNullable<PullRequestListItem["issues"]> {
  return item.issues ?? (item.issue && item.project ? [{
    ...item.issue, project_id: item.project.id, project_key: item.project.key,
  }] : []);
}

/** Show one issue inline, or keep all linked issues together in a popover. */
export function PrLinkedIssues({ item, onOpenIssue, inBody = false }: {
  item: PullRequestListItem;
  /** Under the title, where a phone shows them: the count keeps its words. */
  inBody?: boolean;
  onOpenIssue: (issueId: string, projectId: string) => void;
}) {
  const t = useTranslations("PullRequests");
  const compact = usePrCompact();
  const unlink = usePrUnlinkConfirmation();
  const [open, setOpen] = useState(false);
  const issues = linkedIssues(item);
  const first = issues[0];
  if (!first) return null;
  const unlinkButton = (issue: typeof first) => {
    const identifier = issueIdentifier(issue.project_key, issue.number);
    const label = t("unlinkIssueLabel", { identifier });
    return <AppTooltip label={label}>
      <Button variant="ghost" size="icon-sm" className="size-6 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:text-destructive"
        aria-label={label} disabled={unlink.isPending}
        onClick={() => { setOpen(false); unlink.requestUnlink({ prId: item.prId, issueId: issue.id, identifier }); }}>
        {unlink.isPending && unlink.variables?.issueId === issue.id
          ? <Spinner className="size-3.5" />
          : <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" aria-hidden />}
      </Button>
    </AppTooltip>;
  };
  return (
    <span className="flex min-w-0 items-center gap-1">
      {issues.length === 1 ? (
        <>
          <AppTooltip label={t("linkedIssue")}>
            <button
              type="button"
              onClick={() => onOpenIssue(first.id, first.project_id)}
              className={cn("flex min-w-0 items-center gap-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", inBody && `relative ${COARSE_HIT_AREA}`)}
            >
              <HugeiconsIcon icon={Link02Icon} data-testid="pr-issue-link-icon" className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{issueIdentifier(first.project_key, first.number)}</span>
            </button>
          </AppTooltip>
          {/* A narrow header keeps this room for the identifier: the more
              menu unlinks the issue there (PrUnlinkMenuItem). */}
          {compact ? null : unlinkButton(first)}
        </>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm"
              aria-label={compact && !inBody ? t("linkedIssues", { count: issues.length }) : undefined}
              className="h-6 gap-1 px-1.5 font-sans text-xs font-normal text-muted-foreground">
              <HugeiconsIcon icon={Link02Icon} className="size-3.5" aria-hidden />
              {/* The count alone stays readable where the label would be cut short. */}
              {compact && !inBody ? issues.length : <>
                {t("linkedIssues", { count: issues.length })}
                <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" aria-hidden />
              </>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="max-h-80 w-80 overflow-y-auto p-1">
            {issues.map((issue) => (
              <div key={issue.id} className="flex items-center gap-1">
                <button type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => { setOpen(false); onOpenIssue(issue.id, issue.project_id); }}>
                  {/* The issue's status, as in the relations popover. */}
                  {issue.status ? (
                    <StatusIndicator status={issue.status} className="size-4 shrink-0" />
                  ) : null}
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{issueIdentifier(issue.project_key, issue.number)}</span>
                  <TruncatedText text={issue.title} className={issue.status === "done" ? "truncate text-muted-foreground line-through" : "truncate"} />
                </button>
                {unlinkButton(issue)}
              </div>
            ))}
          </PopoverContent>
        </Popover>
      )}
    </span>
  );
}

/**
 * Unlinks the pull request's only issue from its more menu, where the header is
 * too narrow for the button. Several issues keep their buttons in the popover.
 */
export function PrUnlinkMenuItem({ item }: { item: PullRequestListItem }) {
  const t = useTranslations("PullRequests");
  const unlink = usePrUnlinkConfirmation();
  const issues = linkedIssues(item);
  const issue = issues[0];
  if (!issue || issues.length > 1) return null;
  const identifier = issueIdentifier(issue.project_key, issue.number);
  return (
    <DropdownMenuItem disabled={unlink.isPending}
      onSelect={() => unlink.requestUnlink({ prId: item.prId, issueId: issue.id, identifier })}>
      <HugeiconsIcon icon={Unlink04Icon} />
      {t("unlinkIssueLabel", { identifier })}
    </DropdownMenuItem>
  );
}
