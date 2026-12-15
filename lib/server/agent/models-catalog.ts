import "server-only";

import {
  getUserByok,
  getUserByokForProvider,
  resolveCatalogEndpoint,
  type UserByok,
} from "./model";
import {
  getBaselinePricing,
} from "./model-plan";
import { listOpenRouterIndex } from "./openrouter-index";
import { listOpenRouter, loadModels } from "./models-listing";
import {
  averageUsdPerMTok,
  modelCostMultiplier,
  type ModelPricing,
} from "@/lib/model-multiplier";
import type { AgentModelEntry, AgentModelsCatalog } from "@/lib/agent-models-catalog-types";
import { DEFAULT_RECOMMENDED_MODELS } from "@/lib/recommended-models";
import {
  normalizeBaseUrl,
  resolveProviderBaseUrl,
  DEFAULT_AGENT_PROVIDER,
  type AgentProviderId,
} from "@/lib/agent-providers";
import { SHARED_AI_PROVIDER, type AiProviderChoice, type ByokModelKey } from "@/lib/ai-surfaces";
import { isSharedAiEnabled, sharedAiProviders } from "@/lib/managed-services";
import {
  defaultInstanceAiProvider,
  openRouterModelId,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import { sharedPlatformKey } from "@/lib/server/platform-api-key";
import type {
  AdminCatalogCapability,
  ModelCatalogCapability,
} from "@/lib/model-catalog-capability";
import { providerSupportsModelCapability } from "@/lib/model-catalog-capability";
import { platformChoice, resolveByokFeatureDefaultModel } from "@/lib/server/model-defaults";

/**
 * Model catalogs (MIN-46): the provider serving Numo for an account (its BYOK,
 * or the OpenRouter platform key), served by `/api/assistant/models` to the
 * model picker, plus the BYOK settings and admin catalogs.
 *
 * We only return `{ id, name, multiplier? }` per model (+ the slug provider,
 * the configured account default and the plan cap): the picker reformats via
 * `formatModelName`, and Numo can explain the account configuration without
 * changing it. Process cache by `provider|baseUrl` (the list is identical
 * for all accounts of the same endpoint); on failure we serve the expired cache,
 * otherwise an empty list (free entry remains authorized downstream).
 *
 * The multiplier is NEVER hidden with the list: it is recalculated at
 * each call from the pricing baseline (Numo's admin model,
 * `PRICING_BASELINE_CONFIG_KEY`). Frozen in the cache, it would keep locating
 * models for an hour on the scale of a baseline the admin has since changed.
 */

export type { AgentModelEntry, AgentModelsCatalog };

const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; models: AgentModelEntry[] }>();

function byokCatalogCacheKey(
  userId: string,
  provider: AgentProviderId,
  baseUrl: string,
  credentialVersion: string,
  capability: AdminCatalogCapability,
): string {
  return `byok|${userId}|${provider}|${baseUrl}|${capability}|${credentialVersion}`;
}

/**
 * Kept here for `conversation-config.ts`, which validates a frozen Numo choice.
 */
export { getOpenRouterConversationModels } from "./models-listing";


/**
 * Locates each model on the baseline scale and resolves recommended models.
 * Without a calculable baseline, the picker displays no multiplier.
 *
 * Everything that comes out of here is recalculated on each call, never cached with
 * the list: the baseline like the advice are lines `app_config` that a
 * admin changes without deployment.
 */
async function withMultipliers(
  models: AgentModelEntry[],
  baseline: ModelPricing | null,
  provider: AgentProviderId = DEFAULT_AGENT_PROVIDER,
): Promise<Pick<AgentModelsCatalog, "models" | "recommended">> {
  const recommended = await resolveRecommended(models, provider === "openrouter");
  if (!baseline) return { models, recommended };
  return { models: await attachMultipliers(models, baseline, provider), recommended };
}

/**
 * Locates each model on the baseline scale, WITHOUT capping anything.
 *
 * The two gestures are separated because they do not respond to the same
 * question: the multiplier SAYS a cost, the ceiling REFUSES an expense. The
 * dashboard admin wants the first without the second — it chooses the models that
 * minddy pays for, so the cost scale there is exactly the useful information,
 * even though no plan applies to it.
 */
async function attachMultipliers(
  models: AgentModelEntry[],
  baseline: ModelPricing | null,
  /** The provider whose ids `models` carry: a native id is priced under `<provider>/<id>`. */
  provider: AgentProviderId = DEFAULT_AGENT_PROVIDER,
): Promise<AgentModelEntry[]> {
  if (!baseline) return models;
  const index = await listOpenRouterIndex();
  const pricing = new Map<string, ModelPricing | null>(
    index.map((m) => [m.id, m.pricing]),
  );
  return models.map((m) => {
    const multiplier = modelCostMultiplier(pricing.get(openRouterModelId(provider, m.id)), baseline);
    return multiplier == null ? m : { ...m, multiplier };
  });
}

/**
 * The advice, reduced to what THIS catalog really offers, and arranged FROM
 * CHEAPEST TO MOST EXPENSIVE.
 *
 * The order is calculated, not arranged by hand. This is the only one that remains true: OpenRouter's
 * prices move, and an order frozen in `app_config` the day it was written would end up announcing a cost scale that no longer exists. The
 * admin setting is therefore a SET - which models we recommend - not a
 * sequence.
 *
 * The criterion is the average entry/exit price, exactly that of the
 * multiplier displayed (`averageUsdPerMTok`): the list is sorted in
 * the order of the “×N” that we read opposite. Unknown price → at the end of the list, due to lack of
 * knowing where to put it.
 *
 * The intersection with the catalog is not a style precaution: on a
 * provider BYOK, the ids are native (`claude-sonnet-5`, not
 * `anthropic/claude-sonnet-5`) and no advice is right. The list comes out
 * then EMPTY, and the picker reopens on the entire catalog — the correct fallback: better
 * is worth too many models than a list of tips none of which can be launched.
 *
 */
async function resolveRecommended(
  models: AgentModelEntry[],
  useOpenRouterPricing: boolean,
): Promise<string[]> {
  // The product's list (MIN-954): the admin no longer rewrites it, and a
  // row saved before is ignored.
  const ids = DEFAULT_RECOMMENDED_MODELS;
  const available = new Set(models.map((m) => m.id));
  const applicable = ids.filter((id) => available.has(id));
  // A BYOK native provider has no reason to join OpenRouter to store
  // its own models. Without a common price grid, the explicit order of the
  // configuration is the only honest order available.
  if (!useOpenRouterPricing) return applicable;
  const index = await listOpenRouterIndex();
  const price = new Map(
    index.map(
      (m) => [m.id, m.pricing ? averageUsdPerMTok(m.pricing) : null] as const,
    ),
  );
  // Unknown price maps to `Infinity`, so it sorts last. `localeCompare` is the
  // second criterion: otherwise models at the same price would preserve an
  // `app_config` order that is not meant to carry any meaning.
  const cost = (id: string) => price.get(id) ?? Infinity;
  return applicable.sort((a, b) => cost(a) - cost(b) || a.localeCompare(b));
}

/**
 * The catalog Numo conversations choose from: the provider routed to Numo
 * (BYOK or the OpenRouter platform key), or one provider the picker chose
 * (MIN-826). Without BYOK or a managed service the catalog stays empty: even
 * OpenRouter's public index is a third-party call the instance did not
 * request. Never throws: on upstream failure it returns the expired cache if
 * one exists, otherwise an empty list.
 *
 * Multipliers and the plan cap apply in platform mode only. BYOK users pay
 * for their own tokens, so the picker does not restrict their model choices.
 */
export async function getAssistantModelsForUser(
  userId: string,
  /** This request's `getUserByok(userId, "assistant")`, when the caller already started it. */
  assistantByok?: Promise<UserByok | null>,
  providerChoice?: AiProviderChoice | null,
): Promise<AgentModelsCatalog> {
  const modelKey: ByokModelKey = "assistant_model";
  const byok = await (providerChoice === SHARED_AI_PROVIDER
    ? Promise.resolve(null)
    : providerChoice
      ? getUserByokForProvider(userId, providerChoice, { surface: "assistant" })
      : assistantByok ?? getUserByok(userId, "assistant"));
  let provider: AgentProviderId = DEFAULT_AGENT_PROVIDER;
  let baseUrl = resolveProviderBaseUrl(DEFAULT_AGENT_PROVIDER)!;
  let apiKey = "";
  let credentialVersion: string | null = null;
  let mode: "platform" | "byok" = "platform";
  let endpointConfigured = true;
  try {
    // A conversation's model runs on the provider of the language models
    // (MIN-852), so the shared AI lists that provider's models.
    const endpoint = resolveCatalogEndpoint(byok, byok ? undefined : (await platformChoice(modelKey)).provider);
    provider = endpoint.provider;
    baseUrl = normalizeBaseUrl(endpoint.baseUrl);
    apiKey = endpoint.apiKey;
    credentialVersion = endpoint.credentialVersion;
    mode = endpoint.mode;
  } catch {
    endpointConfigured = false;
  }

  const defaultModel =
    byok?.featureModels[modelKey]?.trim() ||
    (await resolveByokFeatureDefaultModel(provider, modelKey)) ||
    null;

  // The cost scale only speaks of minddy's quota: on a personal key the user
  // pays their own tokens, and a scale indexed on minddy's default says nothing
  // about that bill.
  const baseline = mode === "platform" ? await getBaselinePricing() : null;
  const header = { provider, defaultModel };

  if (!endpointConfigured) {
    return { ...header, models: [], recommended: [] };
  }

  const cacheKey =
    mode === "byok"
      ? credentialVersion
        ? byokCatalogCacheKey(
            userId,
            provider,
            baseUrl,
            credentialVersion,
            "text",
          )
        : null
      : `${provider}|${baseUrl}|text`;
  const hit = cacheKey ? cache.get(cacheKey) : undefined;
  if (hit && Date.now() - hit.at < TTL_MS) {
    return {
      ...header,
      ...(await withMultipliers(hit.models, baseline, provider)),
    };
  }
  try {
    const models = await loadModels(provider, baseUrl, apiKey);
    if (cacheKey) cache.set(cacheKey, { at: Date.now(), models });
    return {
      ...header,
      ...(await withMultipliers(models, baseline, provider)),
    };
  } catch {
    return {
      ...header,
      ...(await withMultipliers(hit?.models ?? [], baseline, provider)),
    };
  }
}

/** Capability-aware catalog for the active BYOK settings screen. */
export async function getActiveByokModelCatalog(
  userId: string,
  /** `decision` lists an OpenRouter key's decision models (MIN-980). */
  capability: AdminCatalogCapability,
  /** The credential whose models the settings list; the Numo route otherwise. */
  provider?: AgentProviderId,
): Promise<AgentModelsCatalog> {
  // A decision model rides on an OpenRouter key's text access.
  const keyCapability: ModelCatalogCapability = capability === "decision" ? "text" : capability;
  const byok = provider
    ? await getUserByokForProvider(userId, provider, { capability: keyCapability })
    : await getUserByok(userId, undefined, keyCapability);
  if (!byok) {
    return {
      provider: DEFAULT_AGENT_PROVIDER,
      defaultModel: null,
      models: [],
      recommended: [],
    };
  }
  const header = {
    provider: byok.provider,
    defaultModel: null,
    recommended: [] as string[],
  };
  if (capability === "decision" ? byok.provider !== "openrouter"
    : !providerSupportsModelCapability(byok.provider, capability)) {
    return { ...header, models: [] };
  }
  const cacheKey = byokCatalogCacheKey(
    userId,
    byok.provider,
    byok.baseUrl,
    byok.credentialVersion,
    capability,
  );
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS)
    return { ...header, models: hit.models };
  try {
    const models = await loadModels(
      byok.provider,
      byok.baseUrl,
      byok.apiKey,
      capability,
    );
    cache.set(cacheKey, { at: Date.now(), models });
    return { ...header, models };
  } catch {
    return { ...header, models: hit?.models ?? [] };
  }
}

/**
 * Catalog of the PLATFORM key (OpenRouter), for the admin dashboard.
 *
 * Unlike `getAssistantModelsForUser`, the watching admin's own BYOK is
 * ignored: the `app_config` models all run on the platform key, and an admin's
 * Anthropic catalog would write ids the runtime cannot use.
 *
 * The tool-calling filter is preserved for text settings: almost all admin
 * settings force a tool call and would break on a model that does not support
 * one. Transcription and embedding settings receive their own capability-
 * filtered catalogs from the same full OpenRouter index. Never throws.
 *
 * Text models are located on the Minddy conversational cost scale. Specialized
 * models use different pricing units, so they deliberately have no multiplier.
 * No ceiling or recommendations apply: this screen configures `app_config`
 * rather than choosing a model for a billed user run.
 */
export async function getAdminModelCatalog(
  capability: AdminCatalogCapability = "text",
  provider?: InstanceAiProviderId,
): Promise<AgentModelsCatalog> {
  const listed = provider ?? defaultInstanceAiProvider(sharedAiProviders()) ?? "openrouter";
  const models = await getPlatformModelCatalog(capability, listed);
  if (capability !== "text") {
    return {
      provider: listed,
      defaultModel: null,
      models,
    };
  }
  const baseline = await getBaselinePricing();
  return {
    provider: listed,
    defaultModel: null,
    models: await attachMultipliers(models, baseline, listed),
  };
}

/**
 * The models the shared AI can run on one provider (MIN-852), listed with
 * the instance's credential of that provider, the way an account's own key
 * of it lists them: OpenRouter by default. Empty when the shared AI does not
 * run on it, when the provider does not serve the capability, or when the
 * listing fails without a cache.
 */
export async function getPlatformModelCatalog(
  capability: AdminCatalogCapability = "text",
  provider: InstanceAiProviderId = "openrouter",
): Promise<AgentModelEntry[]> {
  if (!isSharedAiEnabled() || !sharedAiProviders().includes(provider)) return [];
  const credential = sharedPlatformKey(provider);
  const baseUrl = normalizeBaseUrl(credential?.baseUrl ?? resolveProviderBaseUrl(provider) ?? "");
  const apiKey = credential?.apiKey;
  // Decision models only exist on OpenRouter (MIN-980).
  if (provider !== "openrouter" && (!apiKey || !baseUrl || capability === "decision")) return [];
  if (capability !== "decision" && !providerSupportsModelCapability(provider, capability)) return [];

  const cacheKey = `platform|${provider}|${capability}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.models;

  try {
    const models = provider === "openrouter"
      ? await listOpenRouter(apiKey, capability)
      : await loadModels(provider, baseUrl, apiKey!, capability);
    cache.set(cacheKey, { at: Date.now(), models });
    return models;
  } catch {
    return hit?.models ?? [];
  }
}

/** Forgets the shared AI's catalog of a provider, after its key changed. */
export function clearPlatformModelCatalog(provider: InstanceAiProviderId): void {
  for (const key of cache.keys()) if (key.startsWith(`platform|${provider}|`)) cache.delete(key);
}
