"use client";

import { useQuery } from "@tanstack/react-query";
import { DEFAULT_AGENT_PROVIDER } from "@/lib/agent-providers";
import { catalogModelReasoning } from "@/lib/model-reasoning-rules";
import type { AiProviderChoice } from "@/lib/ai-surfaces";
import type { AgentModelEntry, AgentModelsResponse } from "@/lib/agent-models-catalog-types";
import { reasoningLevelsFor, type ReasoningLevel } from "@/lib/agent-reasoning";
import type { AdminCatalogCapability } from "@/lib/model-catalog-capability";
import { fetchSeeded } from "@/lib/server-seed";

/**
 * Model catalog for the picker (MIN-46). The query key is invalidated when a
 * BYOK credential changes (byok-connect-panel), refreshing provider and list.
 *
 * Three scopes:
 * - `assistant` → `/api/assistant/models`, the provider serving Numo (BYOK or
 *   the platform key) and its reasoning default;
 * - `byok` → `/api/account/byok-models`, the active BYOK provider filtered by
 *   runtime capability for account settings;
 * - `platform` → `/api/admin/models-catalog`, the instance's shared key
 * (OpenRouter, or the provider passed: MIN-852) filtered by the requested
 * runtime capability for the config admin (MIN-90).
 * The admin's BYOK has nothing to do there: `app_config` runs on the platform;
 */

export type AgentModelsScope = "assistant" | "byok" | "platform";

const SCOPE_ENDPOINTS: Record<AgentModelsScope, string> = {
  assistant: "/api/assistant/models",
  byok: "/api/account/byok-models",
  platform: "/api/admin/models-catalog",
};

/** A model of the picker catalog (see `AgentModelEntry`). */
export type AgentModel = AgentModelEntry;

export const agentModelsQueryKey = ["agent-models"] as const;

type AgentModelsResult = Required<Pick<AgentModelsResponse, "provider" | "defaultModel" | "models" | "recommended">> &
  Omit<AgentModelsResponse, "provider" | "defaultModel" | "models" | "recommended">;

export async function fetchAgentModels(
  scope: AgentModelsScope,
  capability: AdminCatalogCapability,
  provider?: AiProviderChoice | null,
): Promise<AgentModelsResult> {
  const empty = {
    provider: DEFAULT_AGENT_PROVIDER,
    defaultModel: null,
    models: [],
    recommended: [],
    defaultReasoning: undefined,
  };
  const params = new URLSearchParams();
  if (scope === "platform" || scope === "byok") params.set("capability", capability);
  // The platform scope lists one of the instance's shared providers (MIN-852).
  if (provider) params.set("provider", provider);
  const endpoint = params.size > 0
    ? `${SCOPE_ENDPOINTS[scope]}?${params.toString()}`
    : SCOPE_ENDPOINTS[scope];
  const res = await fetchSeeded(endpoint);
  if (!res.ok) return empty;
  const data = (await res.json()) as AgentModelsResponse;
  return {
    provider: data.provider ?? DEFAULT_AGENT_PROVIDER,
    defaultModel: data.defaultModel ?? null,
    models: data.models ?? [],
    recommended: data.recommended ?? [],
    defaultReasoning: data.defaultReasoning,
    providerChoice: data.providerChoice ?? null,
    defaultProvider: data.defaultProvider ?? null,
    providers: data.providers ?? [],
    modelLocked: data.modelLocked ?? false,
  };
}

export function useAgentModelsQuery(
  scope: AgentModelsScope,
  capability: AdminCatalogCapability = "text",
  /** One provider's catalog instead of the usage's route (MIN-826). */
  provider?: AiProviderChoice | null,
) {
  const { data, isPending } = useQuery({
    // One scope = one catalog: two scopes never share a cache entry.
    queryKey: [...agentModelsQueryKey, scope, capability, provider ?? "route"],
    queryFn: () => fetchAgentModels(scope, capability, provider),
    staleTime: 60 * 1000,
  });
  return {
    provider: data?.provider ?? DEFAULT_AGENT_PROVIDER,
    defaultModel: data?.defaultModel ?? null,
    models: data?.models ?? [],
    recommended: data?.recommended ?? [],
    defaultReasoning: data?.defaultReasoning,
    providerChoice: data?.providerChoice ?? null,
    defaultProvider: data?.defaultProvider ?? null,
    providers: data?.providers ?? [],
    modelLocked: data?.modelLocked ?? false,
    loading: isPending,
  };
}

/**
 * The reasoning levels of the model THAT WILL TURN — the one that the composer
 * displays, that is to say the chosen override or, failing that, the default of the account.
 *
 * The selector cannot deduce them alone: it only knows its value, not the
 * model. And it is the actual model that is needed, not the override: letting
 * the "default model" field display the generic levels would hide the
 * `xhigh` of the model which will actually work.
 *
 * The catalog comes from the `useAgentModelsQuery` cache (same key, no
 * queries). Unknown model or catalog not yet arrived → generic
 * levels, while the list responds.
 */
export function useReasoningLevelsFor(
  modelId: string | null | undefined,
  scope: AgentModelsScope,
  providerChoice?: AiProviderChoice | null,
): ReasoningLevel[] {
  const { models, provider } = useAgentModelsQuery(scope, "text", providerChoice);
  const entry = modelId ? models.find((m) => m.id === modelId) : undefined;
  return reasoningLevelsFor(catalogModelReasoning(provider, modelId, entry));
}
