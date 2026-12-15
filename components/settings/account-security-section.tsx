"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ComputerIcon, Download01Icon, Key01Icon, SmartPhone01Icon, Logout03Icon, SecurityLockIcon, RefreshIcon } from "@hugeicons/core-free-icons";
import {useState} from "react";
import {useFormatter, useTranslations} from "next-intl";
import {useQueryClient} from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import {useAuth} from "@/lib/auth-context";
import {SettingsGroup, SettingsEmpty, SettingsListRow, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {mfaStatusQueryKey, useMfaStatusQuery, useSecondFactorWaived} from "@/lib/use-mfa-status";
import {canAddOtpauthCode, mfaVerifyErrorKey} from "@/lib/mfa";
import {OtpInput} from "@/components/otp-input";
import {isMobileDeviceLabel} from "@/lib/device-label";
import {authSessionsQueryKey, revokeAuthSessionApi, useAuthSessionsQuery} from "@/lib/use-auth-sessions-query";
import type {AuthSessionSummary} from "@/lib/types";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { TextLinesSkeleton, RowsSkeleton } from "@/components/loading-skeletons";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { MetaList } from "@/components/ui/meta-list";
import { LocalAccountPasswordGroup } from "@/components/settings/local-account-password";
import { replayLocalSignIn } from "@/lib/desktop/local-reauth";

/**
 * Account settings → “Second factor” (MIN-132).
 *
 * Optional, and available to everyone — including Google and GitHub accounts:
 * “signed in with Google” is only a second factor if the person has enabled it
 * at Google, which we cannot know from here. A note says it, the choice remains
 * to her.
 *
 * Enrollment is played against GoTrue from the browser (it is the verification
 * of the first code which mounts the session in `aal2`, and only the SDK knows how to do it);
 * `/api/account/mfa` then only does what the client cannot do:
 * place the flag that the JWT carries, and enter the recovery codes.
 *
 * The codes are only shown once, and the screen does not close by itself:
 * you must check “I wrote them down.” This is the only way back if the
 * phone disappears — there is no human support behind it.
 *
 * ## Why an insert and not one more setting
 *
 * Rendered like the other settings lines, this choice also read anodine
 * than a time zone. It is not: this account opens the related Git repositories
 * WRITING, via the code agent. As long as 2FA is inactive, the
 * section therefore carries an insert which says what is really at stake — and the
 * settings page places a sticker on the tab, so that the recommendation exists
 * also when you have not come to get it. Once activated, the insert is silent:
 * it notes, it does not congratulate.
 *
 * ## Sessions
 *
 * A session lasts up to a year while it is used, and signing out only ends the
 * session of this device (`scope: "local"`). The “Sessions” group lists the
 * account's live sessions (`/api/account/sessions`). Each other session can be
 * ended on its own, and one explicit gesture ends every other one at once,
 * apart from the automatic cut when two-factor authentication is turned on. This device stays signed in:
 * `scope: "others"` keeps the current refresh token.
 */

type Stage = "idle" | "enrolling" | "codes";

export function AccountSecuritySection() {
  const t = useTranslations("AccountSecurity");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const { user, enrollTotp, verifyTotp, unenrollTotp, refreshUser, signOutOtherSessions } =
    useAuth();
  const queryClient = useQueryClient();

  const { status } = useMfaStatusQuery();
  // The desktop app's local instance offers no second factor (MIN-1164); an
  // account that turned one on before keeps the card, to turn it off.
  const offersTwoFactor = !useSecondFactorWaived() || status?.enabled === true;
  const [stage, setStage] = useState<Stage>("idle");
  const [busy, setBusy] = useState(false);

  // Enrollment in progress
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  // Freshly issued recovery codes (clear, only once)
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  const [disableOpen, setDisableOpen] = useState(false);
  const [regenerateOpen, setRegenerateOpen] = useState(false);

  const [signOutOthersOpen, setSignOutOthersOpen] = useState(false);
  const [toRevoke, setToRevoke] = useState<AuthSessionSummary | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [signOutOthersError, setSignOutOthersError] = useState<string | null>(null);
  const {
    sessions,
    loading: sessionsLoading,
    failed: sessionsFailed,
  } = useAuthSessionsQuery();

  const provider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const providerLabel =
    provider === "google" ? "Google" : provider === "github" ? "GitHub" : provider === "apple" ? "Apple" : null;

  // The tab's pad reads the same cache: invalidating it updates both.
  const reloadStatus = () =>
    void queryClient.invalidateQueries({ queryKey: mfaStatusQueryKey });

  const startEnrollment = async () => {
    setBusy(true);
    setCodeError(null);
    try {
      // Turning it on asks for a recent sign-in. The desktop app's managed
      // local account has no password its owner typed: the app signs it in
      // again now, so the activation below is not refused (MIN-857).
      await replayLocalSignIn(user?.email);
      // A dated name distinguishes the factors if one day several are authorized,
      // and makes the GoTrue screen readable in case of support.
      const enrolled = await enrollTotp(`minddy ${new Date().toISOString().slice(0, 10)}`);
      setFactorId(enrolled.factorId);
      setQrCode(enrolled.qrCode);
      setSecret(enrolled.secret);
      setOtpauthUri(enrolled.uri);
      setCode("");
      setStage("enrolling");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancelEnrollment = async () => {
    const pending = factorId;
    setStage("idle");
    setFactorId(null);
    setQrCode("");
    setSecret("");
    setOtpauthUri("");
    setCode("");
    setCodeError(null);
    // An unverified factor counts for nothing, but leaving it lying around
    // would clutter the list on the next try.
    if (pending) await unenrollTotp(pending).catch(() => {});
  };

  const confirmEnrollment = async (submitted: string) => {
    if (!factorId || busy) return;
    setBusy(true);
    setCodeError(null);
    try {
      // Check the factor AND mount the session in aal2 — otherwise the call
      // following would be refused by the guardrail that we have just activated.
      await verifyTotp(factorId, submitted.trim());

      const response = await fetch("/api/account/mfa", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        // Activation can fail after a valid TOTP, for example when the primary
        // sign-in is too old. Preserve the server's localized recovery advice
        // instead of treating that refusal as a code-verification failure.
        setCodeError(body.error ?? t("genericError"));
        return;
      }
      const { recoveryCodes: codes } = (await response.json()) as { recoveryCodes: string[] };

      setRecoveryCodes(codes);
      setAcknowledged(false);
      setCopied(false);
      setStage("codes");
      setFactorId(null);
      setQrCode("");
      setSecret("");
      setOtpauthUri("");
      setCode("");

      // The current JWT does not yet carry the flag: refresh it now
      // prevents interspersed navigation from going back to the challenge screen.
      await refreshUser();
      // And cut off the other sessions, otherwise an already stolen token would remain good
      // until its own refreshment — which is exactly what we close.
      await signOutOtherSessions().catch(() => {});
      reloadStatus();
    } catch (e) {
      // GoTrue's raw message is English and technical — we only keep the
      // useful distinction (code refused / too many tries / the rest).
      setCodeError(t(mfaVerifyErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/mfa/recovery-codes", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
      const { recoveryCodes: codes } = (await response.json()) as { recoveryCodes: string[] };
      setRecoveryCodes(codes);
      setAcknowledged(false);
      setCopied(false);
      setStage("codes");
      reloadStatus();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/mfa", { method: "DELETE" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
      await refreshUser();
      setStage("idle");
      toast.success(t("disabledToast"));
      reloadStatus();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Only the list proves there is nothing to end; while it loads or fails,
  // the gesture stays available.
  const noOtherSession =
    !sessionsLoading && !sessionsFailed && sessions.every((session) => session.current);

  const sessionName = (session: AuthSessionSummary) =>
    session.browser && session.platform
      ? t("sessionDevice", { browser: session.browser, platform: session.platform })
      : (session.browser ?? session.platform ?? t("sessionUnknownDevice"));

  const sessionSubtitle = (session: AuthSessionSummary) => {
    const signedIn = t("sessionSignedIn", {
      date: format.dateTime(new Date(session.created_at), { dateStyle: "medium" }),
    });
    const activity = session.current
      ? t("sessionCurrent")
      : t("sessionLastActive", {
          date: format.dateTime(new Date(session.last_active_at), {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        });
    return <MetaList items={[activity, signedIn]} />;
  };

  const revokeSession = async (session: AuthSessionSummary) => {
    setRevokingId(session.id);
    try {
      await revokeAuthSessionApi(session.id);
      toast.success(t("signOutSessionToast", { device: sessionName(session) }));
    } catch (e) {
      // 404: the session ended in the meantime, which is the outcome asked for.
      if ((e as Error).message === "revoke_404") {
        toast.success(t("signOutSessionToast", { device: sessionName(session) }));
      } else {
        toast.error(t("signOutSessionError"));
      }
    } finally {
      setRevokingId(null);
      void queryClient.invalidateQueries({ queryKey: authSessionsQueryKey });
    }
  };

  const signOutOthers = async () => {
    setSigningOutOthers(true);
    setSignOutOthersError(null);
    try {
      await signOutOtherSessions();
      toast.success(t("signOutOthersToast"));
      void queryClient.invalidateQueries({ queryKey: authSessionsQueryKey });
    } catch {
      // GoTrue's message is English and technical; the row keeps a localized
      // failure in place so the person knows the other devices are still open.
      setSignOutOthersError(t("signOutOthersError"));
    } finally {
      setSigningOutOthers(false);
    }
  };

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      setCopied(true);
      toast.success(t("codesCopiedToast"));
    } catch {
      toast.error(t("codesCopyFailed"));
    }
  };

  const downloadCodes = () => {
    const blob = new Blob([`${t("codesFileHeader")}\n\n${recoveryCodes.join("\n")}\n`], {
      type: "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "minddy-recovery-codes.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setCopied(true);
  };

  return (
    <>
      {/* `variant="block"`: The three states (recommendation, enrollment, codes)
 are a stack WIZARD, not key/value rows. The front-bordered
 inserts have lost their frame — they are IN the card, and the double-bordered
 was part of the noise. */}
      {offersTwoFactor && (
        <SettingsGroup
          anchor={SETTINGS_SECTIONS.accountSecurity}
          title={t("title")}
          variant="block"
        >
          {status === null ? (
            <TextLinesSkeleton lines={2} />
          ) : stage === "codes" ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">{t("codesTitle")}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("codesDescription")}
                </p>
              </div>

              <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-sm sm:grid-cols-2">
                {recoveryCodes.map((c) => (
                  <li key={c} className="tabular-nums">
                    {c}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void copyCodes()}>
                  <CopyStateIcon copied={copied} />
                  {tc("copy")}
                </Button>
                <Button variant="outline" size="sm" onClick={downloadCodes}>
                  <HugeiconsIcon icon={Download01Icon} className="size-4" />
                  {t("downloadCodes")}
                </Button>
              </div>

              <label className="flex items-start gap-2.5 text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={acknowledged}
                  onCheckedChange={(next) => setAcknowledged(next === true)}
                />
                <span>{t("codesAcknowledge")}</span>
              </label>

              <Button
                size="sm"
                disabled={!acknowledged}
                onClick={() => {
                  setRecoveryCodes([]);
                  setStage("idle");
                }}
              >
                {t("codesDone")}
              </Button>
            </div>
          ) : stage === "enrolling" ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("enrollScanTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("enrollScanHint")}</p>
                {qrCode && (
                  // The QR is an inline SVG returned by GoTrue (data-uri): nothing to
                  // load, and the white background is necessary in dark theme.
                  <img
                    src={qrCode}
                    alt={t("enrollQrAlt")}
                    className="size-44 rounded-md bg-white p-2"
                  />
                )}
                {otpauthUri && canAddOtpauthCode(navigator.userAgent) && (
                  // The phone cannot scan the QR code it is showing: the
                  // `otpauth:` link hands the secret to the system, which offers
                  // to add the code to Passwords or to an authenticator app.
                  // The iOS shell opens it outside the WebView.
                  <Button asChild variant="outline" size="sm">
                    <a href={otpauthUri}>
                      <HugeiconsIcon icon={Key01Icon} className="size-4" />
                      {t("enrollAddToPasswordManager")}
                    </a>
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("enrollManualKey")}{" "}
                  <code className="select-all font-mono text-foreground">{secret}</code>
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="mfa-enroll-code" className="block text-sm font-medium">
                  {t("enrollCodeLabel")}
                </label>
                <OtpInput
                  id="mfa-enroll-code"
                  value={code}
                  onChange={setCode}
                  disabled={busy}
                  aria-label={t("enrollCodeLabel")}
                  errorId={codeError ? "mfa-enroll-code-error" : undefined}
                  onComplete={(value) => void confirmEnrollment(value)}
                />
                {codeError && <p id="mfa-enroll-code-error" role="alert" className="text-sm text-destructive">{codeError}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    disabled={busy || code.length !== 6}
                    onClick={() => void confirmEnrollment(code)}
                  >
                    {busy && <Spinner />}
                    {t("enrollConfirm")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void cancelEnrollment()}
                  >
                    {tc("cancel")}
                  </Button>
                </div>
              </div>
            </div>
          ) : status.enabled ? (
            /* Enabled: the same block, but silent. He notes the state and
   gives the two maintenance gestures — he does not congratulate anyone. */
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">{t("enabledCardTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("recoveryCodesLeft", { count: status.unusedRecoveryCodes })}
                </p>
                {status.unusedRecoveryCodes === 0 && (
                  <p role="status" className="text-xs text-destructive">{t("noRecoveryCodesLeft")}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setRegenerateOpen(true)}
                >
                  {t("regenerateCodes")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setDisableOpen(true)}
                >
                  {t("disableButton")}
                </Button>
              </div>
            </div>
          ) : (
            /* Inactive: the recommendation. The title names what is at stake —
   not the functionality, which is already written just above. */
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{t("recommendTitle")}</p>
                  <Badge variant="secondary" className="border-primary/30 text-primary">
                    {t("recommendedBadge")}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("recommendBody")}
                </p>
                {providerLabel && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("oauthNote", { provider: providerLabel })}
                  </p>
                )}
              </div>
              <Button size="sm" disabled={busy} onClick={() => void startEnrollment()}>
                {busy && <Spinner />}
                {t("enableButton")}
              </Button>
            </div>
          )}
        </SettingsGroup>
      )}

      <LocalAccountPasswordGroup />

      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountSessions}
        title={t("sessionsTitle")}
      >
        <SettingsRow
          label={t("signOutOthersLabel")}
          hint={t("signOutOthersHint")}
          control={
            <Button
              variant="destructive"
              size="sm"
              disabled={signingOutOthers || noOtherSession}
              onClick={() => setSignOutOthersOpen(true)}
            >
              {signingOutOthers && <Spinner />}
              {t("signOutOthersButton")}
            </Button>
          }
        >
          {signOutOthersError && (
            <p role="alert" className="text-sm text-destructive">
              {signOutOthersError}
            </p>
          )}
        </SettingsRow>
        {sessionsLoading ? (
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : sessionsFailed ? (
          <SettingsEmpty>{t("sessionsLoadError")}</SettingsEmpty>
        ) : (
          sessions.map((session) => (
            <SettingsListRow
              key={session.id}
              icon={isMobileDeviceLabel(session.platform) ? SmartPhone01Icon : ComputerIcon}
              title={sessionName(session)}
              subtitle={sessionSubtitle(session)}
              action={
                !session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revokingId === session.id}
                    onClick={() => setToRevoke(session)}
                  >
                    {revokingId === session.id && <Spinner />}
                    {t("signOutSessionButton")}
                  </Button>
                )
              }
            />
          ))
        )}
      </SettingsGroup>

      <ConfirmDeleteDialog icon={Logout03Icon}
        open={toRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setToRevoke(null);
        }}
        title={t("signOutSessionConfirmTitle", {
          device: toRevoke ? sessionName(toRevoke) : "",
        })}
        description={t("signOutSessionConfirmDescription")}
        confirmLabel={t("signOutSessionButton")}
        cancelLabel={tc("cancel")}
        onConfirm={() => {
          const session = toRevoke;
          setToRevoke(null);
          if (session) void revokeSession(session);
        }}
      />

      <ConfirmDeleteDialog icon={Logout03Icon}
        open={signOutOthersOpen}
        onOpenChange={setSignOutOthersOpen}
        title={t("signOutOthersConfirmTitle")}
        description={t("signOutOthersConfirmDescription")}
        confirmLabel={t("signOutOthersButton")}
        cancelLabel={tc("cancel")}
        isLoading={signingOutOthers}
        onConfirm={() => {
          setSignOutOthersOpen(false);
          void signOutOthers();
        }}
      />

      <ConfirmDeleteDialog icon={SecurityLockIcon}
        open={disableOpen}
        onOpenChange={setDisableOpen}
        title={t("disableConfirmTitle")}
        description={t("disableConfirmDescription")}
        confirmLabel={t("disableButton")}
        cancelLabel={tc("cancel")}
        isLoading={busy}
        onConfirm={() => {
          setDisableOpen(false);
          void disable();
        }}
      />

      <AlertDialog open={regenerateOpen} onOpenChange={setRegenerateOpen}>
        <AlertDialogContent>
          <AlertDialogHeader icon={RefreshIcon}>
            <AlertDialogTitle>{t("regenerateConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("regenerateConfirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                setRegenerateOpen(false);
                void regenerate();
              }}
            >
              {t("regenerateCodes")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
