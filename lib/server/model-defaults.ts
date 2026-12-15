import "server-only";

import type { AgentProviderId } from "@/lib/agent-providers";
import {
  byokFeatureDefaultModelKey,
  roleOfUsageKey,
  roleUsageKey,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { aiModelFallback, legacyKeysOf } from "@/lib/ai-model-config";
import {
  AUTO_DEFAULT_TIER,
  byokTierModelKey,
  defaultTierOfCallKey,
  isLlmCallKey,
  type AiTaskTier,
} from "@/lib/ai-router";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";
import { getAppConfigValues } from "@/lib/server/app-config";
import { modelConfigKeys, resolveFromValues, type ResolvedModel } from "@/lib/server/model-config";
import { openRouterModelId } from "@/lib/instance-ai-providers";
import { loadRecommendedModelValues } from "@/lib/server/recommended-models-remote";
import type { UserByok } from "@/lib/server/agent/model";

/**
 * Which model a call runs when nothing more specific names one: the platform
 * setting of its call type, a personal provider's preselected model, or the
 * account's own choice. This is the single place that resolves BYOK defaults;
 * the provider ids themselves are data in `AGENT_PROVIDERS`.
 */

/**
 * The provider and model the platform settings (`app_config`, then the code
 * fallback) give a call type on the shared AI (MIN-852).
 */
export async function platformChoice(modelKey: ByokModelKey, tier?: AiTaskTier | null): Promise<ResolvedModel> {
  const [values, recommended] = await Promise.all([
    getAppConfigValues(modelConfigKeys(modelKey, tier)),
    loadRecommendedModelValues(),
  ]);
  return resolveFromValues(modelKey, values, tier, undefined, recommended);
}

/**
 * The platform model of a call type as an OpenRouter id, for an account's
 * OpenRouter key that follows the instance's settings: a model of another
 * provider is listed by OpenRouter under `<provider>/<model>`.
 */
export async function platformModel(modelKey: ByokModelKey, tier?: AiTaskTier | null): Promise<string> {
  const choice = await platformChoice(modelKey, tier);
  return openRouterModelId(choice.provider, choice.model);
}

/**
 * The model preselected for a personal key of `provider` on a call type, or
 * `null` when the provider has none for it: an unsupported family, or a
 * generic endpoint, whose ids only the account knows.
 */
async function providerDefaultModel(
  provider: AgentProviderId,
  modelKey: ByokModelKey,
  tier?: AiTaskTier | null,
): Promise<string | null> {
  if (!providerSupportsModelKey(provider, modelKey)) return null;
  // One preselected model per provider and role (MIN-954); the language
  // model takes one per task tier (MIN-1097), which reads the provider's
  // former single default until an administrator sets it.
  const featureKey = isLlmCallKey(modelKey)
    ? byokTierModelKey(provider, tier ?? defaultTierOfCallKey(modelKey))
    : byokFeatureDefaultModelKey(provider, roleUsageKey(modelKey));
  const keys = [featureKey, ...legacyKeysOf(featureKey)];
  const [values, recommended] = await Promise.all([getAppConfigValues(keys), loadRecommendedModelValues()]);
  const configured = keys.map((key) => values[key]?.trim()).find(Boolean);
  // Then the model minddy Cloud recommends for this provider (MIN-1184).
  return configured || recommended[featureKey] || aiModelFallback(featureKey).trim() || null;
}

/**
 * Displayable default of a provider for a type of call, without reading a
 * user key; a text call type's for `tier`, or for its own tier. OpenRouter
 * follows the platform settings.
 */
export async function resolveByokFeatureDefaultModel(
  provider: AgentProviderId,
  modelKey: ByokModelKey,
  tier?: AiTaskTier | null,
): Promise<string | null> {
  return provider === "openrouter"
    ? platformModel(modelKey, tier)
    : providerDefaultModel(provider, modelKey, tier);
}

/**
 * The LLM an account chose for a provider and a task tier (MIN-1097), which
 * Numo and every text task of that tier follow. `null` keeps the provider's
 * default.
 */
async function accountLlmModel(userId: string, provider: AgentProviderId, tier: AiTaskTier): Promise<string | null> {
  // Loaded on demand: the preferences module imports `ai-runtime`, which
  // re-exports this module.
  const { getNumoDefaultModel } = await import("@/lib/server/assistant/model-preferences");
  // A failed read keeps the provider default, so a database error never blocks
  // the call; the log makes the ignored choice visible.
  const chosen = await getNumoDefaultModel(userId, provider, tier).catch((err: unknown) => {
    console.error("[ai-runtime] account model preference read failed, using the provider default:", (err as Error).message);
    return null;
  });
  return chosen?.trim() || null;
}

/**
 * The model of a call served by an account's own key, or `null` when none can
 * be named (a generic endpoint without a reliable id), which keeps the feature
 * on the managed allowance. In order: the conversation's override, the
 * account's choice for the call's role (the LLM is the one Numo runs on this
 * provider; embeddings and speech to text are the key's own), then the default
 * (OpenRouter takes the platform model of the same call type; native
 * providers their preselected one).
 */
export async function resolveByokModel(params: {
  userId: string;
  byok: Pick<UserByok, "provider" | "featureModels">;
  modelKey: ByokModelKey;
  tier?: AiTaskTier | null;
  modelOverride: string | null;
  /** Numo account defaults supersede legacy per-key assistant model settings. */
  applicationModelDefault?: boolean;
  /** The platform model of the call type, for OpenRouter keys. */
  platformDefault: string;
}): Promise<string | null> {
  const { byok, modelKey, tier } = params;
  const chosen = params.applicationModelDefault || params.modelOverride
    ? null
    : roleOfUsageKey(modelKey) === "llm"
      ? await accountLlmModel(params.userId, byok.provider, tier ?? AUTO_DEFAULT_TIER)
      : byok.featureModels[roleUsageKey(modelKey)]?.trim();
  return (
    params.modelOverride ||
    chosen ||
    (byok.provider === "openrouter"
      ? params.platformDefault
      : await providerDefaultModel(byok.provider, modelKey, tier)) ||
    null
  );
}
