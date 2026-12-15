"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { HelpHint } from "@/components/settings/help-hint";
import { useGitRelayDocsHref } from "@/components/git/git-availability";
import { AdminAiProviders } from "@/components/admin/admin-ai-providers";
import { RelaySwitch, useGitChannel } from "@/components/admin/admin-git-section";
import { ReauthDialog, useGuardedWrite } from "@/components/admin/admin-guarded-write";
import {
  INSTANCE_VARIABLE_ERROR_KEYS,
  INSTANCE_VARIABLES_QUERY_KEY,
  RestartNotice,
  useInstanceVariablesQuery,
  writeInstanceVariable,
} from "@/components/admin/admin-variables-dashboard";
import { useInstanceOperations } from "@/components/admin/admin-instance-status";
import type { CapabilityId } from "@/lib/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import { useAdminAccess } from "@/lib/use-is-admin";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";
import { aiKeysQueryKey } from "@/lib/use-ai-keys-query";
import { usePublicReachability } from "@/lib/use-public-reachability";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

type ItemId = "ai" | "git" | "email";

/** What makes each item ready, read in the instance capabilities. */
const ITEM_CAPABILITIES: Record<ItemId, readonly CapabilityId[]> = {
  ai: ["instanceAi"],
  git: ["github", "gitlab"],
  email: ["transactionalEmail"],
};

/** The instance's own GitHub App and GitLab application, entered when the relay is off. */
const GIT_KEYS = [
  "GITHUB_APP_ID",
  "GITHUB_APP_SLUG",
  "GITHUB_APP_CLIENT_ID",
  "GITHUB_APP_CLIENT_SECRET",
  "GITHUB_APP_PRIVATE_KEY",
  "GITHUB_WEBHOOK_SECRET",
  "GITLAB_OAUTH_CLIENT_ID",
  "GITLAB_OAUTH_CLIENT_SECRET",
  "GITLAB_WEBHOOK_SECRET",
] as const;

/** Resend and its senders; saving them also selects Resend as the provider. */
const EMAIL_KEYS = ["RESEND_API_KEY", "INVITATION_EMAIL_FROM", "FEEDBACK_EMAIL_FROM"] as const;

/**
 * The "Set up your instance" step of a self-hosted instance's onboarding
 * (MIN-1167): AI, Git and, on a server, email, each set up on the spot. The
 * AI opens Administration's providers in a dialog; Git is minddy's relay
 * switch, and turning it off shows the fields of the instance's own app;
 * email shows its fields under its row. On a local instance, which sends no
 * email, the list is the AI and Git.
 *
 * Git and email are written as instance variables, so they change here only
 * where those can be overridden; elsewhere the row only says where it stands.
 * An administrator who has not enabled two-factor authentication yet cannot
 * change anything (MIN-857).
 */
export function InstanceSetupStep({ navigation }: {
  /** The tour's back and skip buttons; the skip reads "Continue" once every item is ready. */
  navigation: (allReady: boolean) => ReactNode;
}) {
  const t = useTranslations("Onboarding");
  const tAdmin = useTranslations("Admin");
  const queryClient = useQueryClient();
  const access = useAdminAccess();
  const canEdit = access === "admin";
  const config = useOptionalRuntimeConfig();
  const { configured, instanceOverrides } = useAdminCapabilities({ enabled: canEdit });
  const variables = canEdit && instanceOverrides;
  const git = useGitChannel(variables).data;
  const local = usePublicReachability() === "local";
  const [aiOpen, setAiOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const relayDocsHref = useGitRelayDocsHref();

  // The page's capabilities until the administrator's own read lands.
  const ready = (id: ItemId) => ITEM_CAPABILITIES[id].some(
    (capability) => configured(capability) ?? config?.capabilities[capability]?.configured === true,
  );
  const items: ItemId[] = local ? ["ai", "git"] : ["ai", "git", "email"];
  const titles: Record<ItemId, string> = { ai: t("instanceAiTitle"), git: t("instanceGitTitle"), email: t("instanceEmailTitle") };

  // A saved setting shows in the list.
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-capabilities"] }),
      queryClient.invalidateQueries({ queryKey: aiKeysQueryKey }),
    ]);
  };

  const setUpButton = (id: ItemId, onClick: () => void) => (
    <Button variant="outline" size="sm" className="shrink-0 rounded-full" onClick={onClick}>
      {ready(id) ? t("instanceChange") : t("instanceSetUp")}
    </Button>
  );

  const control = (id: ItemId): ReactNode => {
    if (id === "ai") return canEdit ? setUpButton(id, () => setAiOpen(true)) : null;
    if (!variables) return null;
    if (id === "email") return emailOpen ? null : setUpButton(id, () => setEmailOpen(true));
    if (!git) return <Skeleton className="h-5 w-28 rounded-full" />;
    return (
      <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden>{tAdmin("git.relay")}</span>
        <HelpHint>
          <span className="flex flex-col gap-2">
            <span>{tAdmin("git.relayHint")}</span>
            <span>{tAdmin("git.relayKeeps")}</span>
            <a href={relayDocsHref} target="_blank" rel="noopener noreferrer" className="self-start underline underline-offset-2 hover:text-foreground">
              {tAdmin("git.docsLink")}
            </a>
          </span>
        </HelpHint>
        {/* On a fresh instance nothing goes through the relay yet: no need to ask. */}
        <RelaySwitch
          id="instance-setup-relay"
          git={git}
          label={tAdmin("git.relay")}
          confirmOff={git.relay.state !== "pending"}
        />
      </span>
    );
  };

  const details = (id: ItemId): ReactNode => {
    if (id === "git" && variables && git?.optedOut) return <VariablesForm keys={GIT_KEYS} onSaved={refresh} />;
    if (id === "email" && variables && emailOpen) {
      return (
        <VariablesForm
          keys={EMAIL_KEYS}
          extra={{ EMAIL_PROVIDER: "resend" }}
          onSaved={async () => {
            await refresh();
            setEmailOpen(false);
          }}
          onCancel={() => setEmailOpen(false)}
        />
      );
    }
    return null;
  };

  return (
    <>
      <ul className="divide-y divide-border-subtle rounded-2xl bg-surface-raised text-left">
        {items.map((id) => {
          const action = control(id);
          return (
            <li key={id} className="px-4 py-3">
              <div className="flex min-h-8 items-center gap-2">
                <span className="text-sm font-medium">{titles[id]}</span>
                {ready(id) ? (
                  <span className="inline-flex text-success">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" aria-hidden />
                    <span className="sr-only">{t("instanceReady")}</span>
                  </span>
                ) : action ? null : (
                  // Where a control is offered, it already says what is missing.
                  <span className="text-xs text-muted-foreground">{t("instanceMissing")}</span>
                )}
                <span className="flex-1" />
                {action}
              </div>
              {details(id)}
            </li>
          );
        })}
      </ul>
      <p className="text-center text-xs text-muted-foreground">
        {canEdit ? t("instanceLaterHint") : t("instanceNeedsTwoFactor")}
      </p>
      {navigation(items.every(ready))}

      {canEdit ? (
        <Dialog
          open={aiOpen}
          onOpenChange={(next) => {
            if (next) return;
            setAiOpen(false);
            void refresh();
          }}
        >
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
            <DialogTitle className="sr-only">{titles.ai}</DialogTitle>
            <AdminAiProviders onChanged={refresh} />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

/**
 * Instance variables as plain fields: a filled field is written on save, an
 * empty one keeps its value, which shows as the placeholder (a secret as its
 * last characters).
 */
function VariablesForm({ keys, extra, onSaved, onCancel }: {
  keys: readonly string[];
  /** Written along with any change. */
  extra?: Record<string, string>;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const queryClient = useQueryClient();
  const variablesQuery = useInstanceVariablesQuery(true);
  const ops = useInstanceOperations();
  const { run, reauth, closeReauth } = useGuardedWrite(INSTANCE_VARIABLE_ERROR_KEYS);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [restartNeeded, setRestartNeeded] = useState(false);

  if (!variablesQuery.data) {
    return variablesQuery.isError
      ? <p role="alert" className="mt-2 text-xs text-destructive">{t("instance.loadError")}</p>
      : <Skeleton className="mt-3 h-32 rounded-xl" />;
  }
  const variables = new Map(variablesQuery.data.map((variable) => [variable.key, variable]));
  const changed = keys.filter((key) => values[key]?.trim());

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const done = await run(async () => {
      for (const key of changed) await writeInstanceVariable(key, values[key].trim());
      for (const [key, value] of Object.entries(extra ?? {})) {
        if (variables.get(key)?.value !== value) await writeInstanceVariable(key, value);
      }
      await queryClient.invalidateQueries({ queryKey: INSTANCE_VARIABLES_QUERY_KEY });
      await onSaved();
    }, t("instance.saved"));
    if (done) {
      if (changed.some((key) => variables.get(key)?.applies === "restart")) setRestartNeeded(true);
      setValues({});
    }
    setSaving(false);
  };

  return (
    <>
      <form onSubmit={save} className="mt-3 flex flex-col gap-3">
        {keys.map((key) => {
          const variable = variables.get(key);
          const id = `instance-setup-${key}`;
          const props = {
            id,
            value: values[key] ?? "",
            onChange: (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value })),
            placeholder: variable?.value ?? undefined,
            autoComplete: "off",
          };
          return (
            <Field key={key} className="gap-1.5">
              <FieldLabel htmlFor={id} className="text-xs">{t(`instance.vars.${key}.label` as MessageKey<"Admin">)}</FieldLabel>
              {variable?.multiline
                ? <Textarea {...props} rows={3} className="font-mono text-xs" />
                : variable?.kind === "secret" ? <PasswordInput {...props} /> : <Input {...props} />}
            </Field>
          );
        })}
        {restartNeeded ? <RestartNotice ops={ops} /> : null}
        <div className="flex justify-end gap-2">
          {onCancel ? (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>{tCommon("cancel")}</Button>
          ) : null}
          <Button type="submit" size="sm" disabled={saving || changed.length === 0}>
            {saving ? <Spinner className="size-3.5" /> : null}
            {tCommon("save")}
          </Button>
        </div>
      </form>
      {/* Outside the form: its own submit would bubble through the portal. */}
      <ReauthDialog request={reauth} onClose={closeReauth} errorKeys={INSTANCE_VARIABLE_ERROR_KEYS} />
    </>
  );
}
