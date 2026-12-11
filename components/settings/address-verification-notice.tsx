"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/lib/auth-context";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Under the address on the profile: an account created while the instance
 * sent no mail has an address nobody proved (MIN-855). Once the instance has
 * mail, it gets nothing that is granted by address (invitations sent to it,
 * `ADMIN_EMAILS`) until it opens a link sent there.
 *
 * With application email, the link comes from `/api/account/verify-address`.
 * With Auth mail only, the one mail Auth sends a signed-in account is the
 * password reset, and arriving through it verifies the address too.
 */
export function AddressVerificationNotice() {
  const t = useTranslations("Profile");
  const { user, sendPasswordReset, refreshUser } = useAuth();
  const capabilities = useOptionalRuntimeConfig()?.capabilities;
  const searchParams = useSearchParams();
  const outcome = searchParams.get("address");
  const handled = useRef(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (handled.current || (outcome !== "verified" && outcome !== "invalid")) return;
    handled.current = true;
    if (outcome === "verified") {
      toast.success(t("addressVerified"));
      void refreshUser();
    } else {
      toast.error(t("addressVerificationInvalid"));
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("address");
    window.history.replaceState(window.history.state, "", url);
  }, [outcome, refreshUser, t]);

  const applicationEmail = capabilities?.transactionalEmail?.configured === true;
  const authEmail = capabilities?.authEmail?.configured === true;
  const unverified = user?.app_metadata?.address_unverified === true;
  if (!user?.email || !unverified || (!applicationEmail && !authEmail)) return null;

  const send = async () => {
    setSending(true);
    try {
      if (applicationEmail) {
        const response = await fetch("/api/account/verify-address", { method: "POST" });
        if (!response.ok) throw new Error(String(response.status));
      } else {
        await sendPasswordReset(user.email!);
      }
      toast.success(t("addressVerificationSent"));
    } catch {
      toast.error(t("addressVerificationFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-3 flex max-w-sm flex-col items-center gap-2 text-center">
      <p className="text-sm text-muted-foreground">
        {applicationEmail ? t("addressUnverified") : t("addressUnverifiedReset")}
      </p>
      <Button variant="outline" size="sm" onClick={send} disabled={sending}>
        {sending && <Spinner />}
        {t("addressVerificationSend")}
      </Button>
    </div>
  );
}
