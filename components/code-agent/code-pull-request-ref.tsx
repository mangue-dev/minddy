"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";

/** The pull request a conversation is on, as its forge writes it: `#12` or `!12` (MIN-1132). */
export function CodePullRequestRef({ reference }: { reference: string | null }) {
  const t = useTranslations("CodeAgent");
  return (
    <span className="inline-flex items-baseline gap-1">
      <HugeiconsIcon icon={GitPullRequestIcon} className="size-3 shrink-0 self-center" aria-hidden />
      {t("pullRequest")}{reference ? ` ${reference}` : null}
    </span>
  );
}
