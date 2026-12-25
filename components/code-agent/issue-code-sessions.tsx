"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { useAuthOptional } from "@/lib/auth-context";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { issueCodeContext, issueCodeDraft } from "@/lib/code-agent/code-draft";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodeSessionRow } from "./code-session-row";

/** The panel's own inset, which the issue's title and description use. */
const PANEL_COLUMN = "px-6";

/**
 * The issue panel's Code tab (MIN-1132): the conversations of every member on
 * the issue and on the pull requests linked to it, over the composer of a new
 * one, which stays at the bottom. A conversation opens in the assistant's
 * Code mode; one sent from here starts there at once, so it is followed
 * where it goes on rather than in this panel. Starting one needs a machine of
 * the viewer's online (MIN-1212); without one the tab lists them, and says
 * the viewer's own wait for their machine (MIN-1200).
 */
export default function IssueCodeSessions({ state, projectId, issueId, identifier, title, branch }: {
  state: IssueCodeSessionsState;
  projectId: string;
  issueId: string;
  /** What its context pill shows. */
  identifier: string;
  title: string;
  /** The branch a worktree of the issue gets the first time. */
  branch: string;
}) {
  const t = useTranslations("CodeAgent");
  const tAssistant = useTranslations("Assistant");
  const userId = useAuthOptional()?.user?.id ?? null;
  const { sessions, canStart, openSession } = state;
  const assistant = useOptionalAssistantPanelActions();
  // A fresh composer after each conversation it started.
  const [round, setRound] = useState(0);
  const pageContext = useMemo(() => issueCodeContext({ issueId, projectId, identifier, title }),
    [issueId, projectId, identifier, title]);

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
    const hint = hasOwn ? t("noMachineHint") : null;
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list()}
        {hint ? <p className={`${PANEL_COLUMN} py-3 text-sm text-muted-foreground`}>{hint}</p> : null}
      </div>
    );
  }

  return (
    <CodeNewSession
      key={round}
      className="min-h-0 flex-1"
      projectId={projectId}
      origin="issue"
      issueId={issueId}
      branch={branch}
      pageContext={pageContext}
      onSend={assistant ? (text, resources, context, withoutFolder) => {
        setRound((current) => current + 1);
        assistant.open({
          codeDraft: {
            ...issueCodeDraft({ issueId, projectId, branch, identifier, title }, text), attachments: resources, context, withoutFolder,
          },
        });
      } : undefined}
      onStarted={(session, pending) => {
        setRound((current) => current + 1);
        openSession(session.id, pending);
        void state.refresh();
      }}
    >
      {list}
    </CodeNewSession>
  );
}
