import "server-only";

import {
  AI_MODEL_CONFIG_FIELDS,
  fieldTakesProvider,
  legacyKeysOf,
  providerConfigKey,
} from "@/lib/ai-model-config";
import {
  isInstanceAiProvider,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import { sharedAiProviders } from "@/lib/managed-services";
import { clearPlatformModelCatalog, getPlatformModelCatalog } from "@/lib/server/agent/models-catalog";
import { getAppConfigValues } from "@/lib/server/app-config";
import type { ModelCatalogCapability } from "@/lib/model-catalog-capability";

/**
 * What an instance AI provider gives access to once an administrator adds
 * it (MIN-852): the models it lists per role, and the roles still set on a
 * provider the instance no longer has. The key itself is checked before it
 * is stored (`lib/server/ai-provider-credential-input.ts`).
 */

const SUMMARY_CAPABILITIES = ["text", "embedding", "transcription"] as const satisfies readonly ModelCatalogCapability[];

/** How many example ids of each role the summary carries. */
const SAMPLE_SIZE = 5;

export interface InstanceAiProviderSummary {
  provider: InstanceAiProviderId;
  /** Models the key gives access to, per role: the count and a few ids. */
  models: Record<(typeof SUMMARY_CAPABILITIES)[number], { count: number; sample: string[] }>;
  /**
   * Roles set on a provider this instance does not have, by their provider
   * key (`llm_provider` for the language models): they run on the default
   * provider until that provider is added or another one chosen.
   */
  needsOtherKey: Array<{ key: string; provider: InstanceAiProviderId }>;
}

/** What the key just saved gives access to; read after the new value applies. */
export async function summarizeInstanceAiProvider(
  provider: InstanceAiProviderId,
): Promise<InstanceAiProviderSummary> {
  clearPlatformModelCatalog(provider);
  const catalogs = await Promise.all(
    SUMMARY_CAPABILITIES.map((capability) => getPlatformModelCatalog(capability, provider).catch(() => [])),
  );
  const models = Object.fromEntries(SUMMARY_CAPABILITIES.map((capability, index) => [capability, {
    count: catalogs[index]!.length,
    sample: catalogs[index]!.slice(0, SAMPLE_SIZE).map((entry) => entry.id),
  }])) as InstanceAiProviderSummary["models"];
  return { provider, models, needsOtherKey: await rolesOnMissingProviders() };
}

/** The roles whose provider this instance does not have, by provider key. */
export async function rolesOnMissingProviders(
  configured: readonly InstanceAiProviderId[] = sharedAiProviders(),
): Promise<Array<{ key: string; provider: InstanceAiProviderId }>> {
  const fields = AI_MODEL_CONFIG_FIELDS.filter(fieldTakesProvider);
  const keys = fields.flatMap((field) => [field.key, ...legacyKeysOf(field.key), providerConfigKey(field.key)]);
  const values = await getAppConfigValues([...new Set(keys)]);
  const missing = new Map<string, InstanceAiProviderId>();
  for (const field of fields) {
    const providerKey = providerConfigKey(field.key);
    if (missing.has(providerKey)) continue;
    const stored = values[providerKey]?.trim();
    const model = [field.key, ...legacyKeysOf(field.key)].some((key) => values[key]?.trim());
    // A model saved without a provider is an OpenRouter id; a role at its
    // default follows whichever provider is configured.
    const provider = isInstanceAiProvider(stored) ? stored : model ? "openrouter" : null;
    if (provider && !configured.includes(provider)) missing.set(providerKey, provider);
  }
  return [...missing].map(([key, provider]) => ({ key, provider }));
}
