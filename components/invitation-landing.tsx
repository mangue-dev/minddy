"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { MobileContentHeader } from "@/components/mobile-content-header";
import Link from "@/components/app-link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { respondInvitationApi } from "@/lib/invitations-api";
import { projectPath } from "@/lib/app-urls";

/**
 * What `/invitations/<token>` shows: the invitation to join, or why it
 * cannot be answered here (it no longer exists, or it was sent to another
 * address than the signed-in account's).
 */
export function InvitationLanding(props:
  | { state: "unavailable" }
  | { state: "accept"; invitationId: string; projectName: string }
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
  const [joining, setJoining] = useState(false);

  const home = (
    <Button asChild variant={props.state === "unavailable" ? "outline" : "ghost"}>
      <Link href="/home">{tBoard("backToHome")}</Link>
    </Button>
  );

  if (props.state === "unavailable") {
    return (
      <Landing>
        <h1 className="font-display text-xl font-semibold">{t("invitationUnavailableTitle")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{t("invitationUnavailableDescription")}</p>
        {home}
      </Landing>
    );
  }

  if (props.state === "accept") {
    const join = async () => {
      setJoining(true);
      try {
        const { acceptedProjectId } = await respondInvitationApi(props.invitationId, "accept");
        window.location.assign(acceptedProjectId ? projectPath(acceptedProjectId) : "/home");
      } catch (error) {
        toast.error((error as Error).message);
        setJoining(false);
      }
    };
    return (
      <Landing>
        <h1 className="font-display text-xl font-semibold">
          {t("inviteLinkTitle", { project: props.projectName })}
        </h1>
        <div className="flex items-center gap-2">
          {home}
          <Button disabled={joining} onClick={() => void join()}>
            {joining && <Spinner />}
            {t("join")}
          </Button>
        </div>
      </Landing>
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
    <Landing>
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
    </Landing>
  );
}

function Landing({ children }: { children: ReactNode }) {
  return <>
    <MobileContentHeader />
    <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">{children}</div>
  </>;
}
