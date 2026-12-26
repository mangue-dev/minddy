"use client";

import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "@/components/app-link";
import { formatCycleRange } from "@/components/cycle/cycle-header";
import { CYCLE_ICON } from "@/components/feature-icons";
import { isClosedStatus } from "@/lib/issue-constants";
import { CYCLE_VIEW_PATH } from "@/lib/mention-target";
import type { HomeSummaryIssue } from "@/lib/types";
import type { HomeWorkState } from "@/lib/use-home-work";

/** The current cycle beside the greeting: its dates and how far it is. Leaves when cycles are off. */
export function HomeCycleLine({ cycles, issues }: { cycles: HomeWorkState["cycles"]; issues: readonly HomeSummaryIssue[] }) {
  const t = useTranslations("Home");
  const format = useFormatter();
  const current = cycles?.enabled ? cycles.current : null;
  if (!current) return null;
  const done = issues.filter((issue) => isClosedStatus(issue.status)).length;
  return (
    <Link
      href={CYCLE_VIEW_PATH}
      data-testid="home-cycle"
      className="group flex min-h-6 min-w-0 items-center gap-1.5 text-md outline-none"
    >
      <HugeiconsIcon icon={CYCLE_ICON} aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="shrink-0 font-medium underline-offset-4 group-hover:underline group-focus-visible:underline">
        {formatCycleRange(format, current)}
      </span>
      {issues.length > 0 && (
        <span className="min-w-0 truncate text-muted-foreground">{t("cycleProgress", { done, total: issues.length })}</span>
      )}
    </Link>
  );
}
