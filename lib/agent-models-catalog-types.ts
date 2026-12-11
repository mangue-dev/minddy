/**
 * Shape of the model catalog the picker reads (MIN-46): built by
 * `lib/server/agent/models-catalog.ts`, served by the model routes and
 * consumed by `lib/use-agent-models-query.ts`. Types only, safe on the client.
 */
import type { ModelReasoning, ReasoningLevel } from "@/lib/agent-reasoning";
import type { AgentProviderId } from "@/lib/agent-providers";
import type { AiProviderChoice } from "@/lib/ai-surfaces";
import type { AiProviderOption } from "@/lib/ai-provider-options";

export interface AgentModelEntry {
  id: string;
  name: string;
  /**
   * The reasoning levels the model publishes (MIN-122). Absent outside
   * OpenRouter, which has a capability index the other endpoints lack: the
   * selector then falls back to the generic levels.
   */
  reasoning?: ModelReasoning | null;
  /**
   * Usage cost relative to the default minddy model (`lib/model-multiplier.ts`).
   * Absent when it means nothing: BYOK providers (prices unknown to us, paid by
   * the user anyway), models outside the OpenRouter catalog, or a free baseline.
   */
  multiplier?: number;
}

export interface AgentModelsCatalog {
  provider: AgentProviderId;
  /** Account model when it belongs to the active provider, otherwise null. */
  defaultModel: string | null;
  models: AgentModelEntry[];
  /**
   * Recommended ids in the admin's order, restricted to ids this catalog
   * contains (`lib/recommended-models.ts`). Absent in the admin catalog, where
   * `app_config` also holds transcription and embedding models that a list of
   * advice would hide.
   */
  recommended?: string[];
}

/** What the model routes send; every field but `models` may be missing. */
export interface AgentModelsResponse extends Partial<AgentModelsCatalog> {
  /** Instance default used by Numo when a conversation has no override. */
  defaultReasoning?: ReasoningLevel;
  /** The provider this catalog lists (`assistant` scope, MIN-826). */
  providerChoice?: AiProviderChoice | null;
  /** Numo's default provider for the account. */
  defaultProvider?: AiProviderChoice | null;
  /** Providers the account can choose for Numo. */
  providers?: AiProviderOption[];
  /** The instance sets this provider's Numo model and reasoning (MIN-954). */
  modelLocked?: boolean;
}
