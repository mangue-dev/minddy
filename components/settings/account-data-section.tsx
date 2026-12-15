"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon, Upload01Icon, FileImportIcon, Delete02Icon } from "@hugeicons/core-free-icons";
import {useEffect, useRef, useState} from "react";
import {useTranslations} from "next-intl";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import {useAuth} from "@/lib/auth-context";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import { TextLinesSkeleton } from "@/components/loading-skeletons";
import { needsStagedUpload, stageUpload } from "@/lib/staged-upload-client";

/**
 * Account settings → “Personal data” (MIN-119).
 *
 * The two rights that the GDPR wants to be exercised without writing to anyone: take away
 * your data (art. 15 and 20) and delete your account (art. 17) the blind man. Entering the address is
 * the last detent.
 */

interface DeletionPreview {
  ownedProjects: Array<{ id: string; name: string; memberCount: number }>;
  issueCount: number;
  affectedMemberCount: number;
  commentCount: number;
  hasActiveSubscription: boolean;
}

interface ImportSummary {
  remappedIds: number;
  skippedMemberships: number;
}

export function AccountDataSection() {
  const t = useTranslations("AccountData");
  const tc = useTranslations("Common");
  const { user, signOut } = useAuth();

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);
  const [importResultOpen, setImportResultOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<DeletionPreview | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const email = user?.email ?? "";
  /**
 * Can the account produce a password? (MIN-345) The server asks again for
 * proof before deleting: the password when there is one, a
 * recent connection otherwise. The screen should ask the same thing, otherwise it
 * sends an incomplete body and gets a 403 that no one understands.
 */
  const providers = user?.app_metadata?.providers;
  const hasPassword = Array.isArray(providers)
    ? providers.includes("email")
    : user?.app_metadata?.provider === "email";

  // The preview is loaded during editing, not when opening the dialog: that's what
  // that we want to read BEFORE clicking, not after.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/account/deletion-preview");
        if (!response.ok) return;
        const data = (await response.json()) as DeletionPreview;
        if (!cancelled) setPreview(data);
      } catch {
        // Silent: the preview enriches the screen, its absence does not break it.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch("/api/account/export");
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `minddy-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(t("exportDoneToast"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    try {
      const form = new FormData();
      // Past the hosting platform's request limit, the file goes in parts.
      if (needsStagedUpload(file.size)) {
        form.set("staged", JSON.stringify(await stageUpload(file, file.name)));
      } else {
        form.set("file", file);
      }
      const response = await fetch("/api/account/import", {
        method: "POST",
        body: form,
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        result?: ImportSummary;
      };
      if (!response.ok) throw new Error(body.error ?? t("genericError"));
      setImportResult(body.result ?? null);
      setImportResultOpen(true);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setImporting(false);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const finishImport = () => {
    setImportResultOpen(false);
    window.location.reload();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // The API still checks the account email; the phrase only gates the dialog.
          confirm: email,
          ...(hasPassword ? { password: confirmPassword } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
    } catch (e) {
      toast.error((e as Error).message);
      setDeleting(false);
      return;
    }
    // The account no longer exists: the pending session must leave with it,
    // otherwise the next page turns to a token which does not designate anyone.
    // A failed sign-out does not undo the deletion, so the dialog stays
    // disabled and the page leaves either way.
    try {
      await signOut();
    } catch (e) {
      console.error("[account] sign-out after deletion failed:", e);
    }
    window.location.href = "/";
  };

  const ownedCount = preview?.ownedProjects.length ?? 0;
  const confirmPhrase = t("confirmPhrase");
  const canDelete =
    confirmText.trim().toLocaleLowerCase() === confirmPhrase.toLocaleLowerCase() &&
    !!email &&
    (!hasPassword || confirmPassword.length > 0);

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDataImport}
        title={t("importTitle")}
      >
        <SettingsRow
          label={t("importButton")}
          hint={t("importHint")}
          control={
            <>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleImport(file);
                }}
              />
              <Button
                variant="outline"
                onClick={() => importInputRef.current?.click()}
                disabled={importing}
              >
                {importing ? <Spinner /> : <HugeiconsIcon icon={Upload01Icon} className="size-4" />}
                {t("importButton")}
              </Button>
            </>
          }
        />
      </SettingsGroup>

      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDataExport}
        title={t("exportTitle")}
      >
        <SettingsRow
          label={t("exportButton")}
          hint={t("exportHint")}
          control={
            <Button variant="outline" onClick={() => void handleExport()} disabled={exporting}>
              {exporting ? <Spinner /> : <HugeiconsIcon icon={Download01Icon} className="size-4" />}
              {t("exportButton")}
            </Button>
          }
        />
      </SettingsGroup>

      {/* The card bears the tone: the destructive insert it contained drew
 a second red border inside the first. */}
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDataDelete}
        tone="destructive"
        title={t("deleteTitle")}
      >
        <SettingsRow
          label={t("deleteWhatTitle")}
          control={
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setConfirmText("");
                setConfirmPassword("");
                setConfirmOpen(true);
              }}
            >
              {t("deleteButton")}
            </Button>
          }
        >
          {preview ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              <li>{t("deleteWhatAccount")}</li>
              {ownedCount > 0 && (
                <li>
                  {t("deleteWhatProjects", {
                    count: ownedCount,
                    issues: preview.issueCount,
                  })}
                </li>
              )}
              {preview.affectedMemberCount > 0 && (
                <li>{t("deleteWhatMembers", { count: preview.affectedMemberCount })}</li>
              )}
              {preview.commentCount > 0 && (
                <li>{t("deleteWhatComments", { count: preview.commentCount })}</li>
              )}
              {preview.hasActiveSubscription && <li>{t("deleteWhatSubscription")}</li>}
            </ul>
          ) : (
            <TextLinesSkeleton lines={3} />
          )}
          <p className="text-xs text-muted-foreground">{t("deleteExportFirst")}</p>
        </SettingsRow>
      </SettingsGroup>

      <Dialog
        open={importResultOpen}
        onOpenChange={(open) => {
          if (!open) finishImport();
        }}
      >
        <DialogContent>
          <DialogHeader icon={FileImportIcon}>
            <DialogTitle>{t("importResultTitle")}</DialogTitle>
            <DialogDescription>{t("importResultDescription")}</DialogDescription>
          </DialogHeader>
          {importResult ? (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt>{t("importResultRemapped")}</dt>
                <dd className="font-medium tabular-nums">{importResult.remappedIds}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>{t("importResultSkipped")}</dt>
                <dd className="font-medium tabular-nums">{importResult.skippedMemberships}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">{t("importResultUnavailable")}</p>
          )}
          <DialogFooter>
            <Button onClick={finishImport}>{t("importResultContinue")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader icon={Delete02Icon} tone="destructive">
            <AlertDialogTitle>{t("confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {ownedCount > 0
                ? t("confirmDescriptionWithProjects", { count: ownedCount })
                : t("confirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-1.5">
            <label htmlFor="delete-confirm-phrase" className="text-sm font-medium">
              {t("confirmLabel", { phrase: confirmPhrase })}
            </label>
            <Input
              id="delete-confirm-phrase"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={confirmPhrase}
            />
          </div>

          {hasPassword ? (
            <div className="space-y-1.5">
              <label htmlFor="delete-confirm-password" className="text-sm font-medium">
                {t("confirmPasswordLabel")}
              </label>
              <PasswordInput
                id="delete-confirm-password"
                autoComplete="current-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t("confirmPasswordPlaceholder")}
              />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t("confirmRecentSignInHint")}</p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={!canDelete || deleting}
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
            >
              {deleting && <Spinner />}
              {t("confirmButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
