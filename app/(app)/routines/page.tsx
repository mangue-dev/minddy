"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ListDetailSkeleton } from "@/components/route-skeletons";
import { resolveRef, routineHref } from "@/lib/app-urls";
import { useRoutinesQuery } from "@/lib/use-routines-query";

/**
 * Routines live in their project since MIN-1100. This route only forwards
 * the links written before (notifications, mentions, pushed banners, restored
 * tabs): `?routine=` opens the routine in its project, anything else goes Home.
 */
export default function RoutinesRedirect() {
  return (
    <Suspense fallback={<ListDetailSkeleton />}>
      <RoutinesRedirectInner />
    </Suspense>
  );
}

function RoutinesRedirectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ref = searchParams.get("routine");
  const action = searchParams.get("action");
  const { routines, loading } = useRoutinesQuery({ enabled: !!ref });

  useEffect(() => {
    if (ref && loading) return;
    const routine = resolveRef(ref, routines);
    if (!routine) {
      router.replace("/home");
      return;
    }
    const href = routineHref(routine.id, routine.project_id);
    router.replace(action === "edit" || action === "latest-run" ? `${href}&action=${action}` : href);
  }, [ref, loading, routines, action, router]);

  return <ListDetailSkeleton />;
}
