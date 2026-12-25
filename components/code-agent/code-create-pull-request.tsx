"use client";

import { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";

/**
 * Where the Agents page's header takes the button below: the place of the
 * conversation's pull request, while it has none. Null everywhere else, so a
 * conversation read in the assistant or on an issue shows no button.
 */
export const CodePullRequestSlotContext = createContext<HTMLElement | null>(null);

/**
 * Asks the agent for a pull request (MIN-1319). The chat renders it, since
 * the message goes through its own send and shows in the thread at once; the
 * header only lends the place.
 */
export function CodeCreatePullRequest({ onSend }: { onSend: (message: string) => void }) {
  const t = useTranslations("CodeAgent");
  const slot = useContext(CodePullRequestSlotContext);
  if (!slot) return null;
  return createPortal(
    <Button type="button" variant="outline" size="sm" className="shrink-0"
      onClick={() => onSend(t("createPullRequestMessage"))}>
      <HugeiconsIcon icon={GitPullRequestIcon} aria-hidden className="size-4" />
      {t("createPullRequest")}
    </Button>,
    slot,
  );
}
