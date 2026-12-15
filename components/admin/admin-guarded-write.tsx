"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { OtpInput } from "@/components/otp-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/lib/auth-context";
import { replayLocalSignIn } from "@/lib/desktop/local-reauth";
import type { MessageKey } from "@/lib/i18n-keys";
import { LockPasswordIcon } from "@hugeicons/core-free-icons";

/**
 * Admin writes that ask for a recent second factor (MIN-847, MIN-857): the
 * Variables tab's sensitive variables and the admin role of an account. A
 * refusal with `reauth_required` opens a code dialog, then the write runs
 * again.
 */

type AdminKey = MessageKey<"Admin">;
/** The `Admin` message shown for an error `code` the server returns. */
export type ErrorKeys = Readonly<Record<string, AdminKey>>;
const NO_ERROR_KEYS: ErrorKeys = {};

/** A refused write, with the `code` the server gave. */
export class SaveError extends Error {
  constructor(readonly code: string | null, message: string) {
    super(message);
  }
}

/**
 * What a successful write says: a fixed message, or one built from the
 * write's answer once it is known (an instance AI key's models, MIN-852).
 */
export type WriteSuccess = string | (() => { title: string });

function announce(success: WriteSuccess): void {
  toast.success(typeof success === "string" ? success : success().title);
}

export interface ReauthRequest {
  retry: () => Promise<void>;
  /** Settles the pending write as not done: the dialog was dismissed. */
  cancel: () => void;
}

/**
 * Runs a write; a refusal for a stale second factor asks for a code, then
 * the same write is replayed once the session carries a fresh one. The
 * returned promise settles with the final outcome, so the dialog that asked
 * for the write closes after a replay that succeeds.
 */
export function useGuardedWrite(errorKeys: ErrorKeys = NO_ERROR_KEYS) {
  const t = useTranslations("Admin");
  const { user } = useAuth();
  const email = user?.email;
  const [reauth, setReauth] = useState<ReauthRequest | null>(null);
  const run = useCallback(async (write: () => Promise<void>, success: WriteSuccess): Promise<boolean> => {
    try {
      try {
        await write();
      } catch (error) {
        // The desktop app's managed local account signs in again without a
        // word, then the write is replayed once (MIN-857).
        if (!(error instanceof SaveError && error.code === "reauth_required") || !(await replayLocalSignIn(email))) throw error;
        await write();
      }
      announce(success);
      return true;
    } catch (error) {
      if (error instanceof SaveError && error.code === "reauth_required") {
        return new Promise<boolean>((resolve) => {
          setReauth({
            retry: async () => {
              await write();
              announce(success);
              resolve(true);
            },
            cancel: () => resolve(false),
          });
        });
      }
      const key = error instanceof SaveError && error.code ? errorKeys[error.code] : undefined;
      toast.error(key ? t(key) : (error as Error).message);
      return false;
    }
  }, [t, email, errorKeys]);
  const closeReauth = useCallback(() => {
    setReauth((current) => {
      current?.cancel();
      return null;
    });
  }, []);
  return { run, reauth, closeReauth };
}

/** A second factor presented again, then the write that needed it, replayed. */
export function ReauthDialog({
  request,
  onClose,
  errorKeys = NO_ERROR_KEYS,
  description,
}: {
  request: ReauthRequest | null;
  onClose: () => void;
  errorKeys?: ErrorKeys;
  /** What the code allows; the Variables tab's wording by default. */
  description?: string;
}) {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const { firstTotpFactorId, verifyTotp } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (request) {
      setCode("");
      setError(null);
    }
  }, [request]);

  // Six digits submit on their own (`onComplete`), like the sign-in challenge.
  const confirm = async (value = code) => {
    if (!request || busy) return;
    setBusy(true);
    setError(null);
    try {
      const factorId = await firstTotpFactorId();
      if (!factorId) throw new Error(t("instance.reauthNoFactor"));
      await verifyTotp(factorId, value.trim());
      await request.retry();
      onClose();
    } catch (e) {
      setError(e instanceof SaveError && e.code && errorKeys[e.code] ? t(errorKeys[e.code]) : t("instance.reauthFailed"));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader icon={LockPasswordIcon}>
          <DialogTitle>{t("instance.reauthTitle")}</DialogTitle>
          <DialogDescription>{description ?? t("instance.reauthDescription")}</DialogDescription>
        </DialogHeader>
        <OtpInput
          id="instance-reauth-code"
          value={code}
          onChange={setCode}
          onComplete={(value) => void confirm(value)}
          disabled={busy}
          autoFocus
          aria-label={t("instance.reauthCode")}
          errorId={error ? "instance-reauth-code-error" : undefined}
        />
        {error ? <p id="instance-reauth-code-error" role="alert" className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tCommon("cancel")}
          </Button>
          <Button onClick={() => void confirm()} disabled={busy || code.trim().length !== 6}>
            {busy ? <Spinner /> : null}
            {t("instance.reauthConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
