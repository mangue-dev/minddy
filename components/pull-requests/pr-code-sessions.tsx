"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { CodeSessionRow } from "@/components/code-agent/code-session-row";
import { PropertyRow } from "@/components/issue-property-fields";
import { Button } from "@/components/ui/button";
import { workingSessionsPoll } from "@/lib/code-agent/code-activity";
import { watchesPullRequest, type CodeSession } from "@/lib/code-agent/sessions";
import { fetchPullRequestCodeSessions } from "@/lib/code-sessions-api";
import { pullRequestCodeSessionsQueryKey } from "@/lib/query-keys";

/** Conversations listed before "Show more". */
const COLLAPSED_CONVERSATIONS = 5;

/**
 * The code agent conversations that worked on a pull request (MIN-1318), read
 * by its page along with the pull request, so the list is there when it shows.
 */
export function usePrCodeSessions(prId: string): CodeSession[] | undefined {
  return useQuery({
    queryKey: pullRequestCodeSessionsQueryKey(prId),
    queryFn: () => fetchPullRequestCodeSessions(prId),
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
  }).data;
}

/**
 * Those conversations as one more row of the pull request's properties, the
 * one that watches it first. Absent when the viewer can open none.
 */
export function PrCodeSessions({ prId, sessions, onOpen }: {
  prId: string;
  sessions: readonly CodeSession[] | undefined;
  onOpen: (sessionId: string) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tCommon = useTranslations("Common");
  const [expanded, setExpanded] = useState(false);
  if (!sessions?.length) return null;
  const ordered = [...sessions].sort((a, b) => Number(watchesPullRequest(b, prId)) - Number(watchesPullRequest(a, prId)));
  const shown = expanded ? ordered : ordered.slice(0, COLLAPSED_CONVERSATIONS);
  return (
    <section data-testid="pr-code-sessions" aria-label={t("agentConversations")}>
      <PropertyRow label={t("agentConversations")}>{null}</PropertyRow>
      {/* The rows' inset hangs outside, so their avatars line up with the labels. */}
      <ul className="-mx-2.5 flex flex-col gap-0.5">
        {shown.map((session) => (
          <li key={session.id}>
            <CodeSessionRow session={session} pullRequestId={prId} onOpen={() => onOpen(session.id)} />
          </li>
        ))}
      </ul>
      {ordered.length > shown.length ? (
        <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground" onClick={() => setExpanded(true)}>
          {tCommon("showMore")}
        </Button>
      ) : null}
    </section>
  );
}
