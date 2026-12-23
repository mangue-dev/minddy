"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { BoardSkeleton, DatabaseSkeleton, PageDocumentSkeleton } from "@/components/route-skeletons";
import { setPendingBoardTab, usePendingBoardTab } from "@/lib/public-board-pending";
import type { PublicSiteTab } from "@/lib/feedback/types";

/**
 * The content area of a public surface (MIN-1060). When a visitor chooses
 * another tab of the collaboration board, it shows that tab's skeleton at
 * once, as the application does on a navigation, instead of keeping the page
 * being left on screen until the next one answers.
 */
export function PublicBoardContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pending = usePendingBoardTab();
  const leaving = pending !== null && pending.from === pathname && pending.href !== pathname;

  // The address moved: the chosen page is there, or the visitor went elsewhere.
  useEffect(() => {
    if (pending && pending.from !== pathname) setPendingBoardTab(null);
  }, [pending, pathname]);
  // A visitor who comes back with the browser's buttons finds the page, not a skeleton.
  useEffect(() => () => setPendingBoardTab(null), []);

  if (!leaving) return <>{children}</>;
  return (
    <div aria-busy className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <TabSkeleton kind={pending.kind} />
    </div>
  );
}

function TabSkeleton({ kind }: { kind: PublicSiteTab["kind"] }) {
  if (kind === "view") return <BoardSkeleton />;
  if (kind === "database") return <DatabaseSkeleton panel />;
  if (kind === "page") return <PageDocumentSkeleton panel />;
  // The feedback board (app/f/[token]/feedback-board-client.tsx): the search
  // row and the posts with their vote, then the call to action on the side.
  return (
    <div aria-hidden className="mx-auto flex w-full max-w-5xl gap-8 px-4 pb-16 pt-4 desktop:px-6">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <Skeleton className="h-9 w-full rounded-full desktop:hidden" />
        <div className="flex h-9 items-center justify-between border-b border-border-subtle pb-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-36" />
        </div>
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex gap-4 py-4">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <Skeleton className="h-5 w-3/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-6 w-44 rounded-full" />
            </div>
            <Skeleton className="h-8 w-16 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
      <div className="hidden w-64 shrink-0 desktop:block">
        <Skeleton className="h-9 w-full rounded-full" />
      </div>
    </div>
  );
}
