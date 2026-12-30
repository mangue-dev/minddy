"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Clock04Icon, FileLockIcon, KeyRoundIcon, PencilEdit02Icon, Download01Icon } from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { FormDialog } from "@/components/form-dialog";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { TruncatedText } from "@/components/ui/truncated-text";
import { displayName } from "@/lib/display-name";
import {
  MAX_SECRET_BYTES, MAX_SECRET_NAME, MAX_SECRET_NOTE, type ProjectSecret, type SecretEvent,
} from "@/lib/project-secrets";
import {
  createSecretApi, fetchSecretEventsApi, projectSecretsKey, readSecretValueApi, secretEventsKey, updateSecretApi,
  writeSecretValueApi,
} from "@/lib/project-secrets-api";
import type { Member } from "@/lib/types";

export type SecretFormMode = "create" | "details" | "value";

// A value must not reach a spell checker or a browser's form history.
const PRIVATE_FIELD = { autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false } as const;

/** Adds a secret, changes its name and note, or writes its value. */
export function SecretFormDialog({ projectId, mode, secret, onClose }: {
  projectId: string;
  mode: SecretFormMode;
  secret: ProjectSecret | null;
  onClose: () => void;
}) {
  const t = useTranslations("Secrets");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const ids = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(secret?.name ?? "");
  const [note, setNote] = useState(secret?.note ?? "");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const first = secret === null || secret.revision === 0;

  const save = useMutation({
    mutationFn: async () => {
      if (secret && mode === "details") return updateSecretApi(secret, { name: name.trim(), note: note.trim() });
      const value = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(text);
      if (value.byteLength > MAX_SECRET_BYTES) throw new Error(t("tooLarge"));
      if (secret) return writeSecretValueApi(secret, value, file?.name ?? null);
      await createSecretApi(projectId, { name: name.trim(), note: note.trim(), fileName: file?.name ?? null, value });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectSecretsKey(projectId) });
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });

  const pickFile = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > MAX_SECRET_BYTES) return void toast.error(t("tooLarge"));
    if (picked.size === 0) return void toast.error(t("emptyFile"));
    setFile(picked);
    setText("");
    if (mode === "create" && !name.trim()) setName(picked.name.slice(0, MAX_SECRET_NAME));
  };

  const withDetails = mode !== "value";
  const withValue = mode !== "details";
  return (
    <FormDialog
      open
      onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}
      icon={mode === "details" ? PencilEdit02Icon : KeyRoundIcon}
      title={mode === "create" ? t("newTitle")
        : t(mode === "details" ? "editTitle" : first ? "addValueTitle" : "replaceTitle", { name: secret?.name ?? "" })}
      description={mode === "value" && !first ? t("replaceDescription") : undefined}
      submitLabel={mode === "create" ? tc("add") : mode === "value" && !first ? t("replace") : tc("save")}
      submitDisabled={(withDetails && !name.trim()) || (withValue && !text && !file)}
      submitting={save.isPending}
      onSubmit={() => save.mutate()}
      formClassName="flex flex-col gap-4"
      formProps={{ autoComplete: "off" }}
    >
      {withDetails ? (
        <Field>
          <FieldLabel htmlFor={`${ids}-name`}>{t("name")}</FieldLabel>
          <Input id={`${ids}-name`} value={name} maxLength={MAX_SECRET_NAME} autoFocus autoComplete="off"
            placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} />
        </Field>
      ) : null}
      {withValue ? (
        <Field>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={`${ids}-value`}>{t("value")}</FieldLabel>
            <Button type="button" variant="ghost" size="sm" onClick={() => fileInput.current?.click()}>
              <HugeiconsIcon icon={Download01Icon} />
              {t("chooseFile")}
            </Button>
          </div>
          <input ref={fileInput} type="file" className="hidden" onChange={(event) => {
            pickFile(event.target.files?.[0]);
            // Choosing the same file again must count as a change.
            event.target.value = "";
          }} />
          {file ? (
            <div className="flex items-center gap-2 rounded-lg bg-control px-3.5 py-2 text-sm">
              <HugeiconsIcon icon={FileLockIcon} className="size-4 shrink-0 text-muted-foreground" />
              <TruncatedText text={file.name} className="min-w-0 flex-1 truncate" />
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t("removeFile")} onClick={() => setFile(null)}>
                <HugeiconsIcon icon={Cancel01Icon} />
              </Button>
            </div>
          ) : (
            <Textarea id={`${ids}-value`} value={text} autoFocus={mode === "value"} {...PRIVATE_FIELD}
              placeholder={t("valuePlaceholder")} className="max-h-60 overflow-y-auto font-mono wrap-anywhere"
              onChange={(event) => setText(event.target.value)} />
          )}
        </Field>
      ) : null}
      {withDetails ? (
        <Field>
          <FieldLabel htmlFor={`${ids}-note`}>{t("note")}</FieldLabel>
          <Textarea id={`${ids}-note`} value={note} maxLength={MAX_SECRET_NOTE} className="max-h-40 overflow-y-auto"
            placeholder={t("notePlaceholder")} onChange={(event) => setNote(event.target.value)} />
        </Field>
      ) : null}
    </FormDialog>
  );
}

/** Shows a value. It lives in this dialog's state and goes with it. */
export function SecretValueDialog({ secret, onClose }: { secret: ProjectSecret; onClose: () => void }) {
  const t = useTranslations("Secrets");
  const [value, setValue] = useState<string | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  const asked = useRef(false);
  useEffect(() => {
    // Each reading is recorded: a second run of this effect must not add one.
    if (asked.current) return;
    asked.current = true;
    readSecretValueApi(secret)
      .then((bytes) => setValue(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes)))
      .catch((error: Error) => {
        toast.error(error.message);
        close.current();
      });
  }, [secret]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader icon={KeyRoundIcon}>
          <DialogTitle>{secret.name}</DialogTitle>
        </DialogHeader>
        {value === null ? <Skeleton className="h-16 w-full rounded-lg" /> : (
          <Textarea readOnly value={value} aria-label={t("value")} {...PRIVATE_FIELD}
            className="max-h-80 overflow-y-auto font-mono wrap-anywhere" />
        )}
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}

function eventLine(event: SecretEvent, name: string, t: ReturnType<typeof useTranslations<"Secrets">>): string {
  switch (event.action) {
    case "created": return t(event.viaKey ? "eventCreatedByAgent" : "eventCreated", { name });
    case "filled": return t(event.viaKey ? "eventFilledByAgent" : "eventFilled", { name });
    case "replaced": return t("eventReplaced", { name });
    case "read": return t("eventRead", { name });
  }
}

/** Who added, read and replaced a secret, latest first. */
export function SecretHistoryDialog({ secret, members, onClose }: {
  secret: ProjectSecret;
  members: Member[];
  onClose: () => void;
}) {
  const t = useTranslations("Secrets");
  const format = useFormatter();
  const { data, isPending, isError } = useQuery({
    queryKey: secretEventsKey(secret.projectId, secret.id),
    queryFn: ({ signal }) => fetchSecretEventsApi(secret, signal),
    // Each reading adds a line.
    staleTime: 0,
    gcTime: 0,
  });
  const nameOf = (id: string | null) => {
    const member = members.find((item) => item.user_id === id);
    return member ? displayName(member) : t("formerMember");
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader icon={Clock04Icon}>
          <DialogTitle>{t("historyTitle", { name: secret.name })}</DialogTitle>
        </DialogHeader>
        {isPending ? <RowsSkeleton rows={3} rowClassName="py-2" /> : isError ? (
          <p className="text-sm text-muted-foreground">{t("historyFailed")}</p>
        ) : (
          <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto text-sm">
            {data.map((event) => (
              <li key={event.id} className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 wrap-anywhere">{eventLine(event, nameOf(event.actorId), t)}</span>
                <time dateTime={event.createdAt} className="shrink-0 text-xs text-muted-foreground">
                  {format.dateTime(new Date(event.createdAt), { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
