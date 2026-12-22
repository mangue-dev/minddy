"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon, Key01Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { AUTH_SUBMIT_CLASS } from "@/components/auth/auth-chrome";
import { OtpInput } from "@/components/otp-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/lib/auth-context";
import { replayLocalSignIn } from "@/lib/desktop/local-reauth";
import { canAddOtpauthCode, mfaVerifyErrorKey } from "@/lib/mfa";
import { markTwoFactorEnabled } from "@/lib/use-instance-setup";
import { mfaStatusQueryKey } from "@/lib/use-mfa-status";

/**
 * Turning on two-factor authentication (MIN-132), shared by Security in the
 * account settings and by an administrator's onboarding (MIN-1223): the QR
 * code and its first code, then the recovery codes.
 *
 * Enrollment runs against GoTrue from the browser: verifying the first code
 * is what raises the session to `aal2`, and only the SDK can do it.
 * `/api/account/mfa` then does what the client cannot: set the flag the JWT
 * carries and issue the recovery codes.
 *
 * The codes show once, and the screen does not close by itself: the person
 * confirms they saved them. They are the only way back in without the phone.
 */

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
  uri: string;
}

/** Re-reads what depends on the account's second factor, administration included. */
export function reloadTwoFactorStatus(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: mfaStatusQueryKey });
  void queryClient.invalidateQueries({ queryKey: ["is-admin"] });
}

export function useTwoFactorSetup({ onEnabled }: {
  /** Two-factor authentication is on and the recovery codes are on screen. */
  onEnabled?: () => void;
} = {}) {
  const t = useTranslations("AccountSecurity");
  const { user, enrollTotp, verifyTotp, unenrollTotp, refreshUser, signOutOtherSessions } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  /** The server's reason when the sign-in is too old to turn it on. */
  const [signInAgain, setSignInAgain] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setCodeError(null);
    setSignInAgain(null);
    try {
      // Turning it on asks for a recent sign-in. The desktop app's managed
      // local account has no password its owner typed: the app signs it in
      // again now, so the activation below is not refused (MIN-857).
      await replayLocalSignIn(user?.email);
      // A dated name tells factors apart should several be allowed one day,
      // and keeps GoTrue's own list readable.
      setEnrollment(await enrollTotp(`minddy ${new Date().toISOString().slice(0, 10)}`));
      setCode("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    const pending = enrollment?.factorId;
    setEnrollment(null);
    setCode("");
    setCodeError(null);
    // An unverified factor counts for nothing, but would clutter the list.
    if (pending) await unenrollTotp(pending).catch(() => {});
  };

  const confirm = async (submitted: string) => {
    if (!enrollment || busy) return;
    setBusy(true);
    setCodeError(null);
    try {
      // Verifies the factor AND raises the session to aal2: the calls below
      // would otherwise be refused by the guard this turns on.
      await verifyTotp(enrollment.factorId, submitted.trim());

      const response = await fetch("/api/account/mfa", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
        // Activation can fail after a valid code. Keep the server's localized
        // advice rather than report a wrong code.
        const reason = body.error ?? t("genericError");
        if (body.code !== "reauth_required") {
          setCodeError(reason);
          return;
        }
        // Only a new sign-in unblocks it, and that session could not enroll
        // next to a factor already verified: drop this one.
        await unenrollTotp(enrollment.factorId).catch(() => {});
        setEnrollment(null);
        setCode("");
        setSignInAgain(reason);
        return;
      }
      const { recoveryCodes: codes } = (await response.json()) as { recoveryCodes: string[] };
      setRecoveryCodes(codes);
      setEnrollment(null);
      setCode("");
      // The onboarding reads this when it moves on, so it changes first.
      markTwoFactorEnabled(queryClient);
      onEnabled?.();

      // The current JWT does not carry the flag yet: refreshing it now keeps
      // a navigation in between from landing on the challenge screen.
      await refreshUser();
      // And end the other sessions, or a token already stolen would stay good
      // until its own refresh, which is exactly what this closes.
      await signOutOtherSessions().catch(() => {});
      reloadTwoFactorStatus(queryClient);
    } catch (e) {
      // GoTrue's message is English and technical: keep only the useful
      // distinction (code refused, too many tries, the rest).
      setCodeError(t(mfaVerifyErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return {
    stage: recoveryCodes.length > 0 ? "codes" as const : enrollment ? "enrolling" as const : "idle" as const,
    busy, enrollment, recoveryCodes, code, setCode, codeError, signInAgain, start, cancel, confirm,
    /** Shows a new series of recovery codes; an empty one closes them. */
    showCodes: setRecoveryCodes,
  };
}

export type TwoFactorSetup = ReturnType<typeof useTwoFactorSetup>;

/** Why it cannot be turned on from this session, and the way out. */
export function TwoFactorSignInAgain({ setup }: { setup: TwoFactorSetup }) {
  const tNav = useTranslations("Nav");
  const { signOut } = useAuth();
  if (!setup.signInAgain) return null;
  return (
    <div className="space-y-2">
      <p role="alert" className="text-sm text-destructive">{setup.signInAgain}</p>
      <Button variant="outline" size="sm" onClick={() => void signOut()}>{tNav("signOut")}</Button>
    </div>
  );
}

/** The QR code and its first code, then the recovery codes; nothing while idle. */
export function TwoFactorSetupStages({ setup, tour = false, onDone }: {
  setup: TwoFactorSetup;
  /** In the onboarding: full-width actions, and the tour's own buttons to leave. */
  tour?: boolean;
  /** The recovery codes are saved. */
  onDone?: () => void;
}) {
  if (setup.stage === "codes") {
    return (
      <RecoveryCodes
        codes={setup.recoveryCodes}
        tour={tour}
        onDone={() => {
          setup.showCodes([]);
          onDone?.();
        }}
      />
    );
  }
  return setup.enrollment ? <EnrollmentForm setup={setup} enrollment={setup.enrollment} tour={tour} /> : null;
}

const actionProps = (tour: boolean) => (tour ? { className: AUTH_SUBMIT_CLASS } : { size: "sm" as const });

function EnrollmentForm({ setup, enrollment, tour }: { setup: TwoFactorSetup; enrollment: Enrollment; tour: boolean }) {
  const t = useTranslations("AccountSecurity");
  const tc = useTranslations("Common");
  const { busy, code, codeError } = setup;
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("enrollScanTitle")}</p>
        <p className="text-xs text-muted-foreground">{t("enrollScanHint")}</p>
        {enrollment.qrCode && (
          // The QR code is an inline SVG from GoTrue (data URI): nothing to
          // load, and the white background is needed in dark mode.
          <img src={enrollment.qrCode} alt={t("enrollQrAlt")} className="size-44 rounded-md bg-white p-2" />
        )}
        {enrollment.uri && canAddOtpauthCode(navigator.userAgent) && (
          // The phone cannot scan the QR code it is showing: the `otpauth:`
          // link hands the secret to the system, which offers to add the code
          // to Passwords or to an authenticator app. The iOS shell opens it
          // outside the WebView.
          // The French label is wider than a small phone: it wraps.
          <Button asChild variant="outline" size="sm" className="h-auto min-h-8 max-w-full py-1.5 whitespace-normal">
            <a href={enrollment.uri}>
              <HugeiconsIcon icon={Key01Icon} className="size-4" />
              {t("enrollAddToPasswordManager")}
            </a>
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          {t("enrollManualKey")}{" "}
          <code className="select-all break-all font-mono text-foreground">{enrollment.secret}</code>
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="mfa-enroll-code" className="block text-sm font-medium">
          {t("enrollCodeLabel")}
        </label>
        <OtpInput
          id="mfa-enroll-code"
          value={code}
          onChange={setup.setCode}
          disabled={busy}
          aria-label={t("enrollCodeLabel")}
          errorId={codeError ? "mfa-enroll-code-error" : undefined}
          onComplete={(value) => void setup.confirm(value)}
        />
        {codeError && <p id="mfa-enroll-code-error" role="alert" className="text-sm text-destructive">{codeError}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button {...actionProps(tour)} disabled={busy || code.length !== 6} onClick={() => void setup.confirm(code)}>
            {busy && <Spinner />}
            {t("enrollConfirm")}
          </Button>
          {!tour && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void setup.cancel()}>
              {tc("cancel")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function RecoveryCodes({ codes, tour, onDone }: { codes: string[]; tour: boolean; onDone: () => void }) {
  const t = useTranslations("AccountSecurity");
  const tc = useTranslations("Common");
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
      toast.success(t("codesCopiedToast"));
    } catch {
      toast.error(t("codesCopyFailed"));
    }
  };

  const download = () => {
    const blob = new Blob([`${t("codesFileHeader")}\n\n${codes.join("\n")}\n`], { type: "text/plain" });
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
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("codesTitle")}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{t("codesDescription")}</p>
      </div>

      <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-sm">
        {codes.map((c) => <li key={c} className="tabular-nums">{c}</li>)}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => void copy()}>
          <CopyStateIcon copied={copied} />
          {tc("copy")}
        </Button>
        <Button variant="outline" size="sm" onClick={download}>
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

      <Button {...actionProps(tour)} disabled={!acknowledged} onClick={onDone}>{t("codesDone")}</Button>
    </div>
  );
}
