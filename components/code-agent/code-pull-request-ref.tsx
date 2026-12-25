"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";

/** The pull request a conversation is on, as its forge writes it, `#12` or `!12` (MIN-1132), or how many it has. */
export function CodePullRequestRef({ reference, count }: { reference: string | null; count: number }) {
  const t = useTranslations("CodeAgent");
  return (
    <span className="inline-flex items-baseline gap-1">
      <HugeiconsIcon icon={GitPullRequestIcon} className="size-3 shrink-0 self-center" aria-hidden />
      {count > 1 ? t("pullRequests", { count }) : <>{t("pullRequest")}{reference ? ` ${reference}` : null}</>}
    </span>
  );
}
