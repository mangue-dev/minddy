"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, PencilEdit02Icon, TicketIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { FormDialog } from "@/components/form-dialog";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import type { CodeSession, CodeSessionDetail } from "@/lib/code-agent/sessions";
import { codeSessionQueryKey, deleteCodeSessionApi, updateCodeSessionApi } from "@/lib/code-sessions-api";
import { useAuthOptional } from "@/lib/auth-context";
import { useIssuePanelActions } from "@/lib/issue-panel-context";
import { MY_CODE_SESSIONS_KEY, issueCodeSessionsQueryKey } from "@/lib/query-keys";

/** Characters a conversation's title holds (`updateCodeSessionSchema`). */
const TITLE_MAX_CHARS = 200;

/**
 * What can be done with a code conversation (MIN-1234), the same from its
 * row's right-click menu and from its header: rename it, open its issue,
 * delete it. Only its owner renames or deletes it, and not while its agent
 * works, which would go on without a conversation. `dialogs` goes in the page.
 */
export function useCodeSessionActions({ onDeleted }: { onDeleted: (sessionId: string) => void }): {
  actionsFor: (session: CodeSession) => ContextMenuAction[];
  dialogs: ReactNode;
} {
  const t = useTranslations("AgentsPage");
  const tField = useTranslations("Field");
  const tCommon = useTranslations("Common");
  const client = useQueryClient();
  const userId = useAuthOptional()?.user?.id ?? null;
  const { openIssue } = useIssuePanelActions();
  const [renaming, setRenaming] = useState<CodeSession | null>(null);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CodeSession | null>(null);

  const refreshLists = (session: CodeSession) => Promise.all([
    client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY }),
    ...(session.issueId ? [client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(session.issueId) })] : []),
  ]);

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
    const { issueId } = session;
    return [
      ...(own ? [{
        id: "code-session-rename",
        label: t("rename"),
        icon: <HugeiconsIcon icon={PencilEdit02Icon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => {
          setTitle(session.title ?? "");
          setRenaming(session);
        },
      }] : []),
      ...(issueId ? [{
        id: "code-session-open-issue",
        label: t("openIssue"),
        icon: <HugeiconsIcon icon={TicketIcon} className="size-4" />,
        transfersFocus: true,
        onSelect: () => openIssue(session.projectId, issueId),
      }] : []),
      ...(own ? [{
        id: "code-session-delete",
        label: tCommon("delete"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
        variant: "destructive" as const,
        disabled: status === "running" || status === "waiting_input",
        transfersFocus: true,
        onSelect: () => setDeleting(session),
      }] : []),
    ];
  }, [userId, openIssue, t, tCommon]);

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
        title={t("deleteTitle", { title: deleting ? deleting.title ?? CODE_AGENT_CLI_LABELS[deleting.cli] : "" })}
        description={t("deleteDescription")}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        closeOnConfirm={false}
        onConfirm={remove}
      />
    </>
  );
  return { actionsFor, dialogs };
}
