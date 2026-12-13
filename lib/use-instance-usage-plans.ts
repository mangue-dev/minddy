"use client";

import { useQuery } from "@tanstack/react-query";
import type { InstanceUsagePlansState } from "@/lib/instance-usage-plans";

/**
 * The usage plans of a self-hosted instance (MIN-864), as the admin screens
 * read them: the Costs tab's list and plan filter, and the plan picker of an
 * account. One cache for all three.
 */
export const INSTANCE_USAGE_PLANS_QUERY_KEY = ["admin", "usage-plans"] as const;

export function useInstanceUsagePlans(enabled: boolean) {
  return useQuery({
    queryKey: INSTANCE_USAGE_PLANS_QUERY_KEY,
    queryFn: async (): Promise<InstanceUsagePlansState> => {
      const response = await fetch("/api/admin/usage-plans", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as InstanceUsagePlansState;
    },
    enabled,
    staleTime: 60 * 1000,
  });
}
