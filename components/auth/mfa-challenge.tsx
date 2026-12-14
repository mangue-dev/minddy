"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { AUTH_SUBMIT_CLASS } from "@/components/auth/auth-chrome";
import { useAuth } from "@/lib/auth-context";
import { isBackendUnavailableError } from "@/lib/backend-availability";
import { RECOVERY_CODE_LENGTH, mfaVerifyErrorKey } from "@/lib/mfa";
import { OtpInput } from "@/components/otp-input";

/**
 * The connection challenge stage (MIN-132). She takes the place of
 * form as soon as the session exists but remains in `aal1` — after
 * an accepted password, or upon return from Google / GitHub, the proxy returning
 * so here.
 *
 * The second path, "I no longer have my phone", is the only net of
 * product: no support team behind it, so a DISABLED recovery code
 * 2FA instead of bypassing it for the duration of a session. The screen says it before
 * let's use it, not afterwards.
 */
const AUTH_SECONDARY_CLASS = "h-12 w-full justify-center rounded-full text-[0.9375rem] font-medium";

/** What this screen says when a request fails: never the raw error text. */
type ChallengeFailureKey = "errorNetwork" | "mfaGenericError";

/**
 * A request that got no answer, as opposed to one the server refused. The
 * iOS app used to show WebKit's own "Fetch is aborted" here (MIN-1171).
 */
function isTransportFailure(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return isBackendUnavailableError(error) && !(typeof status === "number" && status >= 500);
}

function failureKey(error: unknown): ChallengeFailureKey {
  return isTransportFailure(error) ? "errorNetwork" : "mfaGenericError";
}

export function MfaChallenge({
  onVerified,
  onRecovered,
}: {
  onVerified: () => void;
  /** Awaited: the challenge stays busy until the caller's follow-up ends. */
  onRecovered: () => void | Promise<void>;
}) {
  const t = useTranslations("Auth");
  const { firstTotpFactorId, verifyTotp, signOut } = useAuth();

  const [mode, setMode] = useState<"totp" | "recovery">("totp");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Loading the TOTP factor fails independently of a verification: kept
  // apart so switching modes, which clears `error`, never hides why the
  // factor is missing until a submitted code loads it again.
  const [factorError, setFactorError] = useState<ChallengeFailureKey | null>(null);

  /** The factor to verify, or null with the reason shown. */
  const loadFactor = useCallback(async () => {
    try {
      const id = await firstTotpFactorId();
      setFactorError(id ? null : "mfaGenericError");
      return id;
    } catch (e) {
      console.error("[auth] second factor not loaded:", e);
      setFactorError(failureKey(e));
      return null;
    }
  }, [firstTotpFactorId]);

  useEffect(() => {
    let cancelled = false;
    void loadFactor().then((id) => {
      if (!cancelled && id) setFactorId(id);
    });
    return () => {
      cancelled = true;
    };
  }, [loadFactor]);

  const submitCode = async (submitted: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // A factor that failed to load is asked for again: the code the
      // person typed is the retry, with no reload of the screen.
      const id = factorId ?? (await loadFactor());
      if (!id) return;
      setFactorId(id);
      await verifyTotp(id, submitted.trim());
      onVerified();
    } catch (err) {
      // Never the GoTrue message: it is in English and in jargon.
      setError(isTransportFailure(err) ? t("errorNetwork") : t(mfaVerifyErrorKey(err)));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const submitRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let response: Response;
      try {
        response = await fetch("/api/account/mfa/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: recoveryCode.trim() }),
        });
      } catch (err) {
        // No answer: the browser's own text ("Load failed") says nothing.
        console.error("[auth] recovery request failed:", err);
        setError(t("errorNetwork"));
        return;
      }
      if (!response.ok) {
        // A refusal carries the server's translated reason; a server failure
        // carries an internal message, which stays out of the screen.
        const body = response.status < 500
          ? ((await response.json().catch(() => ({}))) as { error?: string })
          : {};
        setError(body.error ?? t("mfaGenericError"));
        return;
      }
      await onRecovered();
    } catch (err) {
      console.error("[auth] recovery failed:", err);
      setError(t("mfaGenericError"));
    } finally {
      setBusy(false);
    }
  };

  const factorMessage = factorError ? t(factorError) : null;

  return (
    <div className="w-full max-w-[380px] space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {mode === "totp" ? t("mfaTitle") : t("mfaRecoveryTitle")}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {mode === "totp" ? t("mfaSubtitle") : t("mfaRecoverySubtitle")}
        </p>
      </div>

      {mode === "totp" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCode(code);
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="mfa-code" className="block text-sm font-medium">
              {t("mfaCodeLabel")}
            </label>
            <OtpInput
              id="mfa-code"
              value={code}
              onChange={setCode}
              disabled={busy}
              autoFocus
              aria-label={t("mfaCodeLabel")}
              errorId={error ?? factorMessage ? "mfa-code-error" : undefined}
              // Six digits entered (or pasted, or filled in by the manager
              // password entry) = intent to validate. Wait for a click from
              // more adds nothing: there is no other field to fill in.
              onComplete={(value) => void submitCode(value)}
            />
          </div>

          {(error ?? factorMessage) && (
            <p id="mfa-code-error" role="alert" className="text-sm text-destructive">{error ?? factorMessage}</p>
          )}

          <Button
            type="submit"
            disabled={busy || code.length !== 6}
            className={AUTH_SUBMIT_CLASS}
          >
            {busy && <Spinner />}
            {t("mfaVerify")}
          </Button>
        </form>
      ) : (
        <form onSubmit={submitRecovery} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="mfa-recovery-code" className="text-sm font-medium">
              {t("mfaRecoveryLabel")}
            </label>
            <Input
              id="mfa-recovery-code"
              className="h-12 app-desktop:h-12 bg-control font-mono uppercase tracking-widest"
              // Recovery codes are single-use and unlike the one-time codes that
              // autofill offers, so keep both form history and OTP suggestions off.
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              autoCorrect="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "mfa-recovery-error" : undefined}
              autoFocus
              maxLength={14}
              placeholder={t("mfaRecoveryPlaceholder")}
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
            />
          </div>

          {error && <p id="mfa-recovery-error" role="alert" className="text-sm text-destructive">{error}</p>}

          <Button
            type="submit"
            variant="destructive"
            disabled={busy || recoveryCode.trim().length < RECOVERY_CODE_LENGTH}
            className={AUTH_SUBMIT_CLASS}
          >
            {busy && <Spinner />}
            {t("mfaRecoverySubmit")}
          </Button>
        </form>
      )}

      {/* Two filled secondary actions, stacked at the width of the main
          button: on a phone, an underlined text link is a small target. */}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setMode(mode === "totp" ? "recovery" : "totp");
            setError(null);
          }}
          className={AUTH_SECONDARY_CLASS}
        >
          {mode === "totp" ? t("mfaLostDevice") : t("mfaBackToCode")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signOut()}
          className={AUTH_SECONDARY_CLASS}
        >
          {t("mfaUseAnotherAccount")}
        </Button>
      </div>
    </div>
  );
}
