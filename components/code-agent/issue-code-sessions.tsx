"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link02Icon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { useAuthOptional } from "@/lib/auth-context";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { issueCodeContext, issueCodeDraft } from "@/lib/code-agent/code-draft";
import type { IssueCodeSessionsState } from "@/lib/use-issue-code-sessions";
import { CodeErrorMessage } from "./code-messages";
import { CodeNewSession } from "./code-new-session";
import { CodeSessionPalettePicker, useCodeSessionIssueLink } from "./code-session-issue-link";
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
 * the viewer's own wait for their machine (MIN-1200). The viewer takes their
 * own conversations off the issue here, and puts others on it (MIN-1355).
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
  const tAgents = useTranslations("AgentsPage");
  const userId = useAuthOptional()?.user?.id ?? null;
  const { sessions, canStart, canLink, openSession } = state;
  const assistant = useOptionalAssistantPanelActions();
  // A fresh composer after each conversation it started.
  const [round, setRound] = useState(0);
  const { requestLink, requestUnlink, dialogs } = useCodeSessionIssueLink();
  const [picking, setPicking] = useState(false);
  const issue = useMemo(() => ({ id: issueId, identifier }), [issueId, identifier]);
  const listedIds = useMemo(() => (sessions ?? []).map((session) => session.id), [sessions]);
  const pageContext = useMemo(() => issueCodeContext({ issueId, projectId, identifier, title }),
    [issueId, projectId, identifier, title]);

  const linkButton = canLink ? (
    <Button type="button" variant="ghost" size="sm" aria-haspopup="dialog" className="text-muted-foreground" onClick={() => setPicking(true)}>
      <HugeiconsIcon icon={Link02Icon} className="size-3.5" />
      {tAgents("linkConversation")}
    </Button>
  ) : null;
  // `folderMissing`: the folder's empty state already fills an empty list.
  const list = (folderMissing = false) => sessions ? (
    sessions.length > 0 ? (
      <div className={PANEL_COLUMN}>
        <ul className="flex flex-col gap-1.5 py-1">
          {sessions.map((session) => (
            <li key={session.id} className="group/session relative">
              <CodeSessionRow session={session} onOpen={() => openSession(session.id)} />
              {canLink && session.owner.id === userId ? (
                // On the row's last line, whose left holds the model alone.
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={tAgents("unlinkIssue")}
                  className="absolute right-2 bottom-1.5 size-6 text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover/session:opacity-100 touch:opacity-100"
                  onClick={() => requestUnlink(session, issue)}
                >
                  <HugeiconsIcon icon={Unlink01Icon} className="size-3.5" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        {linkButton}
      </div>
    ) : folderMissing ? null : (
      <div className={`${PANEL_COLUMN} flex flex-col items-center gap-2 py-6`}>
        <p className="text-center text-sm text-muted-foreground">{tAssistant("noConversations")}</p>
        {linkButton}
      </div>
    )
  ) : state.failed ? (
    <div className={PANEL_COLUMN}><CodeErrorMessage text={t("listLoadFailed")} /></div>
  ) : (
    <RowsSkeleton rows={2} leading="avatar-sm" secondLine className={`${PANEL_COLUMN} gap-3 py-1`} />
  );

  const linking = (
    <>
      {picking ? (
        <CodeSessionPalettePicker
          projectId={projectId}
          issue={issue}
          listedIds={listedIds}
          onPick={(session) => requestLink(session, issue)}
          onClose={() => setPicking(false)}
        />
      ) : null}
      {dialogs}
    </>
  );

  if (!canStart) {
    const hasOwn = sessions?.some((session) => session.owner.id === userId) ?? false;
    const hint = hasOwn ? t("noMachineHint") : null;
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list()}
        {hint ? <p className={`${PANEL_COLUMN} py-3 text-sm text-muted-foreground`}>{hint}</p> : null}
        {linking}
      </div>
    );
  }

  return (<>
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
    {linking}
  </>);
}
