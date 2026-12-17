"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import { CodeChat } from "./code-chat";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodeSessionRow } from "./code-session-row";

/**
 * The issue panel's Code tab (MIN-1132): the conversations of every member on
 * the issue and on the pull requests linked to it, and the one being read or
 * started, which takes the tab's whole height. Build and new conversations
 * need the desktop app; elsewhere the tab reads.
 */
export default function IssueCodeSessions({ state, projectId, issueId, branch, onBuild, onBuildStarted }: {
  state: IssueCodeSessionsState;
  projectId: string;
  issueId: string;
  /** The branch the issue's worktree gets the first time. */
  branch: string;
  onBuild: () => void;
  /** A Build that had to go through the composer took its prompt. */
  onBuildStarted: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const { view, setView, sessions, canStart } = state;

  const back = (
    <IconButton
      size="sm"
      aria-label={t("allConversations")}
      className="-ml-1.5 text-muted-foreground hover:text-foreground"
      onClick={() => setView({ kind: "list" })}
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} />
    </IconButton>
  );

  if (view.kind === "chat") {
    return <CodeChat key={view.sessionId} sessionId={view.sessionId} headerStart={back} className="min-h-0 flex-1" />;
  }
  if (view.kind === "starting") {
    return <p role="status" className="px-6 py-4 text-sm"><span className="text-shimmer">{t("agentStarting")}</span></p>;
  }
  if (view.kind === "new") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 pt-3 pb-5">
        <div className="flex items-center gap-1">
          {back}
          <h3 className="text-sm font-medium">{view.build ? t("build") : tAssistant("newConversation")}</h3>
        </div>
        <CodeNewSession
          projectId={projectId}
          origin="issue"
          issueId={issueId}
          branch={branch}
          initialMessage={view.message}
          initialProblem={view.problem}
          onStarted={(sessionId) => {
            if (view.build) onBuildStarted();
            setView({ kind: "chat", sessionId });
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-6">
      {canStart ? (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={onBuild}>{t("build")}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setView({ kind: "new", build: false })}>
            {tAssistant("newConversation")}
          </Button>
        </div>
      ) : null}
      {sessions ? (
        sessions.length > 0 ? (
          <ul className="-mx-3 flex flex-col">
            {sessions.map((session) => (
              <li key={session.id}>
                <CodeSessionRow session={session} onOpen={() => setView({ kind: "chat", sessionId: session.id })} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("listEmpty")}</p>
        )
      ) : state.failed ? (
        <CodeErrorMessage text={t("listLoadFailed")} />
      ) : (
        <RowsSkeleton rows={2} leading="avatar-sm" secondLine className="gap-3" />
      )}
    </div>
  );
}
