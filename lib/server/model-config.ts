import "server-only";

import { isPlanLimitError } from "@/lib/server/plan-limit-error";

import { getAppConfigValues } from "@/lib/server/app-config";
import {
  aiModelFallback,
  getAiConfigField,
  legacyKeysOf,
  providerConfigKey,
  providerDefaultModelKey,
  roleModelKey,
  stripModelSuffix,
} from "@/lib/ai-model-config";
import type { AiTaskTier } from "@/lib/ai-router";
import {
  defaultInstanceAiProvider,
  INSTANCE_AI_PROVIDER_IDS,
  isInstanceAiProvider,
  savedModelReadsAsOpenRouter,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import { sharedAiProviders } from "@/lib/managed-services";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";
import {
  loadRecommendedModelValues,
  recommendedModelValues,
  type RecommendedModelValues,
} from "@/lib/server/recommended-models-remote";

/**
 * Resolving a model setting: the id the administrator chose for the key's
 * role (MIN-954), or the registry default. The dashboard no longer sets
 * OpenRouter routing shortcuts; a stored shortcut row is ignored. An id typed
 * with one (`…:nitro`) is still sent as is, and replayed bare when refused
 * (`withModelSuffixFallback`).
 *
 * Each role's model runs on a provider of the shared AI (MIN-852), stored
 * beside it (`providerConfigKey`: one for the three language-model tiers, one
 * each for embeddings and speech to text): a model saved without one is an
 * OpenRouter id when the instance has OpenRouter (an id of no provider it
 * has otherwise, ignored: MIN-1180), and a role left at its default takes the default provider
 * (`defaultInstanceAiProvider`) with that provider's default model. A role
 * whose provider was removed runs on the default provider instead, so a
 * removed provider never stops every AI feature; the AI tab says so.
 *
 * A role or provider default the administrator left empty takes the model
 * minddy Cloud recommends (MIN-1184, `recommended-models-remote.ts`) before
 * the registry fallback; a recommended role model only applies on the
 * provider the recommendation names for it (OpenRouter when it names none).
 */

export interface ResolvedModel {
  /** The id to send, in the namespace of `provider`. */
  model: string;
  /** The shared AI provider that runs it; OpenRouter for a role without a provider. */
  provider: InstanceAiProviderId;
  /** The chosen provider has no key: the role fell back to the default provider. */
  providerUnavailable?: true;
}

/**
 * The model of a setting. An absent or empty row falls to the `fallback` of
 * the registry (`lib/ai-model-config.ts`), which follows later product
 * changes, unlike a value fixed in the database.
 */
export async function resolveConfiguredModel(
  key: string,
  tier?: AiTaskTier | null,
): Promise<ResolvedModel> {
  const [cfg, recommended] = await Promise.all([
    getAppConfigValues(modelConfigKeys(key, tier)).catch(() => ({}) as Record<string, string | null>),
    loadRecommendedModelValues(),
  ]);
  return resolveFromValues(key, cfg, tier, sharedAiProviders(), recommended);
}

/**
 * The same resolution, on values ALREADY read with `modelConfigKeys(key)` —
 * for callers who load several keys at once (a flag and its model, for
 * example) and do not have to go through the database again.
 */
export function resolveFromValues(
  key: string,
  values: Record<string, string | null | undefined>,
  tier?: AiTaskTier | null,
  configured: readonly InstanceAiProviderId[] = sharedAiProviders(),
  recommended: RecommendedModelValues = recommendedModelValues(),
): ResolvedModel {
  // Every key runs its role's model (MIN-954), a text call type the model of
  // its task tier (MIN-1097): a task's own historical row is no longer read.
  // A row left empty still reads its retired rows, so an instance keeps the
  // model it ran.
  const roleKey = roleModelKey(key, tier);
  let model = firstValue(values, [roleKey, ...legacyKeysOf(roleKey)]);
  if (!getAiConfigField(providerConfigKey(roleKey))) {
    return { model: model || recommended[roleKey] || aiModelFallback(roleKey), provider: "openrouter" };
  }
  const stored = values[providerConfigKey(roleKey)]?.trim();
  const fallback = defaultInstanceAiProvider(configured, roleKey) ?? "openrouter";
  let provider: InstanceAiProviderId;
  if (isInstanceAiProvider(stored)) provider = stored;
  else if (model && savedModelReadsAsOpenRouter(configured)) provider = "openrouter";
  else {
    // A model saved without a provider is an OpenRouter id: on an instance
    // without OpenRouter it would reach a provider that does not know it
    // (MIN-1180). The role runs its default provider's model instead.
    provider = fallback;
    model = "";
  }
  let providerUnavailable = false;
  if (configured.length > 0 && (!configured.includes(provider) || !providerSupportsModelKey(provider, roleKey))) {
    provider = fallback;
    model = "";
    providerUnavailable = true;
  }
  const recommendedProvider = recommended[providerConfigKey(roleKey)] || "openrouter";
  if (!model && provider === recommendedProvider) model = recommended[roleKey] ?? "";
  if (!model && provider !== "openrouter") {
    const defaultKey = providerDefaultModelKey(provider, roleKey);
    if (defaultKey) {
      model = firstValue(values, [defaultKey, ...legacyKeysOf(defaultKey)]) ||
        recommended[defaultKey] ||
        aiModelFallback(defaultKey);
    }
  }
  return {
    model: model || aiModelFallback(roleKey),
    provider,
    ...(providerUnavailable ? { providerUnavailable: true as const } : {}),
  };
}

function firstValue(values: Record<string, string | null | undefined>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = values[key]?.trim();
    if (value) return value;
  }
  return "";
}

/** The keys to request from `getAppConfigValues` to resolve `key` in full. */
export function modelConfigKeys(key: string, tier?: AiTaskTier | null): string[] {
  const roleKey = roleModelKey(key, tier);
  const keys = [roleKey, ...legacyKeysOf(roleKey)];
  if (!getAiConfigField(providerConfigKey(roleKey))) return keys;
  keys.push(providerConfigKey(roleKey));
  for (const provider of INSTANCE_AI_PROVIDER_IDS) {
    const defaultKey = providerDefaultModelKey(provider, roleKey);
    if (defaultKey) keys.push(defaultKey, ...legacyKeysOf(defaultKey));
  }
  return keys;
}

/**
 * A refusal of the key itself (invalid key, no credit, key limit reached) does
 * not depend on the model: replaying it on the bare model only costs a second
 * refused request.
 */
async function refusesTheKey(response: Response): Promise<boolean> {
  if (response.status === 401 || response.status === 402) return true;
  if (response.status !== 403) return false;
  return /key limit/i.test(await response.clone().text().catch(() => ""));
}

/**
 * A `fetch` to OpenRouter that REPLAYS once on the bare model when the
 * request is refused and the model carried a routing shortcut.
 *
 * `request(model)` rebuilds the request for each attempt, so the caller never
 * copies a request body. The model that was used is returned too, so multi-round
 * loops (dictation) keep the model that worked instead of retrying the suffix and
 * paying two requests every turn.
 */
export async function fetchOpenRouterWithSuffixFallback(
  url: string,
  model: string,
  request: (model: string) => RequestInit,
  logPrefix: string,
  http: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<{ response: Response; model: string }> {
  const response = await http(url, request(model));
  const base = stripModelSuffix(model);
  if (response.ok || base === model || (await refusesTheKey(response))) return { response, model };
  console.warn(`${logPrefix} ${model} refused (${response.status}), retrying on ${base}`);
  return { response: await http(url, request(base)), model: base };
}

/**
 * Plays `run` on the suffixed model, and REPLAYS ONCE on the bare model if
 * the call fails.
 *
 * The fallback requested by MIN-263: a routing shortcut may not find any
 * provider (`:exacto` on a pattern that no verified provider serves), and
 * OpenRouter then responds 404 on the entire call. A comfort setting should
 * not turn off a feature — we fall back to the basic model.
 *
 * Replay never doubles a response already started: the refusal occurs at
 * the moment of the request, before the first token. And without a suffix, `run` * is only
 * called once — the fallback is not a generic retry.
 *
 * `ok` is for callers that don't REAR on failure but return a
 * value agreed (`forcedToolCall` returns `null`): without it, their failure passes
 * for a success and the fallback is not triggered.
 */
export async function withModelSuffixFallback<T>(
  model: string,
  run: (model: string) => Promise<T>,
  options?: { ok?: (value: T) => boolean; logPrefix?: string },
): Promise<T> {
  const base = stripModelSuffix(model);
  if (base === model) return run(model);

  const logPrefix = options?.logPrefix ?? "[model-suffix]";
  try {
    const result = await run(model);
    if (!options?.ok || options.ok(result)) return result;
    console.warn(`${logPrefix} ${model} failed, retrying on ${base}`);
  } catch (err) {
    // A budget refusal does not depend on the model: replaying it only costs
    // another refused request.
    if (isPlanLimitError(err)) throw err;
    console.warn(`${logPrefix} ${model} threw, retrying on ${base}:`, (err as Error).message);
  }
  return run(base);
}
