"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { useOptionalRuntimeConfig } from "./runtime-config-provider";

/** Mirrors `InstanceSetup` in `lib/server/instance-setup.ts`. */
export interface InstanceSetup {
  step: "pending" | "done" | null;
  needsTwoFactor: boolean;
}

const NO_INSTANCE_SETUP: InstanceSetup = { step: null, needsTwoFactor: false };

// Not "instance-setup": the persisted cache of an earlier release may hold
// that key with the step alone.
const INSTANCE_SETUP_KEY = "instance-setup-steps";
export const instanceSetupQueryKey = (userId: string | null) => [INSTANCE_SETUP_KEY, userId] as const;

/** Shows at once that the account turned on two-factor authentication. */
export function markTwoFactorEnabled(queryClient: QueryClient): void {
  queryClient.setQueriesData<InstanceSetup>(
    { queryKey: [INSTANCE_SETUP_KEY] },
    (current) => current && { ...current, needsTwoFactor: false },
  );
}

/**
 * Whether the onboarding offers this account the administrator's steps, from
 * `GET /api/me/instance-setup`: "Set up your instance" (MIN-1167), after
 * two-factor authentication where the instance requires it (MIN-1223). Never
 * asked on minddy Cloud, nor when `enabled` is false (a tour already closed):
 * `step` is then `null` at once. A failed read leaves the steps out rather
 * than hold the tour.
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
    queryFn: async (): Promise<InstanceSetup> => {
      const res = await fetch("/api/me/instance-setup", { cache: "no-store" });
      if (!res.ok) return NO_INSTANCE_SETUP;
      return { ...NO_INSTANCE_SETUP, ...((await res.json()) as Partial<InstanceSetup>) };
    },
  });

  /**
   * Closes the step for the whole instance. The answer is shown at once;
   * a failed write brings the step back on a later load.
   */
  const complete = useCallback(async () => {
    queryClient.setQueryData<InstanceSetup>(
      instanceSetupQueryKey(userId),
      (current) => ({ ...NO_INSTANCE_SETUP, ...current, step: "done" }),
    );
    const res = await fetch("/api/me/instance-setup", { method: "POST" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }, [queryClient, userId]);

  const { step, needsTwoFactor } = (asked && query.data) || NO_INSTANCE_SETUP;
  return {
    step,
    needsTwoFactor,
    loading: asked && query.isPending,
    complete,
  };
}
