"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { MobileContentHeader } from "@/components/mobile-content-header";
import Link from "@/components/app-link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { projectPath } from "@/lib/app-urls";
import { useAppRouter } from "@/lib/use-app-router";
import type { MemberRole } from "@/lib/project-roles";

/**
 * What `/join/<token>` shows (MIN-1105): the project and the role the invite
 * link grants, with one button to join; or why the link no longer works.
 */
export function InviteLinkLanding(props:
  | { state: "unavailable" }
  | {
      state: "ready";
      token: string;
      projectName: string;
      role: MemberRole;
      canComment: boolean;
    }
) {
  const t = useTranslations("Projects");
  const tBoard = useTranslations("Board");
  const router = useAppRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (props.state === "unavailable") {
    return (
      <Landing>
        <h1 className="font-display text-xl font-semibold">{t("inviteLinkUnavailableTitle")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{t("inviteLinkUnavailableDescription")}</p>
        <Button asChild variant="outline">
          <Link href="/home">{tBoard("backToHome")}</Link>
        </Button>
      </Landing>
    );
  }

  const join = async () => {
    setJoining(true);
    setError(null);
    try {
      const response = await fetch("/api/invite-links/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: props.token }),
      });
      const body = (await response.json().catch(() => ({}))) as { projectId?: string; error?: string };
      if (!response.ok || !body.projectId) {
        setError(body.error ?? t("inviteLinkUnavailableTitle"));
        setJoining(false);
        return;
      }
      router.push(projectPath(body.projectId));
    } catch {
      setError(t("inviteLinkUnavailableTitle"));
      setJoining(false);
    }
  };

  const roleSentence = props.role === "member"
    ? t("inviteLinkRoleMember")
    : props.canComment
      ? t("inviteLinkRoleReaderComment")
      : t("inviteLinkRoleReader");

  return (
    <Landing>
      <h1 className="font-display text-xl font-semibold">
        {t("inviteLinkTitle", { project: props.projectName })}
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">{roleSentence}</p>
      {error && <p role="alert" className="max-w-md text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button asChild variant="ghost">
          <Link href="/home">{tBoard("backToHome")}</Link>
        </Button>
        <Button onClick={join} disabled={joining}>
          {joining && <Spinner />}
          {t("join")}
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
