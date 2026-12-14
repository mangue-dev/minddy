"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Upload06Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import { openProjectSharePanel, type ProjectLinkShare } from "@/lib/project-share-panel";
import { useShare } from "@/lib/share-context";
import type { Member } from "@/lib/types";
import { useMembersQuery } from "@/lib/use-members-query";
import { useProjectPresence } from "@/lib/use-project-presence";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { useCanInvite } from "@/lib/use-public-reachability";
import { FeatureTutorial } from "@/components/tutorials/feature-tutorial";
import { cn } from "@/lib/utils";

/** Faces shown before the rest is counted, on a desktop. A phone shows one. */
const MAX_FACES = 3;

const COUNT_CLASS =
  "-ml-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1 text-[0.625rem] font-medium tabular-nums text-muted-foreground ring-2 ring-background";

/**
 * The members who have the project open right now, as a stack of faces.
 *
 * Its width is bounded whatever the number of people: three faces and a count
 * on a desktop, one face and a count on a phone, where the header has no room
 * to give. The narrowing is CSS only, so it is right from the first paint.
 */
export function ProjectPresenceFaces({
  userIds,
  members,
  className,
}: {
  /** The others in the project, in arrival order. */
  userIds: readonly string[];
  members: readonly Member[];
  className?: string;
}) {
  const t = useTranslations("Members");
  if (userIds.length === 0) return null;
  const byId = new Map(members.map((member) => [member.user_id, member]));
  const faces = userIds.slice(0, MAX_FACES);
  const beyondDesktop = userIds.length - faces.length;
  const beyondPhone = userIds.length - 1;
  const summary = t("presentCount", { count: userIds.length });

  return (
    <div role="group" aria-label={summary} className={cn("flex shrink-0 items-center", className)}>
      {faces.map((id, index) => {
        const member = byId.get(id);
        // Someone who joined since the member list loaded keeps a place: a
        // neutral disc is better than a person nobody sees.
        const label = member ? t("presentInProject", { name: displayName(member) }) : summary;
        return (
          <Tooltip key={id}>
            <TooltipTrigger asChild>
              <span className={cn("-ml-1.5 first:ml-0", index > 0 && "app-mobile:hidden")}>
                <UserAvatar
                  seed={member?.avatar_seed ?? null}
                  alt={label}
                  className="size-6 ring-2 ring-background"
                />
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom">{label}</TooltipContent>
          </Tooltip>
        );
      })}
      {beyondDesktop > 0 && (
        <span aria-hidden className={cn(COUNT_CLASS, "app-mobile:hidden")}>+{beyondDesktop}</span>
      )}
      {beyondPhone > 0 && (
        <span aria-hidden className={cn(COUNT_CLASS, "app-desktop:hidden")}>+{beyondPhone}</span>
      )}
    </div>
  );
}

/**
 * "Share" in a project header (MIN-1089), with the faces of the members who
 * are in the project. It opens the share panel: inviting into the project,
 * sharing what the screen shows by link, and the member list.
 *
 * For project screens only. A share guest sees neither the button nor the
 * faces: a link gives no view of the project's members. On a local instance
 * nobody else can be invited (MIN-1166): the button stays only where the
 * screen has a link to share, and disappears elsewhere.
 */
export function ProjectShareButton({
  projectId,
  linkShare,
  faces = true,
  className,
}: {
  projectId: string | null | undefined;
  /** The link-sharing gesture of the element on screen, for those who may use it. */
  linkShare?: ProjectLinkShare;
  /** False where the header already shows who is on this very element. */
  faces?: boolean;
  className?: string;
}) {
  const tc = useTranslations("Common");
  const tOnboarding = useTranslations("Onboarding");
  const guest = !!useShare();
  const usable = !!projectId && !guest;
  const present = useProjectPresence(usable && faces ? projectId : null);
  // Read even without faces: the share tutorial needs the member count.
  const { members, loading } = useMembersQuery(projectId ?? null, usable);
  const { canWrite } = useProjectCapabilities(projectId);
  const instanceCanInvite = useCanInvite();
  const canInvite = canWrite && instanceCanInvite;
  if (!projectId || guest) return null;
  if (!instanceCanInvite && !linkShare) return null;
  const open = () => openProjectSharePanel({ projectId, linkShare });

  return (
    <div className={cn("flex shrink-0 items-center gap-1.5", className)}>
      {faces && <ProjectPresenceFaces userIds={present} members={members} />}
      {/* One of the header's quiet icon buttons, placed just before its menu.
          Its tutorial (MIN-1105) is for someone who may invite, alone in the
          project so far. */}
      <FeatureTutorial
        id="share"
        enabled={canInvite && !loading && members.length === 1}
        align="end"
        action={{ label: tOnboarding("inviteCta"), run: open }}
      >
      <Tooltip disableHoverableContent>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={tc("share")}
            className="text-muted-foreground hover:text-foreground"
            onClick={open}
          >
            <HugeiconsIcon icon={Upload06Icon} className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{tc("share")}</TooltipContent>
      </Tooltip>
      </FeatureTutorial>
    </div>
  );
}
