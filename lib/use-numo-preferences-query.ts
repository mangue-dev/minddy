"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SHARED_AI_PROVIDER, type AiProviderChoice } from "./ai-surfaces";
import type { AiProviderOption } from "./ai-provider-options";
import type { ReasoningLevel } from "./agent-reasoning";
import { AI_TASK_TIERS, type AiTaskTier } from "./ai-router";
import { apiErrorCode, HttpResponseError } from "./backend-availability";
import { agentModelsQueryKey } from "./use-agent-models-query";
import { aiRoutesQueryKey } from "./use-ai-routes-query";

/** One task tier of the language model (MIN-1097). */
export type NumoTierPreference = {
  model: string | null;
  /** Null follows `application_reasoning_level`. */
  reasoning_level: ReasoningLevel | null;
  application_model: string | null;
  /** The level a null `reasoning_level` runs at; null until it loads. */
  application_reasoning_level: ReasoningLevel | null;
};

/**
 * The language model's account defaults: its provider (the Numo usage
 * route), and that provider's model and reasoning level for each task tier.
 * `default_model` and `reasoning_level` are the standard tier's.
 */
export type NumoPreferences = {
  /** Null on an instance without shared AI where no credential serves Numo yet. */
  provider: AiProviderChoice | null;
  default_model: string | null;
  /** Null follows the instance's reasoning level. */
  reasoning_level: ReasoningLevel | null;
  application_model: string | null;
  /** The instance sets Numo's model and reasoning on this provider (MIN-954). */
  model_locked: boolean;
  tiers: Record<AiTaskTier, NumoTierPreference>;
  providers: AiProviderOption[];
};
/** Without `tier`, the standard tier's choice; a provider change resets every tier. */
export type NumoPreferencesPatch = Pick<NumoPreferences, "default_model" | "reasoning_level"> & {
  provider: AiProviderChoice;
  tier?: AiTaskTier;
};

const EMPTY_TIER: NumoTierPreference = {
  model: null, reasoning_level: null, application_model: null, application_reasoning_level: null,
};
const EMPTY_TIERS = Object.fromEntries(AI_TASK_TIERS.map((tier) => [tier, EMPTY_TIER])) as Record<AiTaskTier, NumoTierPreference>;
export const numoPreferencesQueryKey = ["numo-preferences"] as const;

async function requestNumoPreferences(patch?: NumoPreferencesPatch): Promise<NumoPreferences> {
  const response = await fetch("/api/account/numo-preferences", {
    method: patch ? "PUT" : "GET", cache: "no-store",
    ...(patch ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) } : {}),
  });
  // A gateway or timeout page is not JSON: keep the HTTP status instead of a parse error.
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new HttpResponseError(body?.error ?? (patch ? "Could not save Numo preferences" : "Could not load Numo preferences"),
      response.status, apiErrorCode(body));
  }
  return normalizeNumoPreferences(body);
}

/**
 * Fills what an older shape lacks. The query cache is persisted, so a reload
 * can restore preferences saved before the task tiers existed (MIN-1097);
 * reading them as the current shape would crash the settings.
 */
export function normalizeNumoPreferences(body: Partial<NumoPreferences> & Pick<NumoPreferences, "provider">): NumoPreferences {
  const tiers = Object.fromEntries(AI_TASK_TIERS.map((tier) =>
    [tier, { ...EMPTY_TIER, ...body.tiers?.[tier] }])) as Record<AiTaskTier, NumoTierPreference>;
  return {
    default_model: null,
    application_model: null,
    providers: [],
    model_locked: false,
    reasoning_level: null,
    ...body,
    tiers,
  };
}
export const saveNumoPreferencesApi = (patch: NumoPreferencesPatch) => requestNumoPreferences(patch);
export const numoPreferencesQueryOptions = {
  queryKey: numoPreferencesQueryKey,
  queryFn: () => requestNumoPreferences(),
};
export function useNumoPreferencesQuery() {
  return useQuery({
    ...numoPreferencesQueryOptions,
    select: normalizeNumoPreferences,
  });
}

/**
 * Saves Numo's default provider, model and reasoning level optimistically: the settings show
 * the choice at once and roll back if the server refuses it.
 */
export function useSaveNumoPreferences(onError: (error: Error) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveNumoPreferencesApi,
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: numoPreferencesQueryKey });
      const stored = queryClient.getQueryData<NumoPreferences>(numoPreferencesQueryKey);
      const previous = stored ? normalizeNumoPreferences(stored) : undefined;
      if (previous) {
        const sameProvider = patch.provider === previous.provider;
        const tier = patch.tier ?? "standard";
        // A new provider's application defaults are unknown until the server answers.
        const tiers = sameProvider
          ? { ...previous.tiers, [tier]: { ...previous.tiers[tier], model: patch.default_model, reasoning_level: patch.reasoning_level } }
          : EMPTY_TIERS;
        queryClient.setQueryData<NumoPreferences>(numoPreferencesQueryKey, {
          ...previous,
          provider: patch.provider,
          tiers,
          default_model: tiers.standard.model,
          reasoning_level: tiers.standard.reasoning_level,
          application_model: sameProvider ? previous.application_model : null,
          model_locked: patch.provider === SHARED_AI_PROVIDER,
        });
      }
      return { previous };
    },
    onError: (error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(numoPreferencesQueryKey, context.previous);
      onError(error as Error);
    },
    onSuccess: (saved) => queryClient.setQueryData(numoPreferencesQueryKey, saved),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: agentModelsQueryKey }),
      queryClient.invalidateQueries({ queryKey: aiRoutesQueryKey }),
    ]),
  });
}
