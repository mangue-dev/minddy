import "server-only";

import {
  DEFAULT_AGENT_PROVIDER,
  getAgentProvider,
  resolveProviderBaseUrl,
  type AgentProviderId,
  type ProviderRequestProfile,
} from "@/lib/agent-providers";
import {
  MINDDY_CLOUD_PROVIDER,
  surfaceForModelKey,
  type AiProviderChoice,
  type AiSurface,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { aiModelFallback } from "@/lib/ai-model-config";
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
import { platformModel, resolveByokModel } from "@/lib/server/model-defaults";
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
  const chosenProvider = params.managedOnly ? MINDDY_CLOUD_PROVIDER : params.provider ?? null;
  const routing = routingOf(params.modelKey, params.routing);
  const [byok, rootModel] = await Promise.all([
    chosenProvider === MINDDY_CLOUD_PROVIDER
      ? Promise.resolve(null)
      : chosenProvider
        ? getUserByokForProvider(params.userId, chosenProvider, { surface, capability })
        : getUserByok(params.userId, surface, capability, params.modelKey),
    platformModel(params.modelKey, routing?.tier),
  ]);
  if (chosenProvider && chosenProvider !== MINDDY_CLOUD_PROVIDER &&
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
      platformDefault: rootModel,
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

  return withRouting(platformRuntime(
    params.catalogOnly ? sharedPlatformKey() : await resolvePlatformApiKey(params.userId),
    modelOverride || rootModel || aiModelFallback(params.modelKey, routing?.tier),
  ), routing);
}

function withRouting(runtime: ResolvedAiRuntime, routing: AiRouting | undefined): ResolvedAiRuntime {
  return routing ? { ...runtime, routing } : runtime;
}

/**
 * The managed OpenRouter runtime for a key already resolved: the one shape
 * every managed call uses, whether it comes from `resolveAiRuntime` or from a
 * caller that falls back to managed AI itself (`forcedToolCall`).
 */
export function platformRuntime(platformKey: PlatformApiKey | null, model: string): ResolvedAiRuntime {
  if (!platformKey) throw new ManagedAiUnavailableError();
  const baseUrl = resolveProviderBaseUrl(DEFAULT_AGENT_PROVIDER);
  if (!baseUrl) throw new Error("OpenRouter base URL not configured");
  return {
    ...platformKey,
    mode: "platform",
    provider: DEFAULT_AGENT_PROVIDER,
    baseUrl,
    model,
    requestProfile: getAgentProvider(DEFAULT_AGENT_PROVIDER)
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
  const [platformKey, rootModel] = await Promise.all([
    resolvePlatformApiKey(null),
    platformModel(modelKey, routing?.tier),
  ]);
  return withRouting(platformRuntime(platformKey, rootModel || aiModelFallback(modelKey, routing?.tier)), routing);
}
