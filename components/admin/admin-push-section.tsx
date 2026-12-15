"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { ReauthDialog, SaveError, useGuardedWrite, type ErrorKeys } from "@/components/admin/admin-guarded-write";
import { StateMark } from "@/components/admin/admin-instance-status";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import type { MessageKey } from "@/lib/i18n-keys";
import { RefreshIcon } from "@hugeicons/core-free-icons";

/**
 * Administration → Instance → Push notifications (MIN-856), self-hosted only.
 *
 * Browsers get their notifications straight from this instance, signed with
 * the VAPID pair of the environment file or, without one, the pair the
 * instance created for itself (`lib/server/push/instance-vapid.ts`). The
 * section says which, whether notifications can leave, and lets an
 * administrator replace the instance's own pair. The iOS, macOS and Windows
 * apps cannot be reached from a self-hosted instance: APNs and WNS need
 * minddy's own credentials, and the section says so.
 */

type AdminKey = MessageKey<"Admin">;

interface WebPushView {
  source: "file" | "instance" | "partial" | "none";
  ready: boolean;
  subject: string | null;
  subjectSource: "file" | "address" | null;
  subjectProblem: "invalid" | "needs_https" | null;
  createdAt: string | null;
  canRegenerate: boolean;
}

const PUSH_QUERY_KEY = ["admin", "push"] as const;

const ERROR_KEYS: ErrorKeys = {
  file_keys: "push.errors.fileKeys",
  storage: "push.errors.storage",
};

async function readPush(response: Response): Promise<WebPushView> {
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { code?: string; error?: string } | null;
    throw new SaveError(data?.code ?? null, data?.error ?? `HTTP ${response.status}`);
  }
  return (await response.json()) as WebPushView;
}

/** Why browsers get nothing, in words an administrator can act on. */
function offReason(push: WebPushView): AdminKey {
  if (push.source === "partial") return "push.offPartial";
  if (push.subjectProblem === "invalid") return "push.offInvalidSubject";
  if (push.subjectProblem === "needs_https") return "push.offNeedsHttps";
  return "push.offUnreadable";
}

export function AdminPushSection() {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const { run, reauth, closeReauth } = useGuardedWrite(ERROR_KEYS);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: PUSH_QUERY_KEY,
    queryFn: async () => readPush(await fetch("/api/admin/push", { cache: "no-store" })),
    staleTime: 30_000,
  });
  const push = query.data;

  const anchor = adminSectionAnchor(ADMIN_SECTIONS.instancePush);
  if (query.isError) {
    return (
      <SettingsGroup id={anchor} title={t("push.title")}>
        <SettingsRow label={t("push.loadError")} orientation="vertical" />
      </SettingsGroup>
    );
  }
  if (!push) return <Skeleton className="h-40 rounded-xl" />;

  const regenerate = async () => {
    setBusy(true);
    await run(async () => {
      const next = await readPush(await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerate" }),
      }));
      queryClient.setQueryData(PUSH_QUERY_KEY, next);
      await queryClient.invalidateQueries({ queryKey: ["admin-capabilities"] });
    }, t("push.regenerated"));
    setBusy(false);
  };

  const browsersHint = !push.ready
    ? t(offReason(push))
    : push.source === "file"
      ? t("push.signedFile")
      : push.createdAt
        ? t("push.signedInstance", { date: format.dateTime(new Date(push.createdAt), { dateStyle: "medium" }) })
        : t("push.signedInstanceUndated");

  return (
    <>
      <SettingsGroup id={anchor} title={t("push.title")} help={t("push.help")}>
        <SettingsRow
          label={t("push.browsers")}
          hint={browsersHint}
          control={push.ready
            ? <StateMark tone="ok" label={t("push.on")} />
            : <StateMark tone="warn" label={t("push.off")} />}
        />
        {push.subject ? (
          <SettingsRow
            label={t("push.contact")}
            hint={push.subjectSource === "address" ? t("push.contactAddress") : t("push.contactFile")}
            orientation="vertical"
          >
            <code className="self-start font-mono text-xs text-foreground/80 select-text">{push.subject}</code>
          </SettingsRow>
        ) : null}
        {/* `none` with `canRegenerate`: the stored pair can't be read, and
            replacing it is the only way back (MIN-1151). */}
        {push.canRegenerate && (push.source === "instance" || push.source === "none") ? (
          <SettingsRow
            label={t("push.regenerateLabel")}
            hint={t(push.source === "none" ? "push.replaceUnreadableHint" : "push.regenerateHint")}
            control={
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setConfirming(true)}>
                {busy ? <Spinner className="size-3.5" /> : null}
                {t("push.regenerate")}
              </Button>
            }
          />
        ) : null}
        <SettingsRow label={t("push.apps")} hint={t("push.appsHint")} orientation="vertical" />
      </SettingsGroup>
      <ConfirmDeleteDialog icon={RefreshIcon}
        open={confirming}
        onOpenChange={setConfirming}
        title={t("push.regenerateTitle")}
        description={t("push.regenerateDescription")}
        confirmLabel={t("push.regenerate")}
        cancelLabel={tCommon("cancel")}
        onConfirm={regenerate}
      />
      <ReauthDialog request={reauth} onClose={closeReauth} errorKeys={ERROR_KEYS} />
    </>
  );
}
