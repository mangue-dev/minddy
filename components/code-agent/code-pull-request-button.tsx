"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import AppLink from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import { PrReadinessIcon } from "@/components/pull-requests/pr-readiness";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { Button } from "@/components/ui/button";
import { SplitButton } from "@/components/ui/split-button";
import { pullRequestHref } from "@/lib/app-urls";
import { useAuthOptional } from "@/lib/auth-context";
import type { CodeSession, CodeSessionPullRequest } from "@/lib/code-agent/sessions";
import { isTerminalPrState } from "@/lib/pull-request-contract";
import { usePullRequestReadinessBatchQuery } from "@/lib/use-pull-request-queries";
import { cn } from "@/lib/utils";
import { CodePullRequestOptions, READINESS_POLL_MS } from "./code-pull-request-options";

/**
 * A conversation's only pull request in its header: a link to it, and its
 * options (`CodePullRequestOptions`) for the conversation's owner while it is
 * open. Its readiness then follows its number, as on an issue card; a draft's
 * is asked of the forge only once the menu opens. Several show in
 * `CodePullRequestsButton` instead.
 */
export function CodePullRequestButton({ session, pullRequest }: {
  session: Pick<CodeSession, "id" | "owner">;
  pullRequest: CodeSessionPullRequest;
}) {
  const t = useTranslations("CodeAgent");
  const userId = useAuthOptional()?.user?.id ?? null;
  const [menuOpen, setMenuOpen] = useState(false);
  const { id: prId, ref, state } = pullRequest;
  const merge = usePullRequestReadinessBatchQuery(
    state === "open" || menuOpen ? [prId] : [], { minPollMs: menuOpen ? 0 : READINESS_POLL_MS });

  const link = (
    <AppLink href={pullRequestHref(prId)}>
      <AppIcon icon={PR_STATE_ICONS[state]} aria-hidden
        className={cn("size-4", PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
      <span><span className="sr-only">{t("pullRequest")} </span>{ref}</span>
      {state === "open" && !merge.loading ? (
        <PrReadinessIcon readiness={merge.readinessByPrId[prId] ?? null}
          unavailable={merge.error || merge.unavailablePrIds.has(prId)} autoMerge={merge.mergeFlowByPrId[prId]?.active === true} />
      ) : null}
    </AppLink>
  );
  if (isTerminalPrState(state) || session.owner.id !== userId) {
    return <Button asChild variant="outline" size="sm" className="shrink-0">{link}</Button>;
  }
  return (
    <SplitButton
      asChild
      variant="outline"
      size="sm"
      className="shrink-0"
      menuOpen={menuOpen}
      onMenuOpenChange={setMenuOpen}
      menuLabel={t("pullRequestOptions", { reference: ref })}
      menuContentProps={{ className: "w-72" }}
      menu={<CodePullRequestOptions sessionId={session.id} pullRequest={pullRequest} merge={merge} />}
    >
      {link}
    </SplitButton>
  );
}
