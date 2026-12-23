import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitBranchIcon, GitMergeIcon, GitPullRequestClosedIcon, GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { StatusIndicator } from "@/components/issue-indicators";
import { cn } from "@/lib/utils";

/** The table of `forgeWorkStatus` (lib/forge-work-status.ts), in the order an issue meets it. */
const RULES = [
  { event: "branch", icon: GitBranchIcon, status: "in_progress" },
  { event: "opened", icon: GitPullRequestIcon, status: "in_review" },
  { event: "merged", icon: GitMergeIcon, status: "done" },
  { event: "closed", icon: GitPullRequestClosedIcon, status: "todo" },
] as const;

/** What happens in the repository, and the status the issue then takes. */
export function StatusRules({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tStatus = useTranslations("Status");
  return (
    <dl className={cn("divide-y divide-border rounded-[24px] bg-background px-5 text-foreground lg:rounded-[32px] lg:px-8", className)}>
      {RULES.map(({ event, icon, status }) => (
        <div key={event} className="flex grow flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:py-[22px]">
          <dt className="flex items-center gap-3 text-base font-medium lg:text-[17px]">
            <HugeiconsIcon icon={icon} className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            {t(`status_${event}`)}
          </dt>
          <dd className="flex shrink-0 items-center gap-2 text-base font-medium max-sm:pl-8 lg:text-[17px]">
            <StatusIndicator status={status} className="size-[19px]" />
            {tStatus(status)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
