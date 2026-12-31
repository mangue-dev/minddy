"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ComputerTerminal01Icon, Delete02Icon, Link02Icon, PencilEdit02Icon, PinIcon, PinOffIcon, SidebarRight01Icon, TicketIcon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { FormDialog } from "@/components/form-dialog";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { keepsCodeConversations, opensCodeSideChats } from "@/lib/code-agent/acp-profiles";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import { canLinkCodeSession, type CodeSession, type CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, deleteCodeSessionApi, updateCodeSessionApi } from "@/lib/code-sessions-api";
import { useSideChatsAtWork } from "@/lib/code-agent/code-activity";
import { useAuthOptional } from "@/lib/auth-context";
import { useCodeBridge, useCodeDeviceId } from "@/lib/code-agent/use-code-desktop";
import { useCodeSideChats } from "@/lib/code-agent/use-code-side-chats";
import { useIssuePanelActions } from "@/lib/issue-panel-context";
import { SIDE_CHAT_SHORTCUT_KEY } from "@/lib/keyboard/shortcuts";
import { useModShortcut } from "@/lib/keyboard/use-mod-shortcut";
import { MY_CODE_SESSIONS_KEY, issueCodeSessionsQueryKey, sideChatsQueryKey } from "@/lib/query-keys";
import { useCodeSessionIssueLink } from "./code-session-issue-link";

/** Characters a conversation's title holds (`updateCodeSessionSchema`). */
const TITLE_MAX_CHARS = 200;

/** Also run by a double click on the title in the conversation's header. */
export const CODE_SESSION_RENAME_ACTION = "code-session-rename";

/**
 * What can be done with a code conversation (MIN-1234), the same from its
 * row's right-click menu and from its header: open its side chats, open a
 * terminal in its folder on the computer that runs it (MIN-1278), pin it, rename it, open its issue, link it to one or unlink it (MIN-1355), delete
 * it. Only its owner pins, renames, links or deletes it. It is not deleted
 * while its agent or a side chat's works, which would go on without a
 * conversation.
 * `dialogs` goes in the page.
 */
export function useCodeSessionActions({ onDeleted, onSideChats }: {
  onDeleted: (sessionId: string) => void;
  /** Opens the panel of a conversation's side chats (MIN-1279). */
  onSideChats?: (sessionId: string) => void;
}): {
  actionsFor: (session: CodeSession) => ContextMenuAction[];
  dialogs: ReactNode;
} {
  const t = useTranslations("AgentsPage");
  const tAssistant = useTranslations("Assistant");
  const tField = useTranslations("Field");
  const tCommon = useTranslations("Common");
  const tCode = useTranslations("CodeAgent");
  const client = useQueryClient();
  const userId = useAuthOptional()?.user?.id ?? null;
  const { openIssue } = useIssuePanelActions();
  const { requestLink, requestUnlink, dialogs: issueDialogs } = useCodeSessionIssueLink();
  const [renaming, setRenaming] = useState<CodeSession | null>(null);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CodeSession | null>(null);
  const sideChatsAtWork = useSideChatsAtWork();
  const sideChatShortcut = useModShortcut(SIDE_CHAT_SHORTCUT_KEY);
  const sideChats = useCodeSideChats(deleting && !deleting.sideChatOf ? deleting.id : null).data?.length ?? 0;

  const bridge = useCodeBridge();
  const deviceId = useCodeDeviceId();

  const openTerminal = useCallback(async (session: CodeSession) => {
    const outcome = await bridge?.openTerminal?.({
      sessionId: session.id, projectId: session.projectId, withoutFolder: session.withoutFolder,
      sideChatOf: session.sideChatOf?.sessionId ?? null,
    }).catch(() => "failed" as const);
    if (outcome !== "opened") toast.error(t(outcome === "no_folder" ? "openTerminalNoFolder" : "openTerminalFailed"));
  }, [bridge, t]);

  const refreshLists = (session: CodeSession) => Promise.all([
    client.invalidateQueries({ queryKey: session.sideChatOf ? sideChatsQueryKey(session.sideChatOf.sessionId) : MY_CODE_SESSIONS_KEY }),
    ...(session.issueId ? [client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(session.issueId) })] : []),
  ]);

  const togglePin = useCallback(async (session: CodeSession) => {
    const show = (pinnedAt: string | null) => {
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(session.id), (held) =>
        (held ? { ...held, session: { ...held.session, pinnedAt } } : held));
      client.setQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY, (held) =>
        held?.map((listed) => (listed.id === session.id ? { ...listed, pinnedAt } : listed)));
    };
    // A list read before the write would bring the former state back.
    await client.cancelQueries({ queryKey: MY_CODE_SESSIONS_KEY });
    show(session.pinnedAt ? null : new Date().toISOString());
    try {
      show((await updateCodeSessionApi(session.id, { pinned: !session.pinnedAt })).pinnedAt);
    } catch {
      show(session.pinnedAt);
      toast.error(tAssistant("historyUpdateFailed"));
    }
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
  }, [client, tAssistant]);

  const rename = async () => {
    if (!renaming || !title.trim()) return;
    setSaving(true);
    try {
      const saved = await updateCodeSessionApi(renaming.id, { title: title.trim() });
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(saved.id), (held) =>
        (held ? { ...held, session: { ...held.session, title: saved.title } } : held));
      client.setQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY, (held) =>
        held?.map((session) => (session.id === saved.id ? { ...session, title: saved.title } : session)));
      setRenaming(null);
      void refreshLists(saved);
    } catch {
      toast.error(t("renameFailed"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteCodeSessionApi(deleting.id);
    } catch {
      toast.error(t("deleteFailed"));
      return;
    }
    client.setQueryData<CodeSession[]>(MY_CODE_SESSIONS_KEY, (held) => held?.filter((session) => session.id !== deleting.id));
    onDeleted(deleting.id);
    setDeleting(null);
    void refreshLists(deleting);
  };

  const actionsFor = useCallback((session: CodeSession): ContextMenuAction[] => {
    const own = session.owner.id === userId;
    const status = shownCodeStatus(session, Date.now());
    const { issueId, issueRef, projectId } = session;
    return [
      ...(own && onSideChats && opensCodeSideChats(session.cli) ? [{
        id: "code-session-side-chats",
        label: tCode("sideChat"),
        shortcut: sideChatShortcut,
        icon: <HugeiconsIcon icon={SidebarRight01Icon} className="size-4" />,
        // A side chat starts from the CLI's session.
        disabled: session.nativeSessionId === null,
        transfersFocus: true,
        onSelect: () => onSideChats(session.id),
      }] : []),
      ...(own && bridge?.openTerminal && deviceId !== null && session.deviceId === deviceId ? [{
        id: "code-session-terminal",
        label: t("openTerminal"),
        icon: <HugeiconsIcon icon={ComputerTerminal01Icon} className="size-4" />,
        onSelect: () => void openTerminal(session),
      }] : []),
      ...(own ? [{
        id: "code-session-pin",
        label: tAssistant(session.pinnedAt ? "unpinConversation" : "pinConversation"),
        icon: <HugeiconsIcon icon={session.pinnedAt ? PinOffIcon : PinIcon} className="size-4" />,
        onSelect: () => void togglePin(session),
      }, {
        id: CODE_SESSION_RENAME_ACTION,
        label: t("rename"),
        icon: <HugeiconsIcon icon={PencilEdit02Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => {
          setTitle(session.title ?? "");
          setRenaming(session);
        },
      }] : []),
      ...(issueId && projectId ? [{
        id: "code-session-open-issue",
        label: t("openIssue"),
        icon: <HugeiconsIcon icon={TicketIcon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => openIssue(projectId, issueId),
      }] : []),
      ...(own && canLinkCodeSession(session) ? [{
        id: "code-session-link-issue",
        label: t("linkIssue"),
        icon: <HugeiconsIcon icon={Link02Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => requestLink(session),
      }] : []),
      // A side chat follows its main conversation.
      ...(own && issueId && issueRef && !session.sideChatOf ? [{
        id: "code-session-unlink-issue",
        label: t("unlinkIssue"),
        icon: <HugeiconsIcon icon={Unlink01Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => requestUnlink(session, { id: issueId, identifier: issueRef }),
      }] : []),
      ...(own ? [{
        id: "code-session-delete",
        label: tCommon("delete"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
        variant: "destructive" as const,
        disabled: status === "running" || status === "waiting_input" || sideChatsAtWork.has(session.id),
        transfersFocus: true,
        onSelect: () => setDeleting(session),
      }] : []),
    ];
  }, [userId, bridge, deviceId, openTerminal, openIssue, requestLink, requestUnlink, togglePin, onSideChats, sideChatsAtWork, sideChatShortcut, t, tAssistant, tCommon, tCode]);

  const deletingCli = deleting ? CODE_AGENT_CLI_LABELS[deleting.cli] : "";
  const deleteDescription = deleting && keepsCodeConversations(deleting.cli)
    ? t("deleteKeptDescription") : t("deleteDescription", { cli: deletingCli });
  const dialogs = (
    <>
      <FormDialog
        open={renaming !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setRenaming(null);
        }}
        icon={PencilEdit02Icon}
        title={t("renameTitle")}
        className="sm:max-w-md"
        onSubmit={rename}
        submitLabel={tCommon("save")}
        submitDisabled={!title.trim()}
        submitting={saving}
      >
        <Field>
          <FieldLabel htmlFor="code-session-title">{tField("title")}</FieldLabel>
          <Input id="code-session-title" value={title} maxLength={TITLE_MAX_CHARS} autoFocus
            onChange={(event) => setTitle(event.target.value)} />
        </Field>
      </FormDialog>
      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t("deleteTitle", { title: deleting?.title ?? deletingCli })}
        description={sideChats > 0 ? `${deleteDescription} ${tCode("deleteSideChats", { count: sideChats })}` : deleteDescription}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        closeOnConfirm={false}
        onConfirm={remove}
      />
      {issueDialogs}
    </>
  );
  return { actionsFor, dialogs };
}
