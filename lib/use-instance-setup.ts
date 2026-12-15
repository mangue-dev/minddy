"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { useOptionalRuntimeConfig } from "./runtime-config-provider";

export type InstanceSetupStep = "pending" | "done" | null;

export const instanceSetupQueryKey = (userId: string | null) => ["instance-setup", userId] as const;

/**
 * Whether the onboarding offers this account the "Set up your instance" step
 * (MIN-1167), from `GET /api/me/instance-setup`. Never asked on minddy Cloud,
 * nor when `enabled` is false (a tour already closed): `step` is then `null`
 * at once. A failed read leaves the step out rather than hold the tour.
 */
export function useInstanceSetup({ enabled = true }: { enabled?: boolean } = {}) {
  const { user } = useAuth();
  const config = useOptionalRuntimeConfig();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;
  const asked = enabled && !!userId && config?.edition === "self-hosted";
  const query = useQuery({
    queryKey: instanceSetupQueryKey(userId),
    enabled: asked,
    staleTime: 5 * 60_000,
    retry: 1,
    queryFn: async (): Promise<InstanceSetupStep> => {
      const res = await fetch("/api/me/instance-setup", { cache: "no-store" });
      if (!res.ok) return null;
      return ((await res.json()) as { step?: InstanceSetupStep }).step ?? null;
    },
  });

  /**
   * Closes the step for the whole instance. The answer is shown at once;
   * a failed write brings the step back on a later load.
   */
  const complete = useCallback(async () => {
    queryClient.setQueryData(instanceSetupQueryKey(userId), "done");
    const res = await fetch("/api/me/instance-setup", { method: "POST" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }, [queryClient, userId]);

  return {
    step: asked ? query.data ?? null : null,
    loading: asked && query.isPending,
    complete,
  };
}
