"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { useAuthOptional } from "@/lib/auth-context";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession, CodeStartingSession } from "./code-new-session";
import { CodeSessionRow } from "./code-session-row";

/** The panel's own inset, which the issue's title and description use. */
const PANEL_COLUMN = "px-6";

/**
 * The issue panel's Code tab (MIN-1132): the conversations of every member on
 * the issue and on the pull requests linked to it, over the composer of a new
 * one, which stays at the bottom. A conversation opens in the assistant's
 * Code mode, the one sent from here included. Starting one needs the desktop
 * app; elsewhere the tab lists them, and says whether the viewer's own can be
 * driven from here: they can while their computer is on (MIN-1200).
 */
export default function IssueCodeSessions({ state, projectId, issueId, branch, onBuildStarted }: {
  state: IssueCodeSessionsState;
  projectId: string;
  issueId: string;
  /** The branch the issue's worktree gets the first time. */
  branch: string;
  /** A Build that had to go through the composer took its prompt. */
  onBuildStarted: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const userId = useAuthOptional()?.user?.id ?? null;
  const { view, setView, sessions, canStart, openSession } = state;
  // A fresh composer after each conversation it started.
  const [round, setRound] = useState(0);

  if (view.kind === "starting") {
    return <CodeStartingSession key={view.pending.at} pending={view.pending} projectId={projectId} className="min-h-0 flex-1" />;
  }

  // `folderMissing`: the folder's empty state already fills an empty list.
  const list = (folderMissing = false) => sessions ? (
    sessions.length > 0 ? (
      <ul className={`${PANEL_COLUMN} flex flex-col gap-1.5 py-1`}>
        {sessions.map((session) => (
          <li key={session.id}>
            <CodeSessionRow session={session} onOpen={() => openSession(session.id)} />
          </li>
        ))}
      </ul>
    ) : folderMissing ? null : (
      <p className={`${PANEL_COLUMN} py-6 text-center text-sm text-muted-foreground`}>{tAssistant("noConversations")}</p>
    )
  ) : state.failed ? (
    <div className={PANEL_COLUMN}><CodeErrorMessage text={t("listLoadFailed")} /></div>
  ) : (
    <RowsSkeleton rows={2} leading="avatar-sm" secondLine className={`${PANEL_COLUMN} gap-3 py-1`} />
  );

  if (!canStart) {
    const hasOwn = sessions?.some((session) => session.owner.id === userId) ?? false;
    const hint = state.machineAvailable ? t("startOnDesktopHint") : hasOwn ? t("noMachineHint") : null;
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list()}
        {hint ? <p className={`${PANEL_COLUMN} py-3 text-sm text-muted-foreground`}>{hint}</p> : null}
      </div>
    );
  }

  const build = view.kind === "new" && view.build;
  return (
    <CodeNewSession
      // A Build that could not start alone fills the composer with its prompt.
      key={`${view.kind === "new" ? `new:${view.message ?? ""}` : "list"}:${round}`}
      className="min-h-0 flex-1"
      projectId={projectId}
      origin="issue"
      issueId={issueId}
      branch={branch}
      initialMessage={view.kind === "new" ? view.message : undefined}
      initialProblem={view.kind === "new" ? view.problem : undefined}
      onStarted={(session, pending) => {
        if (build) onBuildStarted();
        setView({ kind: "list" });
        setRound((current) => current + 1);
        openSession(session.id, pending);
        void state.refresh();
      }}
    >
      {list}
    </CodeNewSession>
  );
}
