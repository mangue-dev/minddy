"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Clock01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { authReturnPath } from "@/lib/auth-return";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrDivider } from "@/components/ui/or-divider";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { RedirectingScreen } from "@/components/auth/redirecting-screen";
import { MobileWelcome } from "@/components/auth/mobile-welcome";
import { MfaChallenge } from "@/components/auth/mfa-challenge";
import { ServerBadge } from "@/components/auth/server-badge";
import {
  AUTH_SUBMIT_CLASS,
  AuthBackButton,
  AuthColumn,
  AuthMethodsSkeleton,
  DesktopAppLink,
  MailGlyph,
  OAuthButtons,
  PasswordRules,
  SelfHostButton,
  SignupLegalNotice,
  useInDesktopApp,
  type OAuthProvider,
} from "@/components/auth/auth-chrome";
import { useAuth } from "@/lib/auth-context";
import { sanitizeInternalRedirectPath } from "@/lib/auth-redirect";
import { isValidEmail, lookupAccount, preserveAuthParams, type AccountStatus } from "@/lib/auth-entry";
import { authErrorMessage } from "@/lib/auth-errors";
import { errorReason } from "@/lib/analytics-sanitize";
import { isPreviewEnv, signupHref } from "@/lib/env";
import { isNativeMobile } from "@/lib/mobile/bridge";
import { useNativeMobile } from "@/lib/native-app";
import { passwordMeetsPolicy } from "@/lib/password-policy";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { beginSignInHandoff, endSignInHandoff } from "@/lib/sign-in-handoff";
import { SESSION_EXPIRED_PARAM, SESSION_EXPIRED_VALUE } from "@/lib/signed-out-redirect";
import { useAnalytics } from "@/lib/use-analytics";
import { ProjectOrb } from "@/components/project-orb";
import type { InvitationPreview, ProjectOrbPreview } from "@/lib/types";

/**
 * Sign-in and sign-up, one screen (MIN-907), on every platform.
 *
 * The address comes first, with the sign-in services under it. Once the
 * address is given, the server says what it holds (`lib/auth-entry.ts`), and
 * the screen asks for the account's password, for a new password, or points
 * an account created through a sign-in service back to it. A new account
 * needs only its address and its password: its name and its picture are
 * chosen in the app, after the first sign-in.
 *
 * `/login` and `/signup` both show it; the route only says which screen an
 * old link meant.
 */
/** The welcome screen was passed in this app session (MIN-907). */
const WELCOME_SEEN_KEY = "minddy:welcome-seen";

function welcomeSeen(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(WELCOME_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberWelcomeSeen() {
  try {
    window.sessionStorage.setItem(WELCOME_SEEN_KEY, "1");
  } catch {
    // Without storage the welcome shows again after a reload: harmless.
  }
}

type Step = "email" | Exclude<AccountStatus, "new"> | "create" | "closed" | "confirm";

/** The project an invite link opens (MIN-1105), as the link shows it. */
export interface JoinLinkPreview {
  projectName: string;
  projectOrb: ProjectOrbPreview;
}

export function AuthEntry({ invite, joinLink = null }: {
  invite: InvitationPreview | null;
  joinLink?: JoinLinkPreview | null;
}) {
  const t = useTranslations("Auth");
  const tCommon = useTranslations("Common");
  const tPreview = useTranslations("PreviewEnvironment");
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    oauthProviders,
    oauthProvidersResolved,
    signInWithPassword,
    signUpWithPassword,
    signInWithOAuth,
    needsMfaChallenge,
    refreshUser,
  } = useAuth();
  const { track } = useAnalytics();
  const inDesktopApp = useInDesktopApp();

  // An invitation or invite link returns to the page that answers it
  // (MIN-1105), unless the link already names where to go.
  const redirectTo = searchParams.get("redirect")
    ? sanitizeInternalRedirectPath(searchParams.get("redirect"))
    : authReturnPath(searchParams) ?? sanitizeInternalRedirectPath(null);
  const sessionExpired = searchParams.get(SESSION_EXPIRED_PARAM) === SESSION_EXPIRED_VALUE;
  // Preview closes sign-ups in Supabase Auth (MIN-766), and the desktop app's
  // local instance has one account, its owner's (MIN-1163).
  const ownerOnly = useOptionalRuntimeConfig()?.signupsClosed === true;
  const signupOpen = !isPreviewEnv() && !ownerOnly;

  // Back from "Forgot your password?": the password step of the same address.
  const resumeEmail = searchParams.get("email") ?? "";
  const resume = searchParams.get("step") === "password" && isValidEmail(resumeEmail);
  const [step, setStep] = useState<Step>(resume ? "password" : "email");
  const [email, setEmail] = useState(resume ? resumeEmail : invite?.invitedEmail ?? "");
  const [password, setPassword] = useState("");
  // The password a password manager filled on the address step, along with
  // the address (see the hidden field of that step).
  const autofilledPassword = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [oauthPending, setOauthPending] = useState<OAuthProvider | null>(null);
  const busy = loading || oauthPending !== null;
  /** The screen's work is done and the app is taking over (MIN-548). */
  const [redirecting, setRedirecting] = useState(false);
  const callbackErrors: Record<string, string> = {
    auth_callback_failed: t("callbackFailed"),
    confirmation_failed: t("confirmationFailed"),
    oauth_denied: t("oauthDenied"),
    oauth_failed: t("oauthFailed"),
  };
  const [error, setError] = useState<string | null>(callbackErrors[searchParams.get("error") ?? ""] ?? null);
  /**
   * The mobile app opens on what minddy does before asking anything (MIN-907),
   * unless the person came here for a reason of their own: an invitation, a
   * provider's error, an ended session.
   */
  const nativeMobile = useNativeMobile();
  const [welcomed, setWelcomed] = useState(() => !!invite || !!joinLink || !!error || sessionExpired || resume || welcomeSeen());

  /**
   * Second factor (MIN-132). `unknown`: not checked yet, so neither the form
   * nor the challenge flashes on every return from a provider. `required`:
   * the session exists but is still `aal1`, and this screen is what follows.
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
      if (cancelled) return;
      if (required) setMfaStep("required");
      else {
        setMfaStep("none");
        router.replace(redirectTo);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, router, redirectTo, needsMfaChallenge]);

  // The app this screen hands off to keeps the redirect screen's mark until
  // its page shows content (lib/sign-in-handoff.ts). The mark only stands
  // for a hand-off once the session needs nothing more from this screen.
  const handingOff = redirecting || (!!user && mfaStep === "none");
  useLayoutEffect(() => {
    if (handingOff) beginSignInHandoff();
    else endSignInHandoff();
  }, [handingOff]);

  const goTo = (next: Step) => {
    setError(null);
    setPassword("");
    setStep(next);
  };

  const submitEmail = async () => {
    if (!email.trim()) return setError(t("emailRequired"));
    if (!isValidEmail(email)) return setError(t("emailInvalid"));
    setError(null);
    setLoading(true);
    // Read at submit time: browsers expose an autofilled value to the page
    // only once the person has interacted with it.
    const filled = autofilledPassword.current?.value ?? "";
    try {
      const result = await lookupAccount(email);
      if ("failure" in result) {
        setError(t(result.failure));
        return;
      }
      if (result.status === "password" && filled) {
        // The saved password came with the address: sign in at once, from
        // the password step, which shows the error if it is refused.
        goTo("password");
        setPassword(filled);
        await signIn(filled);
        return;
      }
      if (result.status === "new") goTo(signupOpen ? "create" : "closed");
      else goTo(result.status);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (secret: string = password) => {
    setError(null);
    setLoading(true);
    track("login_submitted", { method: "password" });
    try {
      await signInWithPassword(email, secret);
      track("login_succeeded", { method: "password" });
      // Password accepted but the session is `aal1`: the challenge takes the
      // form's place (MIN-132) before any navigation the proxy would bounce.
      if (await needsMfaChallenge()) {
        setMfaStep("required");
        return;
      }
      setRedirecting(true);
      router.push(redirectTo);
    } catch (err) {
      // The raw refusal stays in the console for diagnosis; analytics get a
      // category, never the message, which can carry the address.
      console.error("[auth] sign-in refused:", err);
      track("login_failed", { method: "password", reason: errorReason(err) });
      setError(authErrorMessage(err, t));
      // A refused saved password leaves an empty field to type in.
      if (secret !== password) setPassword("");
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async () => {
    if (!passwordMeetsPolicy(password)) return setError(t("passwordPolicy"));
    setError(null);
    setLoading(true);
    track("signup_submitted", {});
    try {
      const { requiresEmailConfirmation } = await signUpWithPassword(email, password);
      track("signup_succeeded", { requires_email_confirmation: requiresEmailConfirmation });
      if (requiresEmailConfirmation) {
        goTo("confirm");
        return;
      }
      setRedirecting(true);
      router.push(redirectTo);
    } catch (err) {
      console.error("[auth] account creation failed:", err);
      track("signup_failed", { reason: errorReason(err) });
      setError(authErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    setError(null);
    setOauthPending(provider);
    // One screen for both: whether the account exists is the provider's to know.
    track("oauth_initiated", { provider, context: "login" });
    try {
      await signInWithOAuth(provider, redirectTo);
      // The round goes on elsewhere (desktop), or the sign-in sheet was
      // closed (mobile): the buttons are free again.
      if (inDesktopApp || isNativeMobile()) setOauthPending(null);
    } catch (err) {
      track("login_failed", { method: provider, reason: errorReason(err) });
      setError(authErrorMessage(err, t));
      setOauthPending(null);
    }
  };

  const backToEmail = () => goTo("email");

  if (mfaStep === "required") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <MfaChallenge
          onVerified={() => {
            setRedirecting(true);
            router.replace(redirectTo);
          }}
          onRecovered={async () => {
            // 2FA was just turned off: refresh the token first, or the proxy
            // still reads the old flag and sends the person back here.
            await refreshUser();
            toast.success(t("mfaDisabledNotice"));
            setRedirecting(true);
            router.replace(redirectTo);
          }}
        />
      </AuthColumn>
    );
  }

  if (nativeMobile && !welcomed && !user && step === "email") {
    return (
      <MobileWelcome
        onStart={() => {
          // Coming back from the server screen, or from a reload, lands on
          // the sign-in screen rather than on the welcome again.
          rememberWelcomeSeen();
          setWelcomed(true);
        }}
      />
    );
  }

  if (handingOff || mfaStep === "unknown") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <RedirectingScreen label={t("redirecting")} />
      </AuthColumn>
    );
  }

  const errorLine = error ? (
    <p id="auth-error" role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
  const fieldError = error ? { "aria-invalid": true, "aria-describedby": "auth-error" } : {};

  /** The address the later steps are about, with the way back to change it. */
  const addressLine = (
    <p className="mt-2 flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <span className="min-w-0 truncate">{email.trim()}</span>
      <button
        type="button"
        onClick={backToEmail}
        disabled={busy}
        className="shrink-0 font-medium text-foreground underline-offset-4 hover:underline disabled:opacity-60"
      >
        {t("changeEmail")}
      </button>
    </p>
  );

  if (step === "confirm") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <div className="space-y-6 text-center">
          <MailGlyph />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{t("signupConfirmTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("confirmationSent", { email: email.trim() })}
            </p>
          </div>
          <AuthBackButton onClick={backToEmail} />
        </div>
      </AuthColumn>
    );
  }

  if (step === "closed" && ownerOnly) {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <div className="space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{tPreview("signupClosedTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("localSignupClosedBody")}</p>
          </div>
          <AuthBackButton onClick={backToEmail} />
        </div>
      </AuthColumn>
    );
  }

  if (step === "closed") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <div className="space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{tPreview("signupClosedTitle")}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{tPreview("signupClosedBody")}</p>
          </div>
          <div className="space-y-3">
            <Button asChild className={AUTH_SUBMIT_CLASS}>
              <a href={signupHref()}>{tPreview("signupClosedCta")}</a>
            </Button>
            <AuthBackButton onClick={backToEmail} />
          </div>
        </div>
      </AuthColumn>
    );
  }

  if (step === "password" || step === "create") {
    const creating = step === "create";
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            void (creating ? createAccount() : signIn());
          }}
        >
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              {creating ? t("signupPasswordTitle") : t("passwordTitle")}
            </h1>
            {addressLine}
          </div>
          <div className="space-y-3">
            {/* The address, for password managers to file the password under. */}
            <input type="email" name="email" autoComplete="username" value={email.trim()} readOnly hidden />
            <PasswordInput
              id="password"
              name="password"
              aria-label={t("password")}
              {...fieldError}
              aria-describedby={
                [error ? "auth-error" : null, creating ? "password-rules" : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              className="h-12 app-desktop:h-12 bg-control text-base"
              autoComplete={creating ? "new-password" : "current-password"}
              autoFocus
              required
              placeholder={creating ? t("passwordPlaceholderSignUp") : t("passwordPlaceholder")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {creating && <PasswordRules id="password-rules" password={password} />}
            {!creating && (
              <div className="flex justify-end">
                <Link
                  href={`/forgot-password${preserveAuthParams(searchParams, { email: email.trim() })}`}
                  className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  {t("forgotPasswordLink")}
                </Link>
              </div>
            )}
            {errorLine}
          </div>
          <div className="space-y-3">
            <Button type="submit" disabled={busy || !password} className={AUTH_SUBMIT_CLASS}>
              {loading && <Spinner />}
              {creating ? t("createAccount") : t("signIn")}
            </Button>
            <AuthBackButton onClick={backToEmail} disabled={busy} />
            {creating && <SignupLegalNotice external={inDesktopApp} />}
          </div>
          {/* The password goes to this server: it stays named (MIN-849). */}
          <ServerBadge className="mx-auto w-fit" />
        </form>
      </AuthColumn>
    );
  }

  if (step === "oauth") {
    return (
      <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{t("oauthOnlyTitle")}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("oauthOnlyBody")}</p>
            {addressLine}
          </div>
          <OAuthButtons providers={oauthProviders} pending={oauthPending} disabled={busy} onSelect={(provider) => void handleOAuth(provider)} />
          {errorLine}
          <div className="space-y-3">
            <Button asChild variant="outline" className="h-12 w-full justify-center rounded-full">
              <Link href={`/forgot-password${preserveAuthParams(searchParams, { email: email.trim() })}`}>{t("setPassword")}</Link>
            </Button>
            <AuthBackButton onClick={backToEmail} disabled={busy} />
          </div>
        </div>
      </AuthColumn>
    );
  }

  return (
    // The self-hosting way in closes the list of ways in, under the services.
    <AuthColumn inDesktopApp={inDesktopApp} footer={null}>
      <div className="space-y-6">
        {/* The invitation banner (MIN-197) only announces: the verified
            address of the session attaches the person to the project, at
            /auth/callback. */}
        {invite && (
          <InviteCard
            orb={invite.projectOrb}
            title={t("inviteBannerTitle", {
              actor: invite.inviterName || t("inviteBannerSomeone"),
              project: invite.projectName,
            })}
            body={t("inviteBannerBody", { email: invite.invitedEmail })}
          />
        )}

        {/* An invite link: joining is a gesture on /join, after sign-in. */}
        {!invite && joinLink && (
          <InviteCard
            orb={joinLink.projectOrb}
            title={t("joinBannerTitle", { project: joinLink.projectName })}
            body={t("joinBannerBody")}
          />
        )}

        {sessionExpired && !invite && !joinLink && (
          <div className="flex gap-3 rounded-lg border border-border bg-card p-3.5" role="status">
            <HugeiconsIcon icon={Clock01Icon} className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p className="text-sm leading-snug">{t("sessionExpired")}</p>
          </div>
        )}

        <h1 className="text-center font-display text-2xl font-semibold tracking-tight">{t("entryTitle")}</h1>

        <form
          className="relative space-y-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submitEmail();
          }}
        >
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            aria-label={t("email")}
            {...fieldError}
            className="h-12 app-desktop:h-12 bg-control text-base"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {/* A password manager fills an address and its password together
              when the form holds both: this field takes the password here,
              so a saved account signs in with a single "Continue". Out of
              sight and out of the tab order, it is never typed in; without
              a password manager, the password is asked on the next step. */}
          <input
            ref={autofilledPassword}
            type="password"
            name="password"
            autoComplete="current-password"
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-0 size-px opacity-0"
          />
          {errorLine}
          <Button type="submit" disabled={busy || !isValidEmail(email)} className={AUTH_SUBMIT_CLASS}>
            {loading && <Spinner />}
            {tCommon("continue")}
          </Button>
        </form>

        {(!oauthProvidersResolved || oauthProviders.length > 0) && (
          <>
            <OrDivider />
            {oauthProvidersResolved ? (
              <OAuthButtons providers={oauthProviders} pending={oauthPending} disabled={busy} onSelect={(provider) => void handleOAuth(provider)} />
            ) : (
              <AuthMethodsSkeleton />
            )}
          </>
        )}

        {/* A self-hosted instance names itself beside the way to change
            server (MIN-849). */}
        <div className="flex flex-wrap items-center justify-center gap-x-2">
          <SelfHostButton />
          <DesktopAppLink />
          <ServerBadge />
        </div>
      </div>
    </AuthColumn>
  );
}

/** The project someone was invited to, above the sign-in form. */
function InviteCard({ orb, title, body }: { orb: ProjectOrbPreview; title: string; body: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3.5">
      <ProjectOrb seed={orb.seed} iconUrl={orb.iconUrl} className="size-9 rounded-[10px]" />
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-medium leading-snug">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
