"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { UserAvatar } from "@/components/user-avatar";
import { FIGURE_MEMBERS } from "@/components/marketing/figures/figure-world";
import { cn } from "@/lib/utils";
import { FigureStage } from "./figure-stage";
import { useTutorialSteps } from "./use-tutorial-steps";

/** An address of the demo world: data, not copy. */
const FIGURE_EMAIL = "tom.martin@example.com";

/**
 * Inviting from the Share panel (MIN-1105): an address typed in the invite
 * field, Invite pressed, and the teammate added to the member list.
 */
export function ShareFigure() {
  const tMembers = useTranslations("Members");
  const { step, replay, canReplay } = useTutorialSteps(3);
  const rows = step === 2 ? [FIGURE_MEMBERS.camille, FIGURE_MEMBERS.tom] : [FIGURE_MEMBERS.camille];

  return (
    <FigureStage canReplay={canReplay} onReplay={replay}>
      <div className="flex w-[17rem] flex-col gap-2 rounded-xl bg-background p-3 text-xs ring-1 ring-border">
        <span className="font-medium text-foreground">{tMembers("inviteCardTitle")}</span>
        <div className="flex items-center gap-1.5">
          <span className="min-w-0 flex-1 truncate rounded-md px-2 py-1 ring-1 ring-border">
            {step >= 1 ? (
              <span className="text-foreground">{FIGURE_EMAIL}</span>
            ) : (
              <span className="text-muted-foreground">{tMembers("inviteFieldLabel")}</span>
            )}
          </span>
          <span
            className={cn(
              "rounded-md px-2 py-1 transition-colors duration-300",
              step === 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            {tMembers("invite")}
          </span>
        </div>
        <span className="pt-1 text-muted-foreground">{tMembers("membersLabel")}</span>
        {rows.map((person) => (
          <motion.div
            key={person.user_id}
            initial={person === FIGURE_MEMBERS.tom ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex items-center gap-2"
          >
            <UserAvatar seed={person.avatar_seed} className="size-5" alt="" />
            <span className="min-w-0 flex-1 truncate text-foreground">{person.full_name}</span>
            <span className="text-muted-foreground">{tMembers("roleMember")}</span>
          </motion.div>
        ))}
      </div>
    </FigureStage>
  );
}
