"use client";

import { useTranslations } from "next-intl";
import type { BuildActions } from "@/components/agent/build-actions";
import { BuildButton } from "@/components/agent/build-button";
import type { CommentFollowUp } from "@/lib/comment-follow-up";

/**
 * The new comments' Build (MIN-801, MIN-1206), above a ticket's comment
 * composer: shown only while people have commented since the ticket's MCP
 * agent last did. It hands their prompt to the agent, an app or the
 * clipboard, as the panel's Build does. It sits in the panel's fixed footer,
 * outside the scrolling thread, so it never covers a comment, and stays above
 * the composer on the mobile layout too (MIN-965).
 */
export function CommentFollowUpButton({
  followUp,
  actions,
}: {
  followUp: CommentFollowUp | null;
  /** The issue's Build, led by the new comments with no kind to pick. */
  actions: BuildActions;
}) {
  const t = useTranslations("IssueUI");
  if (!followUp) return null;
  return (
    <BuildButton
      actions={actions}
      variant="default"
      size="default"
      label={t("commentsBuild", { count: followUp.count })}
      className="w-full"
    />
  );
}
