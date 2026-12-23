import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { StatusIndicator } from "@/components/issue-indicators";
import type { IssueStatus } from "@/lib/issue-constants";
import { cn } from "@/lib/utils";

/** A board column: its header, then the cards it is given. */
export function ColumnShell({ status, count, children, className }: { status: IssueStatus; count: number; children: ReactNode; className?: string }) {
  const tStatus = useTranslations("Status");
  return (
    <div className={cn("flex w-[290px] shrink-0 flex-col", className)}>
      <p className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold">
        <StatusIndicator status={status} />
        {tStatus(status)}
        <span className="text-xs font-normal text-muted-foreground">{count}</span>
      </p>
      <div className="flex flex-col gap-2 p-2 max-lg:px-0">{children}</div>
    </div>
  );
}
