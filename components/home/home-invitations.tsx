"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useInvitationResponder } from "@/lib/use-invitations-query";

/**
 * The invitations waiting for the reader, said on Home under Numo's word
 * (MIN-1105), in the same text as Numo's messages. The line is written by the
 * app, not by the model: an invitation is never left out of what Numo says,
 * and Numo is told not to repeat it. Joining opens the project.
 */
export function HomeInvitations() {
  const t = useTranslations("Home");
  const tProjects = useTranslations("Projects");
  const { invitations, busyId, answer } = useInvitationResponder();

  if (invitations.length === 0) return null;

  return (
    <ul className="flex flex-col gap-4" data-testid="home-invitations">
      {invitations.map((invitation) => {
        const inviter = invitation.inviter_name || invitation.inviter_email || tProjects("someone");
        const busy = busyId === invitation.id;
        return (
          <li key={invitation.id} className="flex flex-col items-start gap-2 text-sm leading-relaxed text-foreground">
            <p>
              {t.rich("invitationLine", {
                inviter,
                project: invitation.project_name,
                b: (chunks) => <span className="font-medium">{chunks}</span>,
              })}
            </p>
            <div className="flex items-center gap-2">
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
