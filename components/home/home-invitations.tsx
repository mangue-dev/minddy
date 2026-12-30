"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useInvitationResponder } from "@/lib/use-invitations-query";

/**
 * The invitations waiting for the reader, said on Home under the greeting
 * (MIN-1105). Joining opens the project.
 */
export function HomeInvitations() {
  const t = useTranslations("Home");
  const tProjects = useTranslations("Projects");
  const { invitations, busyId, answer } = useInvitationResponder();

  if (invitations.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3" data-testid="home-invitations">
      {invitations.map((invitation) => {
        const inviter = invitation.inviter_name || invitation.inviter_email || tProjects("someone");
        const busy = busyId === invitation.id;
        return (
          <li
            key={invitation.id}
            {...GROUP_SURFACE}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-control px-5 py-4 text-sm"
          >
            <p className="min-w-0 wrap-break-word">
              {t.rich("invitationLine", {
                inviter,
                project: invitation.project_name,
                b: (chunks) => <span className="font-medium">{chunks}</span>,
              })}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void answer(invitation.id, "reject")}
              >
                {tProjects("reject")}
              </Button>
              <Button size="sm" disabled={busy} onClick={() => void answer(invitation.id, "accept")}>
                {busy && <Spinner />}
                {tProjects("join")}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
