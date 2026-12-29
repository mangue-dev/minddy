"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, GitPullRequestIcon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { PrReadinessIcon } from "@/components/pull-requests/pr-readiness";
import { PR_STATE_LABELS } from "@/components/pull-requests/pr-state-badge";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { PullRequestLink } from "@/components/pull-requests/pull-request-link";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TruncatedText } from "@/components/ui/truncated-text";
import { useAuthOptional } from "@/lib/auth-context";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { isTerminalPrState } from "@/lib/pull-request-contract";
import { usePullRequestReadinessBatchQuery } from "@/lib/use-pull-request-queries";
import { cn } from "@/lib/utils";
import { CodePullRequestOptions, READINESS_POLL_MS } from "./code-pull-request-options";

/**
 * The pull requests of a conversation that has several (MIN-1307): their
 * count, and in its list each one's number, branch and state, with its own
 * options for the conversation's owner while it is open. Where they stand is
 * read before the list opens, which then shows it at once.
 */
export function CodePullRequestsButton({ session }: { session: Pick<CodeSession, "id" | "owner" | "pullRequests"> }) {
  const t = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  const userId = useAuthOptional()?.user?.id ?? null;
  const [open, setOpen] = useState(false);
  const { pullRequests } = session;
  const merge = usePullRequestReadinessBatchQuery(
    pullRequests.filter(({ state }) => !isTerminalPrState(state)).map(({ id }) => id),
    { minPollMs: open ? 0 : READINESS_POLL_MS });
  const own = session.owner.id === userId;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="shrink-0">
          <HugeiconsIcon icon={GitPullRequestIcon} aria-hidden className="size-4" />
          {/* On a phone the count alone, so the conversation's title keeps the room. */}
          <span className="app-mobile:sr-only">{t("pullRequests", { count: pullRequests.length })}</span>
          <span aria-hidden className="app-desktop:hidden">{pullRequests.length}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-80 w-96 max-w-[calc(100vw-1rem)] overflow-y-auto p-1">
        <ul>
          {pullRequests.map((pullRequest) => {
            const { id, ref, state, branch } = pullRequest;
            const optionsLabel = t("pullRequestOptions", { reference: ref });
            return (
              <li key={id} className="flex items-center gap-1">
                <PullRequestLink prId={id} onClick={() => setOpen(false)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-sm outline-none hover:bg-muted focus-visible:bg-muted">
                  <AppIcon icon={PR_STATE_ICONS[state]} aria-hidden
                    className={cn("size-4 shrink-0", PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
                  {state !== "open" ? null : merge.loading ? <span aria-hidden className="size-4 shrink-0" /> : (
                    <PrReadinessIcon readiness={merge.readinessByPrId[id] ?? null} className="[&>svg]:size-4"
                      unavailable={merge.error || merge.unavailablePrIds.has(id)} autoMerge={merge.mergeFlowByPrId[id]?.active === true} />
                  )}
                  <span className="shrink-0">{ref}</span>
                  <span className="min-w-0 flex-1">
                    {branch ? <TruncatedText text={branch} className="truncate text-muted-foreground" /> : null}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{tPr(PR_STATE_LABELS[state])}</span>
                </PullRequestLink>
                {own && !isTerminalPrState(state) ? (
                  <DropdownMenu>
                    <AppTooltip label={optionsLabel}>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground" aria-label={optionsLabel}>
                          <HugeiconsIcon icon={MoreHorizontalIcon} aria-hidden className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                    </AppTooltip>
                    <DropdownMenuContent align="end" className="w-72">
                      <CodePullRequestOptions sessionId={session.id} pullRequest={pullRequest} merge={merge} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
