"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "@/components/app-link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/lib/auth-context";

/**
 * What `/invitations/<token>` shows when it cannot open the project at once:
 * the invitation no longer exists, or it was sent to another address than
 * the signed-in account's.
 */
export function InvitationLanding(props:
  | { state: "unavailable" }
  | {
      state: "otherAccount";
      invitedEmail: string;
      currentEmail: string;
      projectName: string;
      /** Where to go once signed out: the sign-in screen, with the invitation. */
      signInHref: string;
    }
) {
  const t = useTranslations("Projects");
  const tNav = useTranslations("Nav");
  const tBoard = useTranslations("Board");
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const home = (
    <Button asChild variant={props.state === "unavailable" ? "outline" : "ghost"}>
      <Link href="/home">{tBoard("backToHome")}</Link>
    </Button>
  );

  if (props.state === "unavailable") {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
        <h1 className="font-display text-xl font-semibold">{t("invitationUnavailableTitle")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{t("invitationUnavailableDescription")}</p>
        {home}
      </div>
    );
  }

  const leave = async () => {
    setSigningOut(true);
    try {
      await signOut();
      // A full load: the signed-out sign-in screen, not the app shell.
      window.location.assign(props.signInHref);
    } catch {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
      <h1 className="font-display text-xl font-semibold">
        {t("invitationOtherAccountTitle", { email: props.invitedEmail })}
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        {t("invitationOtherAccountDescription", {
          current: props.currentEmail,
          email: props.invitedEmail,
          project: props.projectName,
        })}
      </p>
      <div className="flex items-center gap-2">
        {home}
        <Button disabled={signingOut} onClick={() => void leave()}>
          {signingOut && <Spinner />}
          {tNav("signOut")}
        </Button>
      </div>
    </div>
  );
}
