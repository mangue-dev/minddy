"use client";

import { useTranslations } from "next-intl";
import AppLink from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import { PR_STATE_LABELS } from "@/components/pull-requests/pr-state-badge";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TruncatedText } from "@/components/ui/truncated-text";
import { pullRequestHref } from "@/lib/app-urls";
import type { CodeSessionPullRequest } from "@/lib/code-agent/sessions";
import { cn } from "@/lib/utils";

/**
 * The other pull requests of a conversation, beside the one it leads with
 * (MIN-1307): a count, and in its menu each one's number, branch and state.
 */
export function CodeOtherPullRequestsButton({ pullRequests }: { pullRequests: readonly CodeSessionPullRequest[] }) {
  const t = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  if (pullRequests.length === 0) return null;
  const label = t("otherPullRequests", { count: pullRequests.length });
  return (
    <DropdownMenu>
      <AppTooltip label={label}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="shrink-0 tabular-nums" aria-label={label}>
            +{pullRequests.length}
          </Button>
        </DropdownMenuTrigger>
      </AppTooltip>
      <DropdownMenuContent align="end" className="w-80">
        {pullRequests.map(({ id, ref, state, branch }) => (
          <DropdownMenuItem key={id} asChild>
            <AppLink href={pullRequestHref(id)}>
              <AppIcon icon={PR_STATE_ICONS[state]} aria-hidden
                className={cn(PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
              <span className="shrink-0">{ref}</span>
              <span className="min-w-0 flex-1">
                {branch ? <TruncatedText text={branch} className="truncate text-muted-foreground" /> : null}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{tPr(PR_STATE_LABELS[state])}</span>
            </AppLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** How many more pull requests a conversation has than the one its row names: `+2`. */
export function CodeOtherPullRequestsCount({ count }: { count: number }) {
  const t = useTranslations("CodeAgent");
  if (count <= 0) return null;
  return (
    <span className="tabular-nums">
      <span aria-hidden> +{count}</span>
      <span className="sr-only"> {t("otherPullRequests", { count })}</span>
    </span>
  );
}
