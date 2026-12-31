"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Clock04Icon, Copy01Icon, Delete02Icon, Download01Icon, EyeIcon, FileLockIcon, MoreHorizontalIcon,
  PencilEdit02Icon, PlusSignIcon, Refresh01Icon, UserRemove01Icon,
} from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyScene } from "@/components/empty-scene";
import { SECRET_ICON } from "@/components/feature-icons";
import { RowsSkeleton } from "@/components/loading-skeletons";
import {
  SecretFormDialog, SecretHistoryDialog, SecretValueDialog, type SecretFormMode,
} from "@/components/settings/secret-dialogs";
import { SettingsEmpty, SettingsGroup, SettingsListRow } from "@/components/settings/settings-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MetaList } from "@/components/ui/meta-list";
import { Switch } from "@/components/ui/switch";
import { TruncatedText } from "@/components/ui/truncated-text";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import type { ProjectSecret, ProjectSecretsView } from "@/lib/project-secrets";
import {
  deleteSecretApi, projectSecretsKey, projectSecretsQueryOptions, readSecretValueApi, setSecretAccessApi,
} from "@/lib/project-secrets-api";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import type { Member } from "@/lib/types";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { useMembersQuery } from "@/lib/use-members-query";

/**
 * Project settings → Secrets (MIN-1277): the passwords, tokens and files the
 * project's work needs, and who may open them. Someone without access learns
 * only whom to ask. A value is fetched when the person copies, shows or
 * downloads it, and never enters the query cache.
 */
export function ProjectSecretsSection({ projectId }: { projectId: string }) {
  const t = useTranslations("Secrets");
  const { data, isPending, isError } = useQuery(projectSecretsQueryOptions(projectId));
  const { members } = useMembersQuery(projectId, true);
  const [form, setForm] = useState<{ mode: SecretFormMode; secret: ProjectSecret | null } | null>(null);
  const owner = members.find((member) => member.is_owner);
  const allowed = data && data.access !== "none" ? data : null;
  const canWrite = allowed?.ready === true && allowed.access !== "read";

  return (
    <div className="flex flex-col gap-8">
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.projectSecrets}
        title={t("title")}
        help={t("help")}
        action={canWrite ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ mode: "create", secret: null })}>
            <HugeiconsIcon icon={PlusSignIcon} />
            {t("new")}
          </Button>
        ) : null}
      >
        {isPending ? (
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : isError ? (
          <SettingsEmpty>{t("loadFailed")}</SettingsEmpty>
        ) : !allowed ? (
          <SettingsEmpty>{owner ? t("noAccess", { owner: displayName(owner) }) : t("noAccessUnknownOwner")}</SettingsEmpty>
        ) : !allowed.ready ? (
          <SettingsEmpty>{t("notReady")}</SettingsEmpty>
        ) : allowed.secrets.length === 0 ? (
          <EmptyScene size="compact" icon={SECRET_ICON} title={t("empty")} />
        ) : (
          allowed.secrets.map((secret) => (
            <SecretRow key={secret.id} secret={secret} members={members} canWrite={canWrite}
              onForm={(mode) => setForm({ mode, secret })} />
          ))
        )}
      </SettingsGroup>
      {allowed ? <SecretPeople projectId={projectId} view={allowed} members={members} /> : null}
      {form ? (
        <SecretFormDialog projectId={projectId} mode={form.mode} secret={form.secret} onClose={() => setForm(null)} />
      ) : null}
    </div>
  );
}

/** A file name for a value that has none, from what the person called it. */
const downloadName = (secret: ProjectSecret) => secret.fileName ?? `${secret.name.replace(/[/\\:*?"<>|]/g, "-")}.txt`;

function saveBytes(bytes: Uint8Array<ArrayBuffer>, fileName: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Safari reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function SecretRow({ secret, members, canWrite, onForm }: {
  secret: ProjectSecret;
  members: Member[];
  canWrite: boolean;
  onForm: (mode: SecretFormMode) => void;
}) {
  const t = useTranslations("Secrets");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<"value" | "history" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: projectSecretsKey(secret.projectId) });
  const failed = (error: Error) => {
    toast.error(error.message);
    // Someone may have deleted or replaced it meanwhile.
    void refresh();
  };
  const feedback = useCopyFeedback();
  const copy = useMutation({
    mutationFn: () => feedback.copy(
      readSecretValueApi(secret).then((bytes) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes))),
    onSuccess: (done) => done ? toast.success(t("copied")) : toast.error(tc("copyFailed")),
    onError: failed,
  });
  const download = useMutation({
    // Saved here, so that the mutation's result never holds the value.
    mutationFn: async () => saveBytes(await readSecretValueApi(secret), downloadName(secret)),
    onError: failed,
  });
  const remove = useMutation({
    mutationFn: () => deleteSecretApi(secret),
    onSuccess: () => {
      queryClient.setQueryData<ProjectSecretsView>(projectSecretsKey(secret.projectId), (current) =>
        current && current.access !== "none"
          ? { ...current, secrets: current.secrets.filter((item) => item.id !== secret.id) } : current);
      setDeleting(false);
    },
    onError: failed,
  });

  const waiting = secret.revision === 0;
  const isFile = secret.fileName !== null || secret.isText === false;
  return (
    <>
      <SettingsListRow
        icon={isFile ? FileLockIcon : SECRET_ICON}
        title={
          <span className="flex min-w-0 items-center gap-2">
            <TruncatedText text={secret.name} className="truncate" />
            {waiting ? <Badge variant="outline">{t("waiting")}</Badge> : null}
          </span>
        }
        subtitle={secret.fileName && secret.note
          // On a narrow row the note is cut first: the file name says what is saved.
          ? <MetaList className="flex w-full flex-nowrap [&>span:first-child]:max-w-3/5 [&>span:first-child]:shrink-0"
              items={[<TruncatedText key="file" text={secret.fileName} />, <TruncatedText key="note" text={secret.note} />]} />
          : secret.fileName ?? (secret.note || undefined)}
        action={
          <>
            {waiting ? (canWrite ? (
              <Button type="button" variant="outline" size="sm" onClick={() => onForm("value")}>{t("addValue")}</Button>
            ) : null) : isFile ? (
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t("download")}
                disabled={download.isPending} onClick={() => download.mutate()}>
                <HugeiconsIcon icon={Download01Icon} />
              </Button>
            ) : (
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t("copy")}
                disabled={copy.isPending} onClick={() => copy.mutate()}>
                <CopyStateIcon copied={feedback.copied} checkClassName="text-primary" />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={tc("moreActions")}>
                  <HugeiconsIcon icon={MoreHorizontalIcon} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!waiting && secret.isText ? (
                  <DropdownMenuItem onSelect={() => setDialog("value")}>
                    <HugeiconsIcon icon={EyeIcon} />
                    {t("show")}
                  </DropdownMenuItem>
                ) : null}
                {!waiting && secret.isText && isFile ? (
                  <DropdownMenuItem onSelect={() => copy.mutate()}>
                    <HugeiconsIcon icon={Copy01Icon} />
                    {t("copy")}
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => setDialog("history")}>
                  <HugeiconsIcon icon={Clock04Icon} />
                  {t("history")}
                </DropdownMenuItem>
                {canWrite ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => onForm("details")}>
                      <HugeiconsIcon icon={PencilEdit02Icon} />
                      {tc("edit")}
                    </DropdownMenuItem>
                    {waiting ? null : (
                      <DropdownMenuItem onSelect={() => onForm("value")}>
                        <HugeiconsIcon icon={Refresh01Icon} />
                        {t("replace")}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                      <HugeiconsIcon icon={Delete02Icon} />
                      {tc("delete")}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />
      {dialog === "value" ? <SecretValueDialog secret={secret} onClose={() => setDialog(null)} /> : null}
      {dialog === "history" ? <SecretHistoryDialog secret={secret} members={members} onClose={() => setDialog(null)} /> : null}
      <ConfirmDeleteDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("deleteTitle", { name: secret.name })}
        description={t("deleteDescription")}
        confirmLabel={tc("delete")}
        cancelLabel={tc("cancel")}
        closeOnConfirm={false}
        isLoading={remove.isPending}
        onConfirm={() => remove.mutateAsync().catch(() => undefined)}
      />
    </>
  );
}

/** Who may open the secrets: the owner changes the list, the others on it read it. */
function SecretPeople({ projectId, view, members }: {
  projectId: string;
  view: Exclude<ProjectSecretsView, { access: "none" }>;
  members: Member[];
}) {
  const t = useTranslations("Secrets");
  const tMembers = useTranslations("Members");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const [revoking, setRevoking] = useState<Member | null>(null);
  const manages = view.access === "manage";
  const change = useMutation({
    mutationFn: ({ member, allowed }: { member: Member; allowed: boolean }) =>
      setSecretAccessApi(projectId, member.user_id, allowed),
    onMutate: ({ member, allowed }) => {
      queryClient.setQueryData<ProjectSecretsView>(projectSecretsKey(projectId), (current) =>
        current && current.access !== "none" ? {
          ...current,
          people: allowed ? [...current.people, member.user_id] : current.people.filter((id) => id !== member.user_id),
        } : current);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectSecretsKey(projectId) }),
  });
  const shown = members.filter((member) => member.is_owner || manages || view.people.includes(member.user_id));
  // Alone in the project, there is nobody to choose.
  if (members.length < 2) return null;

  return (
    <SettingsGroup title={t("accessTitle")} help={t("accessHelp")}>
      {shown.map((member) => {
        const name = displayName(member);
        const allowed = view.people.includes(member.user_id);
        return (
          <SettingsListRow
            key={member.user_id}
            avatar={<UserAvatar seed={member.avatar_seed} className="size-8" />}
            title={name}
            subtitle={member.role === "reader" ? t("readerHint") : undefined}
            action={member.is_owner ? (
              <Badge variant="secondary">{tMembers("owner")}</Badge>
            ) : manages ? (
              <Switch
                checked={allowed}
                aria-label={t("accessSwitch", { name })}
                onCheckedChange={(next) => next ? change.mutate({ member, allowed: true }) : setRevoking(member)}
              />
            ) : null}
          />
        );
      })}
      <ConfirmDeleteDialog
        icon={UserRemove01Icon}
        open={revoking !== null}
        onOpenChange={(open) => { if (!open) setRevoking(null); }}
        title={t("revokeTitle", { name: revoking ? displayName(revoking) : "" })}
        description={t("revokeDescription")}
        confirmLabel={t("revoke")}
        cancelLabel={tc("cancel")}
        onConfirm={() => { if (revoking) change.mutate({ member: revoking, allowed: false }); }}
      />
    </SettingsGroup>
  );
}
