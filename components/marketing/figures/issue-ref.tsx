import { StatusIndicator } from "@/components/issue-indicators";
import type { IssueStatus } from "@/lib/issue-constants";
import { PROJECT_KEY } from "./figure-data";

/** An issue mentioned in a text (`components/mention-chip.tsx`), without its link or hover card. */
export function IssueRef({ number, status }: { number: number; status: IssueStatus }) {
  return (
    <span className="mx-0.5 inline-flex h-6 items-center gap-1.5 rounded-[6px] bg-[#e3efff] px-1.5 align-[-0.35em] text-[14px] font-medium whitespace-nowrap text-[#0051c7] dark:bg-[#16263d] dark:text-[#8dbcff]">
      <StatusIndicator status={status} className="size-4" />
      {PROJECT_KEY}-{number}
    </span>
  );
}
