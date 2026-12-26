"use client";

import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ProjectMembers } from "@/components/project-members";

/** The member management of the Share panel, over the tour or Home. */
export function InvitePeopleDialog({ projectId, open, onOpenChange, onInvited }: {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** An invitation was sent, or the invite link copied. */
  onInvited?: () => void;
}) {
  const t = useTranslations("Onboarding");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>{t("inviteTitle")}</DialogTitle>
        <ProjectMembers projectId={projectId} enabled={open} layout="panel" onInvited={onInvited} />
      </DialogContent>
    </Dialog>
  );
}
