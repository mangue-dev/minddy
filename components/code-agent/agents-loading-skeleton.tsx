import { AppContentHeader } from "@/components/app-content-header";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { SecondarySidebar } from "@/components/secondary-sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { CODE_COLUMN } from "./code-column";
import { cn } from "@/lib/utils";

/** The conversation rows of the Agents page while they load. */
export function AgentsListSkeleton() {
  return <RowsSkeleton rows={5} leading="avatar-sm" secondLine className="gap-5 px-2.5 pt-4" />;
}

/** The Agents page before its code or its projects arrive: its list, its empty header, and its composer. */
export function AgentsSkeleton() {
  return (
    <div className="flex h-full min-h-0">
      <SecondarySidebar hiddenOnMobile>
        {/* The workflows' tab. */}
        <div className="mt-2 mb-4 flex h-9 items-center gap-3 px-2.5 touch:h-11">
          <Skeleton className="size-6 shrink-0" />
          <Skeleton className="h-4 w-24" />
        </div>
        <AgentsListSkeleton />
      </SecondarySidebar>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppContentHeader />
        <div className="flex min-h-0 flex-1 flex-col justify-end"><AgentsComposerSkeleton /></div>
      </div>
    </div>
  );
}

export function AgentsComposerSkeleton() {
  return (
    <div className={cn(CODE_COLUMN, "pb-4")}>
      <RowsSkeleton rows={2} className="gap-3 py-2" />
    </div>
  );
}
