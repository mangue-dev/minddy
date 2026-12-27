"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link04Icon, Unlink04Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { IssuePalettePicker } from "@/components/issue-palette-picker";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { PickerLoading } from "@/components/palette-picker-rows";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { canLinkCodeSession, type CodeSession, type CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, fetchMyCodeSessions, setCodeSessionIssueApi } from "@/lib/code-sessions-api";
import { globalBoardQueryFn } from "@/lib/global-board-api";
import { issueIdentifier } from "@/lib/issue-constants";
import { usePalettePicker, type PalettePickerRequest } from "@/lib/palette-picker";
import { useProjects } from "@/lib/projects-context";
import { CODE_SESSION_LISTS_KEY, GLOBAL_BOARD_KEY, MY_CODE_SESSIONS_KEY } from "@/lib/query-keys";
import type { GlobalBoardResponse } from "@/lib/types";
import { useValueWhileOpen } from "@/lib/use-dialog-close-content";
import { useTimeAgo } from "@/lib/use-live-now";

export interface CodeSessionIssueTarget {
  id: string;
  /** "MIN-42", as the confirmations name it. */
  identifier: string;
}

const NO_ISSUES: GlobalBoardResponse["issues"] = [];

/** The ⌘K palette on the issues of a conversation's project. */
function CodeSessionIssuePicker({ session, onPick, onClose }: {
  session: CodeSession;
  onPick: (issue: CodeSessionIssueTarget) => void;
  onClose: () => void;
}) {
  const t = useTranslations("AgentsPage");
  const tPullRequests = useTranslations("PullRequests");
  const { projects } = useProjects();
  const { data, isPending } = useQuery({ queryKey: GLOBAL_BOARD_KEY, queryFn: globalBoardQueryFn, staleTime: 30_000 });
  const all = data?.issues ?? NO_ISSUES;
  const issues = useMemo(() => all.filter((issue) => issue.project_id === session.projectId), [all, session.projectId]);
  const project = projects.find((candidate) => candidate.id === session.projectId);
  if (!project) return null;
  return (
    <IssuePalettePicker
      scope={`code-session-issue:${session.id}`}
      projectId={project.id}
      projectKey={project.key}
      issues={issues}
      loading={isPending}
      placeholder={t("linkIssuePlaceholder")}
      category={t("linkIssue")}
      emptyLabel={tPullRequests("linkIssueEmpty")}
      loadingLabel={tPullRequests("linkIssueLoading")}
      onPick={(issueId) => {
        const issue = issues.find((candidate) => candidate.id === issueId);
        if (issue) onPick({ id: issue.id, identifier: issueIdentifier(project.key, issue.number) });
      }}
      onClose={onClose}
    />
  );
}

/**
 * The ⌘K palette on the viewer's own conversations of an issue's project that
 * are on no issue, the latest first. Those the issue already lists by their
 * pull request are left out.
 */
export function CodeSessionPalettePicker({ projectId, issue, listedIds, onPick, onClose }: {
  projectId: string;
  issue: CodeSessionIssueTarget;
  listedIds: readonly string[];
  onPick: (session: CodeSession) => void;
  onClose: () => void;
}): null {
  const t = useTranslations("AgentsPage");
  const tCommon = useTranslations("Common");
  const tCode = useTranslations("CodeAgent");
  const timeAgo = useTimeAgo();
  const { data, isPending, isError } = useQuery({ queryKey: MY_CODE_SESSIONS_KEY, queryFn: fetchMyCodeSessions });
  const handlers = useRef({ onPick, onClose });
  handlers.current = { onPick, onClose };
  const { id: issueId, identifier } = issue;
  const request = useMemo<PalettePickerRequest>(() => {
    const sessions = (data ?? [])
      .filter((session) => session.projectId === projectId && canLinkCodeSession(session) && !listedIds.includes(session.id))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    return {
      key: `issue-code-session:${issueId}`,
      placeholder: t("linkConversationPlaceholder", { identifier }),
      categories: [{ id: "code-sessions", label: t("linkConversation") }],
      items: sessions.map((session) => ({
        id: `code-session-${session.id}`,
        title: session.title ?? CODE_AGENT_CLI_LABELS[session.cli],
        icon: <McpAgentLogo agent={session.cli} size={16} />,
        contextLabel: timeAgo(session.updatedAt) ?? undefined,
        keywords: [CODE_AGENT_CLI_LABELS[session.cli], ...session.pullRequests.map((pullRequest) => pullRequest.ref)],
        filterCategory: "code-sessions",
        execute: () => handlers.current.onPick(session),
      })),
      status: isPending ? <PickerLoading label={tCommon("loading")} />
        : isError ? tCode("listLoadFailed")
        : sessions.length === 0 ? t("linkConversationEmpty") : undefined,
      onClose: () => handlers.current.onClose(),
    };
  }, [data, isPending, isError, projectId, issueId, identifier, listedIds, timeAgo, t, tCommon, tCode]);
  usePalettePicker(request);
  return null;
}

/**
 * Puts one of the viewer's conversations on an issue, or takes it off
 * (MIN-1355), the same from the Agents page and from an issue's Code tab. Both
 * ask first: on an issue, every member of the project reads the conversation.
 * `dialogs` goes in the page.
 */
export function useCodeSessionIssueLink(): {
  /** Links to `issue`, or to one picked in the palette. */
  requestLink: (session: CodeSession, issue?: CodeSessionIssueTarget) => void;
  requestUnlink: (session: CodeSession, issue: CodeSessionIssueTarget) => void;
  dialogs: ReactNode;
} {
  const t = useTranslations("AgentsPage");
  const tCommon = useTranslations("Common");
  const client = useQueryClient();
  const [picking, setPicking] = useState<CodeSession | null>(null);
  const [linking, setLinking] = useState<{ session: CodeSession; issue: CodeSessionIssueTarget } | null>(null);
  const [unlinking, setUnlinking] = useState<{ session: CodeSession; issue: CodeSessionIssueTarget } | null>(null);
  const [saving, setSaving] = useState(false);

  const requestLink = useCallback((session: CodeSession, issue?: CodeSessionIssueTarget) => {
    if (issue) setLinking({ session, issue });
    else setPicking(session);
  }, []);
  const requestUnlink = useCallback((session: CodeSession, issue: CodeSessionIssueTarget) => setUnlinking({ session, issue }), []);

  const save = async (target: typeof linking, linked: boolean) => {
    if (!target || saving) return;
    const { session, issue } = target;
    setSaving(true);
    try {
      const saved = await setCodeSessionIssueApi(session.id, issue.id, linked);
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(saved.id), (held) =>
        (held ? { ...held, session: { ...held.session, issueId: saved.issueId, issueRef: saved.issueRef } } : held));
      // The lists of both sides, and the agents a board shows at work on the issue.
      await client.invalidateQueries({ queryKey: CODE_SESSION_LISTS_KEY });
      toast.success(t(linked ? "linkIssueDone" : "unlinkIssueDone", { identifier: issue.identifier }));
      (linked ? setLinking : setUnlinking)(null);
    } catch {
      toast.error(t(linked ? "linkIssueFailed" : "unlinkIssueFailed"));
    } finally {
      setSaving(false);
    }
  };

  const linkedTo = useValueWhileOpen(linking !== null, linking?.issue.identifier ?? "");

  const dialogs = (
    <>
      {picking ? (
        <CodeSessionIssuePicker
          session={picking}
          onPick={(issue) => setLinking({ session: picking, issue })}
          onClose={() => setPicking(null)}
        />
      ) : null}
      <Dialog open={linking !== null} onOpenChange={(open) => {
        if (!open && !saving) setLinking(null);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader icon={Link04Icon}>
            <DialogTitle>{t("linkIssueTitle", { identifier: linkedTo })}</DialogTitle>
            <DialogDescription>{t("linkIssueDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setLinking(null)}>{tCommon("cancel")}</Button>
            <Button disabled={saving} onClick={() => void save(linking, true)}>
              {saving ? <Spinner /> : null}
              {t("linkIssueConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        icon={Unlink04Icon}
        open={unlinking !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setUnlinking(null);
        }}
        title={t("unlinkIssueTitle", { identifier: unlinking?.issue.identifier ?? "" })}
        description={t("unlinkIssueDescription")}
        confirmLabel={t("unlinkIssueConfirm")}
        cancelLabel={tCommon("cancel")}
        isLoading={saving}
        closeOnConfirm={false}
        onConfirm={() => save(unlinking, false)}
      />
    </>
  );
  return { requestLink, requestUnlink, dialogs };
}
