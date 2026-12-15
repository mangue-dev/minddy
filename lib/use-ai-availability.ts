"use client";

import { useCallback, useContext } from "react";
import { QueryClient, QueryClientContext, useQuery } from "@tanstack/react-query";
import { fetchAiKeysApi } from "@/lib/agent-keys-api";
import type { AiModelRole, AiSurface } from "@/lib/ai-surfaces";
import {
  accountSharedAi,
  aiAvailabilitySource,
  isAiRoleAvailable,
  isAiSurfaceAvailable,
} from "@/lib/ai-surface-availability";
import { useAuthOptional } from "@/lib/auth-context";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { aiKeysQueryKey } from "@/lib/use-ai-keys-query";
import { sharedAiFromCapabilities, sharedAiRolesFromCapabilities } from "@/lib/shared-ai";

/**
 * Stand-in client for trees without a QueryClientProvider (public surfaces).
 * Its only query is disabled there, so it never fetches anything.
 */
const INERT_QUERY_CLIENT = new QueryClient();
const NO_KEYS: never[] = [];

/**
 * Whether the current account has AI (MIN-851), from the capabilities the
 * app already loaded: the plan's managed AI on minddy Cloud, or the instance
 * AI of a self-hosted instance (MIN-860), serves every account; elsewhere each
 * account needs its own validated key, routed to the surface it uses. Without AI, AI features are hidden, not greyed out.
 *
 * On a self-hosted instance the keys response also says whether the instance
 * AI serves this account: a usage plan without access removes it (MIN-864),
 * so the keys are read there too, and the account then counts its own keys only.
 *
 * `loading` stays true while the keys load: callers keep their AI controls
 * out until it settles rather than flash them. A tree without the app's
 * providers (a public form or page) has no account, hence no AI.
 */
export function useAiAvailability() {
  const config = useOptionalRuntimeConfig();
  const auth = useAuthOptional();
  const queryClient = useContext(QueryClientContext);
  const offeredSharedAi = sharedAiFromCapabilities(config?.capabilities);
  const readKeys = offeredSharedAi !== "cloud_plan" && Boolean(auth?.user) && Boolean(queryClient);
  // The same cache entry as `useAiKeysQuery`, which Settings → AI refreshes.
  const keysQuery = useQuery(
    { queryKey: aiKeysQueryKey, queryFn: fetchAiKeysApi, enabled: readKeys },
    queryClient ?? INERT_QUERY_CLIENT,
  );
  // The capabilities come with the page; an instance AI an administrator
  // connected since (in the onboarding, MIN-1167) shows in the keys response,
  // which says whether a shared AI serves the account.
  const instanceAiSince = offeredSharedAi === null && config?.edition === "self-hosted" &&
    keysQuery.data?.shared_ai === true;
  const sharedAi = accountSharedAi(instanceAiSince ? "instance" : offeredSharedAi, keysQuery.data?.shared_ai);
  const managedAi = sharedAi !== null;
  // The roles the shared AI runs (MIN-1182): the keys response is current, the
  // capabilities stand in until it arrives. Unknown means every role.
  const sharedRoles = sharedAi === "cloud_plan"
    ? undefined
    : keysQuery.data?.shared_ai_roles ?? sharedAiRolesFromCapabilities(config?.capabilities);
  const keys = keysQuery.data?.keys ?? NO_KEYS;
  const loading = offeredSharedAi !== "cloud_plan" &&
    (Boolean(auth?.loading) || (readKeys && keysQuery.isPending));
  const serves = useCallback(
    (surface: AiSurface) => isAiSurfaceAvailable(managedAi, keys, surface),
    [managedAi, keys],
  );
  const runs = useCallback(
    (role: AiModelRole) => isAiRoleAvailable(managedAi, keys, role, sharedRoles),
    [managedAi, keys, sharedRoles],
  );
  return { source: aiAvailabilitySource(sharedAi, keys), loading, serves, runs };
}

/**
 * Whether to show the controls of an AI feature that runs this model role:
 * settled, and the account's AI runs it. False while it loads, so no control
 * flashes in and out.
 */
export function useAiRoleAvailable(role: AiModelRole): boolean {
  const { loading, runs } = useAiAvailability();
  return !loading && runs(role);
}

/**
 * Whether any AI serves the account, whatever the role: settled, and a shared
 * AI or a validated key of its own. False while it loads. What speaks of AI
 * in general, such as the mobile app's consent (MIN-907), shows only then.
 */
export function useAnyAiAvailable(): boolean {
  const { loading, source } = useAiAvailability();
  return !loading && source !== "none";
}

/** Numo and every text feature (Smart Fill, promotion, routines) run on the LLM. */
export function useNumoAvailable(): boolean {
  return useAiRoleAvailable("llm");
}

/** Dictation needs speech to text. */
export function useDictationAvailable(): boolean {
  return useAiRoleAvailable("transcription");
}

/**
 * Search by meaning (related issues, semantic results in pickers, mentions
 * and the palette) needs an embedding model (MIN-1182).
 */
export function useSemanticSearchAvailable(): boolean {
  return useAiRoleAvailable("embedding");
}
