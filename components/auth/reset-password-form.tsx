"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Unlink04Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { MfaChallenge } from "@/components/auth/mfa-challenge";
import {
  AuthColumn,
  AuthFormSkeleton,
  Field,
  PasswordRules,
  useInDesktopApp,
  AUTH_SUBMIT_CLASS,
} from "@/components/auth/auth-chrome";
import { hasAccountAccess, type AccountAccess } from "@/lib/account-access";
import { useAuth } from "@/lib/auth-context";
import { useAnalytics } from "@/lib/use-analytics";
import { errorReason } from "@/lib/analytics-sanitize";
import { authErrorMessage } from "@/lib/auth-errors";
import { MIN_PASSWORD_LENGTH, passwordMeetsPolicy } from "@/lib/password-policy";

/** Where we land once the password has been changed: the session is open. */
const AFTER_RESET = "/home";

/**
 * The end of the “forgotten password” route (MIN-297): we choose the new one.
 *
 * We only arrive here with a session — the one opened by `/auth/confirm` after
 * consuming the received link token. Hence the shape of the screen: no old
 * password field (it is precisely what was lost), and no token in the URL.
 * Without a session, the screen explains the expiry instead of displaying a
 * form that would fail on submission.
 *
 * **The second factor remains required** (MIN-132). A reset link opens an
 * `aal1` session: without this step, a compromised mailbox would be enough to
 * take over an account protected by MFA. This uses the same challenge and
 * recovery-code escape hatch as sign-in.
 *
 * Computers, connected apps and API keys keep their access after the change
 * (MIN-1282). When there are any, a confirmation offers to disconnect them
 * before we leave the page.
 */
export function ResetPasswordForm() {
  const t = useTranslations("Auth");
  const format = useFormatter();
  const router = useRouter();
  const { user, loading, needsMfaChallenge, refreshUser } = useAuth();
  const { track } = useAnalytics();
  const inDesktopApp = useInDesktopApp();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What to offer to disconnect once the password changed; `access` is null when it could not be counted. */
  const [offer, setOffer] = useState<{ access: AccountAccess | null } | null>(null);

  /**
   * `unknown` means the MFA state has not been resolved yet, so neither the
   * form nor the challenge is displayed. This avoids flashing one before the
   * other, matching the login screen.
   */
  const [mfaStep, setMfaStep] = useState<"unknown" | "none" | "required">("unknown");
  useEffect(() => {
    if (!user) {
      setMfaStep("none");
      return;
    }
    let cancelled = false;
    void (async () => {
      const required = await needsMfaChallenge();
      if (!cancelled) setMfaStep(required ? "required" : "none");
    })();
    return () => {
      cancelled = true;
    };
  }, [user, needsMfaChallenge]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Check the displayed policy first. Comparing entries before this would
    // report a mismatch for a password the server would reject anyway.
    if (!passwordMeetsPolicy(password)) {
      setError(t("passwordPolicy"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("passwordMismatch"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/account/password/reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const payload =
          result && typeof result === "object"
            ? (result as { error?: unknown; code?: unknown })
            : {};
        const resetError = new Error(
          typeof payload.error === "string" ? payload.error : t("errorUnexpected")
        ) as Error & { code?: string; status?: number };
        if (typeof payload.code === "string") resetError.code = payload.code;
        resetError.status = response.status;
        throw resetError;
      }
      track("password_reset_completed", {});
      // The form stays disabled while the navigation runs: the password is
      // already changed, so nothing on this screen may be submitted again.
      const access = (result as { access?: AccountAccess | null }).access ?? null;
      if (access && !hasAccountAccess(access)) {
        toast.success(t("resetDone"));
        router.replace(AFTER_RESET);
      } else {
        // The dialog says the password changed: on a phone, a toast would cover its buttons.
        setOffer({ access });
      }
    } catch (err) {
      // Keep the raw refusal in the console. Expected cases include
      // `weak_password` (the server-side HIBP check) and `same_password`.
      console.error("[reset-password] Supabase Auth rejected the reset:", err);
      track("password_reset_failed", { reason: errorReason(err) });
      setError(authErrorMessage(err, t));
      setBusy(false);
    }
  };

  const disconnectAll = async () => {
    const response = await fetch("/api/account/access", { method: "DELETE" }).catch(() => null);
    if (!response?.ok) {
      // The dialog stays open: trying again finishes what is left.
      toast.error(t("resetAccessFailed"));
      return;
    }
    toast.success(t("resetAccessDone"));
    setOffer(null);
    router.replace(AFTER_RESET);
  };

  const connected = offer?.access
    ? format.list([
        offer.access.computers > 0 && t("resetAccessComputers", { count: offer.access.computers }),
        offer.access.apps > 0 && t("resetAccessApps", { count: offer.access.apps }),
        offer.access.apiKeys > 0 && t("resetAccessApiKeys", { count: offer.access.apiKeys }),
      ].filter((item) => item !== false), { type: "conjunction" })
    : null;

  if (loading || mfaStep === "unknown") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp}>
        <AuthFormSkeleton fields={2} />
      </AuthColumn>
    );
  }

  // No session means the link was already used or expired. Offer a new link,
  // not the login page, because password recovery is still the user's goal.
  if (!user) {
    return (
      <AuthColumn inDesktopApp={inDesktopApp}>
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              {t("resetExpiredTitle")}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("resetExpiredBody")}
            </p>
          </div>
          <Button asChild className="h-12 w-full justify-center rounded-full">
            <Link href="/forgot-password">{t("resetExpiredCta")}</Link>
          </Button>
        </div>
      </AuthColumn>
    );
  }

  if (mfaStep === "required") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp}>
        <MfaChallenge
          onVerified={() => setMfaStep("none")}
          onRecovered={async () => {
            // MFA was just disabled: refresh the token before continuing so
            // the rest of the screen no longer reads the old flag.
            await refreshUser();
            toast.success(t("mfaDisabledNotice"));
            setMfaStep("none");
          }}
        />
      </AuthColumn>
    );
  }

  return (
    <AuthColumn inDesktopApp={inDesktopApp}>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {t("resetTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("resetSubtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field id="password" label={t("newPassword")}>
            <PasswordInput
              id="password"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "reset-password-rules reset-password-error" : "reset-password-rules"}
              className="h-12 app-desktop:h-12 bg-control"
              autoComplete="new-password"
              autoFocus
              required
              minLength={MIN_PASSWORD_LENGTH}
              placeholder={t("passwordPlaceholderSignUp")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <PasswordRules id="reset-password-rules" password={password} />

          <Field id="confirmPassword" label={t("confirmPassword")}>
            <PasswordInput
              id="confirmPassword"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "reset-password-error" : undefined}
              className="h-12 app-desktop:h-12 bg-control"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              placeholder={t("confirmPasswordPlaceholder")}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </Field>

          {error && <p id="reset-password-error" role="alert" className="text-sm text-destructive">{error}</p>}

          <Button
            type="submit"
            disabled={busy || !passwordMeetsPolicy(password)}
            className={AUTH_SUBMIT_CLASS}
          >
            {busy && <Spinner />}
            {t("resetSubmit")}
          </Button>
        </form>
      </div>

      <ConfirmDeleteDialog
        icon={Unlink04Icon}
        open={offer !== null}
        onOpenChange={(open) => {
          if (open) return;
          setOffer(null);
          router.replace(AFTER_RESET);
        }}
        title={t("resetAccessTitle")}
        description={connected
          ? t("resetAccessBody", { list: connected })
          : t("resetAccessBodyUncounted")}
        confirmLabel={t("resetAccessConfirm")}
        cancelLabel={t("resetAccessKeep")}
        closeOnConfirm={false}
        onConfirm={disconnectAll}
      />
    </AuthColumn>
  );
}
