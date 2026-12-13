"use client";

import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Whether a run's spending cap means anything here: it is a share of
 * minddy Cloud's monthly plan AI, so an instance without it (self-hosted)
 * has no cap to set (`routineRunBudgetUsd` returns null there). Unknown
 * reads as available.
 */
export function useRoutineSpendCapAvailable(): boolean {
  const managedAi = useOptionalRuntimeConfig()?.capabilities.managedAi;
  return !managedAi || managedAi.configured;
}
