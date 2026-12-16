import "server-only";

import {
  getAgentProvider,
  resolveProviderBaseUrl,
  type AgentProviderId,
  type ProviderRequestProfile,
} from "@/lib/agent-providers";
import {
  roleOfUsageKey,
  SHARED_AI_PROVIDER,
  surfaceForModelKey,
  type AiProviderChoice,
  type AiSurface,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { aiModelFallback, stripModelSuffix } from "@/lib/ai-model-config";
import {
  defaultTierOfCallKey,
  isLlmCallKey,
  type AiRouting,
} from "@/lib/ai-router";
import { getUserByok, getUserByokForProvider } from "@/lib/server/agent/model";
import { ChosenProviderUnavailableError } from "@/lib/server/ai-provider-errors";
import {
  modelCatalogCapabilityForKey,
  providerSupportsModelKey,
} from "@/lib/model-catalog-capability";
import { assertAiAllowedInBackground } from "@/lib/server/ai-consent";
import { platformChoice, resolveByokModel } from "@/lib/server/model-defaults";
import {
  openRouterModelId,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";
import type { ResolvedModel } from "@/lib/server/model-config";
import { sharedAiRoles, sharedAiSource } from "@/lib/managed-services";
import {
  resolvePlatformApiKey,
  sharedPlatformKey,
  type PlatformApiKey,
} from "@/lib/server/platform-api-key";

/*
 * The runtime is split by concern; these re-exports keep the historical entry
 * point for callers that import everything from here.
 */
export { fetchAiChat } from "@/lib/server/ai-chat-fetch";
export {
  handleManagedKeyRejection,
  resolvePlatformApiKey,
  type PlatformApiKey,
} from "@/lib/server/platform-api-key";

export type AiKeyMode = "platform" | "byok";

/** No platform fallback outside AI service explicitly operated by minddy. */
export class ManagedAiUnavailableError extends Error {
  constructor() {
    super(
      "Managed AI is not configured. Configure BYOK or enable MINDDY_MANAGED_AI.",
    );
    this.name = "ManagedAiUnavailableError";
  }
}

/** Everything an AI caller needs to know, solved in one place. */
export interface ResolvedAiRuntime {
  apiKey: string;
  mode: AiKeyMode;
  provider: AgentProviderId;
  baseUrl: string;
  model: string;
  requestProfile: ProviderRequestProfile;
  /**
   * Set when `apiKey` is a per-account Minddy Cloud key (MIN-761): the billed
   * account, or `"public"` for the anonymous surfaces' key.
   */
  managedKeyOwner?: string;
  /**
   * The task tier of a text call and how it was decided (MIN-1097), for the
   * ledger. Absent on embeddings and speech to text.
   */
  routing?: AiRouting;
  /**
   * The role's built-in model, set when the shared AI runs another model on
   * OpenRouter. `fetchAiChat` replays a call on it once when OpenRouter no
   * longer serves the configured model (a withdrawn `:free` variant, a
   * retired id: MIN-1193), so one stale setting does not stop every Numo
   * feature. Never set on an account's own key, which keeps the model its
   * owner chose.
   */
  fallbackModel?: string;
}

/**
 * The routing of a call (MIN-1097): the tier the router classified, or the
 * call type's own. `undefined` for a call that is not text.
 */
function routingOf(modelKey: ByokModelKey, routing?: AiRouting | null): AiRouting | undefined {
  if (!isLlmCallKey(modelKey)) return undefined;
  return routing ?? { tier: defaultTierOfCallKey(modelKey), routedBy: "task" };
}

/**
 * Resolves provider + key + model for a call attributed to a user. A surface
 * unchecked falls entirely on Minddy. OpenRouter BYOK takes over the model
 * platform of the same type; native providers first take the choice of
 * account, then the default admin/provider.
 */
export async function resolveAiRuntime(params: {
  userId: string;
  modelKey: ByokModelKey;
  /** To be specified only if a call belongs to a surface other than its model (feedback voice). */
  surface?: AiSurface;
  /** A conversation choice, frozen by the caller before the turn is admitted. */
  modelOverride?: string | null;
  /**
   * A provider chosen explicitly (a Numo conversation, MIN-826) instead of the
   * usage's route: `minddy` for Minddy Cloud, or one of the account's
   * credentials. A credential that no longer serves raises
   * `ChosenProviderUnavailableError` rather than silently paying elsewhere.
   */
  provider?: AiProviderChoice | null;
  /** Public documentation help always uses the account's managed allowance. */
  managedOnly?: boolean;
  /** Numo account defaults supersede legacy per-key assistant model settings. */
  applicationModelDefault?: boolean;
  /**
   * The runtime only validates a choice or lists models, and never pays for a
   * call: on Minddy Cloud no account key is issued for it, and its platform key
   * is the shared one, which only reads the catalog (MIN-761).
   */
  catalogOnly?: boolean;
  /**
   * The tier the Auto router classified this request into (MIN-1097). Absent,
   * a text call runs its call type's own tier (`lib/ai-router.ts`).
   */
  routing?: AiRouting | null;
}): Promise<ResolvedAiRuntime> {
  // A cron job runs no AI for an account that declined it in the mobile app
  // (MIN-907); listing models sends no content.
  if (!params.catalogOnly) await assertAiAllowedInBackground(params.userId);
  const surface = params.surface ?? surfaceForModelKey(params.modelKey);
  const modelOverride = params.modelOverride?.trim() || null;
  const capability = modelCatalogCapabilityForKey(params.modelKey);
  const chosenProvider = params.managedOnly ? SHARED_AI_PROVIDER : params.provider ?? null;
  const routing = routingOf(params.modelKey, params.routing);
  const [byok, rootChoice] = await Promise.all([
    chosenProvider === SHARED_AI_PROVIDER
      ? Promise.resolve(null)
      : chosenProvider
        ? getUserByokForProvider(params.userId, chosenProvider, { surface, capability })
        : getUserByok(params.userId, surface, capability, params.modelKey),
    platformChoice(params.modelKey, routing?.tier),
  ]);
  if (chosenProvider && chosenProvider !== SHARED_AI_PROVIDER &&
    (!byok || !providerSupportsModelKey(byok.provider, params.modelKey))) {
    throw new ChosenProviderUnavailableError(chosenProvider);
  }

  if (byok && providerSupportsModelKey(byok.provider, params.modelKey)) {
    const model = await resolveByokModel({
      userId: params.userId,
      byok,
      modelKey: params.modelKey,
      tier: routing?.tier,
      modelOverride,
      applicationModelDefault: params.applicationModelDefault,
      platformDefault: openRouterModelId(rootChoice.provider, rootChoice.model),
    });
    // A generic endpoint without a reliable model cannot receive an id
    // OpenRouter at random: we keep the feature on the quota until the choice.
    if (model) {
      return {
        apiKey: byok.apiKey,
        mode: "byok",
        provider: byok.provider,
        baseUrl: byok.baseUrl,
        model,
        requestProfile: getAgentProvider(byok.provider)?.requestProfile ?? {
          outputTokenField: "max_tokens",
        },
        ...(routing ? { routing } : {}),
      };
    }
  }

  // An instance AI whose providers do not run this role (embeddings or speech
  // to text on Anthropic alone, MIN-1182) has nothing to call: refuse before
  // any request rather than send it to a provider without a key.
  if (sharedAiSource() === "instance" && !sharedAiRoles().includes(roleOfUsageKey(params.modelKey))) {
    throw new ManagedAiUnavailableError();
  }
  const choice = sharedChoice(rootChoice, modelOverride, params.modelKey, routing?.tier);
  return withFallback(withRouting(platformRuntime(
    params.catalogOnly
      ? sharedPlatformKey(choice.provider)
      : await resolvePlatformApiKey(params.userId, choice.provider),
    choice.model,
    choice.provider,
  ), routing), modelOverride ? null : aiModelFallback(params.modelKey, routing?.tier));
}

/**
 * The provider and model a shared-AI call runs (MIN-852): the role's choice,
 * or a conversation's model, which comes from the catalog of the role's
 * provider and therefore runs on it.
 */
function sharedChoice(
  root: ResolvedModel,
  modelOverride: string | null,
  modelKey: ByokModelKey,
  tier: AiRouting["tier"] | undefined,
): { provider: InstanceAiProviderId; model: string } {
  if (modelOverride) return { provider: root.provider, model: modelOverride };
  if (root.providerUnavailable) {
    console.warn(`[ai-runtime] ${modelKey}: its provider has no key, running on ${root.provider}`);
  }
  return { provider: root.provider, model: root.model || aiModelFallback(modelKey, tier) };
}

function withRouting(runtime: ResolvedAiRuntime, routing: AiRouting | undefined): ResolvedAiRuntime {
  return routing ? { ...runtime, routing } : runtime;
}

/**
 * Adds the role's built-in model as the replay target of a model OpenRouter
 * no longer serves (MIN-1193). Only on OpenRouter: the registry defaults are
 * OpenRouter ids, which another provider would not know. A conversation's
 * own model (`modelOverride`) gets none: its user chose it.
 */
export function withFallback(runtime: ResolvedAiRuntime, fallback: string | null): ResolvedAiRuntime {
  if (!fallback || runtime.provider !== "openrouter") return runtime;
  if (stripModelSuffix(runtime.model) === fallback) return runtime;
  return { ...runtime, fallbackModel: fallback };
}

/**
 * The shared-AI runtime for a key already resolved: the one shape every
 * managed call uses, whether it comes from `resolveAiRuntime` or from a
 * caller that falls back to managed AI itself (`forcedToolCall`). The
 * provider is OpenRouter unless the instance AI runs the call elsewhere
 * (MIN-852); its URL and request profile come from the provider registry.
 */
export function platformRuntime(
  platformKey: PlatformApiKey | null,
  model: string,
  provider: InstanceAiProviderId = "openrouter",
): ResolvedAiRuntime {
  if (!platformKey) throw new ManagedAiUnavailableError();
  // The same endpoint an account's key of that provider calls.
  const baseUrl = platformKey.baseUrl ?? resolveProviderBaseUrl(provider);
  if (!baseUrl) throw new Error(`${provider} base URL not configured`);
  return {
    apiKey: platformKey.apiKey,
    ...(platformKey.managedKeyOwner ? { managedKeyOwner: platformKey.managedKeyOwner } : {}),
    mode: "platform",
    provider,
    baseUrl,
    model,
    requestProfile: getAgentProvider(provider)
      ?.requestProfile ?? {
      outputTokenField: "max_completion_tokens",
    },
  };
}

/**
 * Runtime of a managed call that bills no account (a public board without a
 * resolvable owner): the platform model on the public key, never on an
 * account's key.
 */
export async function resolveUnbilledAiRuntime(modelKey: ByokModelKey): Promise<ResolvedAiRuntime> {
  const routing = routingOf(modelKey);
  const choice = sharedChoice(await platformChoice(modelKey, routing?.tier), null, modelKey, routing?.tier);
  const platformKey = await resolvePlatformApiKey(null, choice.provider);
  return withFallback(
    withRouting(platformRuntime(platformKey, choice.model, choice.provider), routing),
    aiModelFallback(modelKey, routing?.tier),
  );
}
