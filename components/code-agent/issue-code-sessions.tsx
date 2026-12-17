"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { MetaList } from "@/components/ui/meta-list";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import { useLiveNow, useTimeAgo } from "@/lib/use-live-now";
import { cn } from "@/lib/utils";
import { CodeChat } from "./code-chat";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";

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
                <SessionRow session={session} onOpen={() => setView({ kind: "chat", sessionId: session.id })} />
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

function SessionRow({ session, onOpen }: { session: CodeSession; onOpen: () => void }) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const timeAgo = useTimeAgo();
  const now = useLiveNow();
  const status = shownCodeStatus(session, now.getTime());
  const cli = CODE_AGENT_CLI_LABELS[session.cli];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full min-w-0 items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-foreground/5"
    >
      <UserAvatar seed={session.owner.avatarSeed} alt="" className="mt-0.5 size-6" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-3">
          <TruncatedText text={session.title ?? cli} className="min-w-0 flex-1 truncate text-sm font-medium" />
          <span
            className={cn("shrink-0 text-xs text-muted-foreground",
              status === "waiting_input" && "text-warning-strong", status === "error" && "text-destructive")}
          >
            {status === "running" ? <span className="text-shimmer">{t("statusWorking")}</span>
              : status === "waiting_input" ? t("statusWaiting")
              : status === "error" ? t("statusFailed")
              : timeAgo(session.updatedAt)}
          </span>
        </span>
        <MetaList
          className="text-xs text-muted-foreground"
          items={[
            session.owner.name,
            cli,
            session.model ?? t("modelDefault"),
            session.effort ? codeEffortLabel(session.effort, tAgent) : null,
            session.pullRequestId ? (
              <span className="inline-flex items-baseline gap-1">
                <HugeiconsIcon icon={GitPullRequestIcon} className="size-3 shrink-0 self-center" aria-hidden />
                {t("pullRequest")}
              </span>
            ) : null,
          ]}
        />
      </span>
    </button>
  );
}
