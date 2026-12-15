"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { Field, PasswordRules } from "@/components/auth/auth-chrome";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { useAuth } from "@/lib/auth-context";
import { canSetLocalPassword, setLocalPassword } from "@/lib/desktop/local-reauth";
import { MIN_PASSWORD_LENGTH, passwordMeetsPolicy } from "@/lib/password-policy";
import { LockPasswordIcon } from "@hugeicons/core-free-icons";

/**
 * Account settings → “Password”, on the desktop app's local instance only
 * (MIN-857). The app signs its managed account in with a password nobody
 * typed; what asks for the password itself, such as deleting the account,
 * needs one its owner knows. The app keeps signing in with the new one.
 */
const noSubscription = () => () => {};

export function LocalAccountPasswordGroup() {
  const t = useTranslations("AccountSecurity");
  const tc = useTranslations("Common");
  const tAuth = useTranslations("Auth");
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Read after hydration: the server cannot see the desktop bridge.
  const available = useSyncExternalStore(
    noSubscription,
    () => canSetLocalPassword(user?.email),
    () => false,
  );
  if (!available) return null;

  const close = (next: boolean) => {
    if (busy) return;
    setOpen(next);
    if (!next) {
      setPassword("");
      setConfirm("");
      setError(null);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !passwordMeetsPolicy(password)) return;
    if (password !== confirm) {
      setError(tAuth("passwordMismatch"));
      return;
    }
    setBusy(true);
    setError(null);
    const saved = await setLocalPassword(user?.email, password);
    setBusy(false);
    if (!saved) {
      setError(t("localPasswordFailed"));
      return;
    }
    toast.success(t("localPasswordSaved"));
    close(false);
  };

  return (
    <SettingsGroup title={t("localPasswordTitle")}>
      <SettingsRow
        label={t("localPasswordLabel")}
        hint={t("localPasswordHint")}
        control={
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            {t("localPasswordButton")}
          </Button>
        }
      />
      <Dialog open={open} onOpenChange={close}>
        <DialogContent>
          <DialogHeader icon={LockPasswordIcon}>
            <DialogTitle>{t("localPasswordButton")}</DialogTitle>
            <DialogDescription>{t("localPasswordDialogDescription")}</DialogDescription>
          </DialogHeader>
          <form id="local-password-form" onSubmit={(event) => void submit(event)} className="space-y-4">
            <Field id="local-password" label={tAuth("newPassword")}>
              <PasswordInput
                id="local-password"
                autoComplete="new-password"
                autoFocus
                required
                minLength={MIN_PASSWORD_LENGTH}
                aria-describedby="local-password-rules"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            <PasswordRules id="local-password-rules" password={password} />
            <Field id="local-password-confirm" label={tAuth("confirmPassword")}>
              <PasswordInput
                id="local-password-confirm"
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "local-password-error" : undefined}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
            {error ? (
              <p id="local-password-error" role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => close(false)} disabled={busy}>
              {tc("cancel")}
            </Button>
            <Button type="submit" form="local-password-form" disabled={busy || !passwordMeetsPolicy(password)}>
              {busy ? <Spinner /> : null}
              {tc("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsGroup>
  );
}
