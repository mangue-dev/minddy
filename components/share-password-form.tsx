"use client";

import { useActionState } from "react";
import { LockIcon } from "@hugeicons/core-free-icons";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { IsoIcon } from "@/components/illustrations/iso-icon";
import { unlockShareLink, type ShareUnlockState } from "@/lib/share-unlock-action";

/**
 * The door to a password-protected link: one form and one action, whether
 * the link opens a view, a page or a database (MIN-26, MIN-283, MIN-1060).
 *
 * The form knows NOTHING about what it protects, and that is half the point:
 * a locked link reveals neither the view's name nor the page's title, only
 * that it is locked, which the visitor already sees.
 *
 * The padlock is an illustration (`IsoIcon`), like the empty states of the
 * application: this screen is often the first thing a customer sees of
 * minddy, and a grey dot with a 16 px icon reads as an error.
 */
export function SharePasswordForm({ token }: { token: string }) {
  const t = useTranslations("PublicShare");
  const [state, formAction, pending] = useActionState<ShareUnlockState, FormData>(
    unlockShareLink.bind(null, token),
    null
  );

  return (
    <form
      action={formAction}
      className="flex w-full max-w-xs flex-col items-center gap-4"
    >
      <IsoIcon icon={LockIcon} className="w-28" />
      <p className="text-center text-sm font-medium">
        {t("protectedTitle")}
      </p>
      <PasswordInput
        id="share-password"
        name="password"
        aria-label={t("passwordPlaceholder")}
        aria-invalid={state?.error ? true : undefined}
        aria-describedby={state?.error ? "share-password-error" : undefined}
        placeholder={t("passwordPlaceholder")}
        autoComplete="current-password"
        autoFocus
        required
      />
      {state?.error && <p id="share-password-error" role="alert" className="text-sm text-destructive">{t(state.error)}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Spinner />}
        {t("unlock")}
      </Button>
    </form>
  );
}
