"use client";

import { MailValidation01Icon } from "@hugeicons/core-free-icons";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { OtpInput } from "@/components/otp-input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { requestOtpAction, verifyOtpAction } from "./actions";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import type { MessageKey } from "@/lib/i18n-keys";
import { useCapability } from "@/lib/use-capability";

/**
 * Whether a visitor can sign in by email code (MIN-863): the codes need
 * application email. Without it, sign-in is not offered and an action that
 * needs an identity opens the explanation instead of the email field.
 */
export function useVisitorSignInAvailable(): boolean {
  return useCapability("transactionalEmail") === "available";
}

/**
 * Public board identity gate (MIN-37): email verification by a one-time code
 * in two steps. Never anonymous, but contributions stay under a nickname on
 * the public side. After verification, onAuthed() replays the action the
 * visitor had started (vote, post).
 *
 * Each step is one sentence, one field and one gesture: the email and "Send
 * code", then the six boxes, which verify as soon as the code is complete.
 */
export function FeedbackAuthDialog({
  token,
  open,
  onOpenChange,
  onAuthed,
}: {
  token: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuthed?: () => void;
}) {
  const t = useTranslations("PublicFeedback");
  const tc = useTranslations("Common");
  const { appUrl } = useRuntimeConfig();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [pending, startTransition] = useTransition();
  const signInAvailable = useVisitorSignInAvailable();

  const reset = () => {
    setStep("email");
    setCode("");
    setError(null);
    setResent(false);
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const sendCode = (again = false) => {
    setError(null);
    setResent(false);
    startTransition(async () => {
      try {
        const result = await requestOtpAction(token, email);
        if (!result?.ok) {
          setError(result ? result.error : "sendFailed");
          return;
        }
        setEmail(result.email);
        setCode("");
        setStep("code");
        setResent(again);
      } catch {
        setError("sendFailed");
      }
    });
  };

  const verify = (value: string) => {
    setError(null);
    setResent(false);
    startTransition(async () => {
      try {
        const result = await verifyOtpAction(token, email, value);
        if (!result?.ok) {
          setError(result ? result.error : "invalidCode");
          // Emptied, the boxes take the focus back for the next try.
          setCode("");
          return;
        }
        close(false);
        onAuthed?.();
        router.refresh();
      } catch {
        setError("failed");
        setCode("");
      }
    });
  };

  const linkClass =
    "rounded-sm text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60";

  if (!signInAvailable) {
    return (
      <Dialog open={open} onOpenChange={close}>
        <DialogContent data-sheet-keeps-description className="sm:max-w-sm">
          <div className="flex flex-col items-center gap-5 text-center">
            <DialogHeader icon={MailValidation01Icon}>
              <DialogTitle>{t("authUnavailableTitle")}</DialogTitle>
              <DialogDescription className="text-balance">{t("authUnavailableBody")}</DialogDescription>
            </DialogHeader>
            <Button variant="outline" className="w-full" onClick={() => close(false)}>
              {tc("close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      {/* The sentence says where the code went: a phone's sheet keeps it. */}
      <DialogContent data-sheet-keeps-description className="sm:max-w-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step === "email") sendCode();
            else if (code.length === 6) verify(code);
          }}
          className="flex flex-col items-center gap-5 text-center"
        >
          <DialogHeader icon={MailValidation01Icon}>
            <DialogTitle>{step === "email" ? t("authTitle") : t("authCodeTitle")}</DialogTitle>
            <DialogDescription className="text-balance">
              {step === "email"
                ? t("authIntro")
                : t.rich("authCodeIntro", {
                    email,
                    b: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
                  })}
            </DialogDescription>
          </DialogHeader>

          {step === "email" ? (
            <div className="flex w-full flex-col gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                aria-label={t("emailPlaceholder")}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "feedback-auth-error" : undefined}
                autoComplete="email"
                autoFocus
                required
              />
              <Button type="submit" className="w-full" disabled={pending || !email.trim()}>
                {pending && <Spinner />}
                {t("sendCode")}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => close(false)}>
                {tc("cancel")}
              </Button>
            </div>
          ) : (
            <OtpInput
              value={code}
              onChange={setCode}
              onComplete={verify}
              disabled={pending}
              autoFocus
              aria-label={t("codePlaceholder")}
              errorId={error ? "feedback-auth-error" : undefined}
            />
          )}

          {/* The error code comes from the server response: the key is
              assembled at run time. */}
          {error && (
            <p id="feedback-auth-error" role="alert" className="-mt-2 text-sm text-destructive">
              {t(`errors.${error}` as MessageKey<"PublicFeedback">)}
            </p>
          )}

          {step === "email" ? (
            // Privacy information at the point of collection (MIN-119).
            <p className="text-balance text-xs leading-relaxed text-muted-foreground">
              {t.rich("authLegalNotice", {
                privacy: (chunks) => (
                  <a
                    href={`${appUrl}/privacy`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    {chunks}
                  </a>
                ),
              })}
            </p>
          ) : (
            <div className="flex min-h-5 items-center gap-4 text-xs">
              {pending ? (
                <Spinner className="text-muted-foreground" />
              ) : (
                <>
                  {resent ? (
                    <span role="status" className="text-muted-foreground">{t("codeResent")}</span>
                  ) : (
                    <button type="button" onClick={() => sendCode(true)} className={linkClass}>
                      {t("resendCode")}
                    </button>
                  )}
                  <button type="button" onClick={reset} className={linkClass}>
                    {t("changeEmail")}
                  </button>
                </>
              )}
            </div>
          )}

          {step === "code" && (
            <Button type="button" variant="outline" className="w-full" onClick={() => close(false)}>
              {tc("cancel")}
            </Button>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
