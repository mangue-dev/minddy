"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon, MoreHorizontalIcon, Refresh01Icon, ViewIcon, ViewOffIcon, RefreshIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { CopyStateIcon, CopyStatus } from "@/components/ui/copy-state-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { BoardSettings } from "@/components/feedback/feedback-settings-shared";
import { SettingsRow } from "@/components/settings/settings-ui";
import { ssoEnvLine } from "@/lib/feedback/env-lines";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { useCapability } from "@/lib/use-capability";

/** Visitor identity (MIN-37). The hint says which mode is in force; the
 * owner enables SSO from the row, and once it is on manages it from a menu
 * (regenerate, disable) while the signing secret sits under the row.
 *
 * The secret is displayed and copied as an ENVIRONMENT LINE
 * (`MINDDY_SSO_SECRET=…`), no bare key: that's the only thing we do with it,
 * and the integration prompt no longer carries the secret — it names this
 * variable and relies on it. Pasting the key alone in a `.env` would not
 * work, so what is shown is exactly what is expected there. */
export function FeedbackSsoRow({
  board,
  isOwner,
  busy,
  onPost,
}: {
  board: BoardSettings;
  isOwner: boolean;
  busy: boolean;
  onPost: (action: string) => Promise<boolean>;
}) {
  const t = useTranslations("Settings");
  const tc = useTranslations("Common");
  const [reveal, setReveal] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const emailAvailable = useCapability("transactionalEmail") === "available";

  // Read on the client only: the row sits behind a loaded query.
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const envLine = isOwner && board.sso_secret ? ssoEnvLine(board.sso_secret) : null;

  let control: React.ReactNode = null;
  if (isOwner && !envLine) {
    control = (
      <>
        {/* A plain label, not a pill: next to the button a pill read as a
            second button. */}
        <span className="text-xs font-medium text-primary">{t("feedbackSsoRecommended")}</span>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => void onPost("rotate_sso")}
        >
          {busy && <Spinner />}
          {t("feedbackSsoGenerate")}
        </Button>
      </>
    );
  } else if (envLine) {
    control = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={busy}
            aria-label={t("feedbackSsoActions")}
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setConfirmRotate(true)}>
            <HugeiconsIcon icon={Refresh01Icon} />
            {t("feedbackSsoRotate")}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmClear(true)}
          >
            <HugeiconsIcon icon={Cancel01Icon} />
            {t("feedbackSsoClear")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <SettingsRow
      label={t("feedbackIdentityTitle")}
      // Without application email, visitors get no code (MIN-863): without SSO
      // the board is read only.
      help={emailAvailable ? t("feedbackIdentityHelp") : t("feedbackNoEmailNote")}
      hint={board.sso_configured
        ? t("feedbackIdentitySso")
        : emailAvailable ? t("feedbackIdentityEmail") : t("feedbackIdentityReadOnly")}
      control={control}
    >
      {envLine && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">{t("feedbackSsoSecretLabel")}</p>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              aria-label={t("feedbackSsoSecretLabel")}
              type={reveal ? "text" : "password"}
              value={envLine}
              className="font-mono text-xs"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={reveal ? t("feedbackSsoHide") : t("feedbackSsoReveal")}
              onClick={() => setReveal((r) => !r)}
            >
              <HugeiconsIcon icon={reveal ? ViewOffIcon : ViewIcon} className="size-4" />
            </Button>
            <CopyButton value={envLine} />
          </div>

          <Collapsible>
            <CollapsibleTrigger className="group flex items-center gap-1 text-xs text-muted-foreground outline-hidden transition-colors hover:text-foreground focus-visible:text-foreground">
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
              {t("feedbackSsoDetails")}
            </CollapsibleTrigger>
            <CollapsibleContent className="flex flex-col gap-2 pt-2">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("feedbackSsoSnippetHint")}
              </p>
              <code className="block overflow-x-auto rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs">
                {`${origin}/f/${board.token}`}?sso=&lt;jwt&gt;
              </code>
            </CollapsibleContent>
          </Collapsible>

          <ConfirmDeleteDialog icon={RefreshIcon}
            open={confirmRotate}
            onOpenChange={setConfirmRotate}
            title={t("feedbackSsoRotateConfirmTitle")}
            description={t("feedbackSsoRotateConfirmDesc")}
            confirmLabel={t("feedbackSsoRotate")}
            cancelLabel={tc("cancel")}
            onConfirm={async () => {
              await onPost("rotate_sso");
            }}
          />
          <ConfirmDeleteDialog
            open={confirmClear}
            onOpenChange={setConfirmClear}
            title={t("feedbackSsoClearConfirmTitle")}
            description={t("feedbackSsoClearConfirmDesc")}
            confirmLabel={t("feedbackSsoClear")}
            cancelLabel={tc("cancel")}
            onConfirm={async () => {
              await onPost("clear_sso");
            }}
          />
        </div>
      )}
    </SettingsRow>
  );
}

function CopyButton({ value }: { value: string }) {
  const tc = useTranslations("Common");
  const { state, copied, copy } = useCopyFeedback(1500);
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={tc("copy")}
        onClick={async () => {
          if (!(await copy(value))) toast.error(tc("copyFailed"));
        }}
      >
        <CopyStateIcon copied={copied} checkClassName="text-success" />
      </Button>
      <CopyStatus state={state} copiedLabel={tc("copied")} />
    </>
  );
}
