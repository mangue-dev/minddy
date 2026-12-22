"use client";

import { useEffect, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { AUTH_SUBMIT_CLASS } from "@/components/auth/auth-chrome";
import { TwoFactorSetupStages, TwoFactorSignInAgain, useTwoFactorSetup } from "@/components/settings/two-factor-setup";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { markTwoFactorEnabled } from "@/lib/use-instance-setup";
import { useMfaStatusQuery } from "@/lib/use-mfa-status";

/**
 * The administrator's two-factor step (MIN-1223), before "Set up your
 * instance": the instance's settings only open to an administrator with a
 * second factor. Enrollment is the one Security offers, played on the spot.
 * The recovery codes show once, so the tour's own buttons leave until the
 * person has saved them.
 */
export function TwoFactorStep({ onEnabled, onDone, navigation }: {
  /** It is on: the tour must stay here while the recovery codes show. */
  onEnabled: () => void;
  /** The recovery codes are saved. */
  onDone: () => void;
  /** The tour's back and skip buttons. */
  navigation: (enabled: boolean) => ReactNode;
}) {
  const t = useTranslations("Onboarding");
  const tSecurity = useTranslations("AccountSecurity");
  const queryClient = useQueryClient();
  const { status, loading } = useMfaStatusQuery();
  const setup = useTwoFactorSetup({ onEnabled });
  const enabled = status?.enabled === true;

  // Turned on elsewhere, in another tab: the tour moves on by itself.
  useEffect(() => {
    if (enabled) markTwoFactorEnabled(queryClient);
  }, [enabled, queryClient]);

  if (setup.stage === "codes") {
    return (
      <div className="text-left">
        <TwoFactorSetupStages setup={setup} tour onDone={onDone} />
      </div>
    );
  }
  if (enabled) {
    return (
      <>
        <p className="flex items-center justify-center gap-1.5 text-sm font-medium">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4 text-success" aria-hidden />
          {tSecurity("enabledCardTitle")}
        </p>
        {navigation(true)}
      </>
    );
  }
  return (
    <>
      {setup.stage === "enrolling" ? (
        <div className="text-left">
          <TwoFactorSetupStages setup={setup} tour />
        </div>
      ) : (
        <>
          <TwoFactorSignInAgain setup={setup} />
          <Button className={AUTH_SUBMIT_CLASS} disabled={loading || setup.busy} onClick={() => void setup.start()}>
            {setup.busy && <Spinner />}
            {tSecurity("enableButton")}
          </Button>
        </>
      )}
      {navigation(false)}
      <p className="text-center text-xs text-muted-foreground">{t("twoFactorLaterHint")}</p>
    </>
  );
}
