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
  byokFeatureDefaultModelKey,
  roleOfUsageKey,
  roleUsageKey,
  surfaceForModelKey,
  type AiProviderChoice,
  type AiSurface,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { aiModelFallback, legacyKeysOf } from "@/lib/ai-model-config";
import {
  AUTO_DEFAULT_TIER,
  byokTierModelKey,
  defaultTierOfCallKey,
  isLlmCallKey,
  type AiRouting,
  type AiTaskTier,
} from "@/lib/ai-router";
import { getAppConfigValues } from "@/lib/server/app-config";
import { modelConfigKeys, resolveFromValues } from "@/lib/server/model-config";
import { getUserByok, getUserByokForProvider } from "@/lib/server/agent/model";
import { chatCompletionsUrl, normalizeBaseUrl } from "@/lib/agent-providers";
import {
  aiChatProviderHeaders,
  repairRejectedAiChatBody,
  translateAiChatRequest,
  usesOpenAiResponses,
  type AiChatRequest,
} from "@/lib/ai-chat";
import {
  toChatCompletionsResponse as toResponsesChatResponse,
  toResponsesBody,
} from "@/lib/server/openai-responses";
import { fetchOpenRouterWithSuffixFallback } from "@/lib/server/model-config";
import { isManagedAiEnabled, managedAiKeyMode } from "@/lib/managed-services";
import { PlanLimitError } from "@/lib/server/plan-limit-error";
import { fetchAiProvider } from "@/lib/server/ai-provider-request";
import {
  ChosenProviderUnavailableError,
  providerErrorFromResponse,
  reportProviderError,
} from "@/lib/server/ai-provider-errors";
import {
  ANTHROPIC_API_VERSION,
  toAnthropicMessagesBody,
  toChatCompletionsResponse,
} from "@/lib/server/anthropic-messages";
import { providerSupportsModelKey } from "@/lib/model-catalog-capability";
import { modelCatalogCapabilityForKey } from "@/lib/model-catalog-capability";
import { assertAiAllowedInBackground } from "@/lib/server/ai-consent";
import {
  claudeCapabilities,
  parseClaudeCapabilities,
  rememberClaudeCapabilities,
} from "@/lib/anthropic-model-capabilities";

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

/** A managed OpenRouter key, and whose it is. */
export interface PlatformApiKey {
  apiKey: string;
  managedKeyOwner?: string;
}

/**
 * The OpenRouter key a managed call pays with (MIN-761): on Minddy Cloud, the
 * billed account's own capped key, or the daily-capped public key for a call
 * that bills no account; elsewhere the single `OPENROUTER_API_KEY`. `null`
 * when managed AI is off. Throws when Cloud cannot provide the account key:
 * there is no fallback to the uncapped shared key.
 */
export async function resolvePlatformApiKey(
  billedUserId: string | null,
): Promise<PlatformApiKey | null> {
  if (!isManagedAiEnabled()) return null;
  if (managedAiKeyMode() === "per_user") {
    // Loaded on demand: the key module reads billing and usage, which import
    // this module.
    const managed = await import("@/lib/server/managed-ai-key");
    return billedUserId
      ? { apiKey: await managed.resolveUserAiKey(billedUserId), managedKeyOwner: billedUserId }
      : { apiKey: await managed.resolvePublicAiKey(), managedKeyOwner: "public" };
  }
  return sharedPlatformApiKey();
}

/** The shared key, for reads that spend nothing (model catalog). */
function sharedPlatformApiKey(): PlatformApiKey | null {
  const apiKey = isManagedAiEnabled() ? process.env.OPENROUTER_API_KEY : undefined;
  return apiKey ? { apiKey } : null;
}

/**
 * Reacts to OpenRouter refusing a per-account key, for any caller that reads
 * the response itself. 401: the key was deleted or revoked outside Minddy, so it
 * is discarded and the next call issues a new one. 402, or a 403 about the key
 * limit: the provider cap held where our pre-flight did not, and the caller
 * shows the same "budget reached" error, never the provider's.
 */
export async function handleManagedKeyRejection(
  key: PlatformApiKey,
  status: number,
  detail = "",
): Promise<void> {
  const owner = key.managedKeyOwner;
  if (!owner || (status !== 401 && status !== 402 && status !== 403)) return;
  if (status === 401) {
    const managed = await import("@/lib/server/managed-ai-key");
    await managed.discardManagedAiKey(owner, key.apiKey);
    return;
  }
  if (status === 403 && !/limit/i.test(detail)) return;
  console.warn(`[ai-runtime] OpenRouter refused a managed key at its cap (HTTP ${status})`);
  if (owner !== "public") throw new PlanLimitError("usage_budget_exceeded");
}

async function platformModel(modelKey: ByokModelKey, tier?: AiTaskTier | null): Promise<string> {
  const values = await getAppConfigValues(modelConfigKeys(modelKey, tier));
  return resolveFromValues(modelKey, values, tier).model;
}

/**
 * The routing of a call (MIN-1097): the tier the router classified, or the
 * call type's own. `undefined` for a call that is not text.
 */
function routingOf(modelKey: ByokModelKey, routing?: AiRouting | null): AiRouting | undefined {
  if (!isLlmCallKey(modelKey)) return undefined;
  return routing ?? { tier: defaultTierOfCallKey(modelKey), routedBy: "task" };
}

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
  const values = await getAppConfigValues(keys);
  const configured = keys.map((key) => values[key]?.trim()).find(Boolean);
  if (configured) return configured;

  const registryFallback = aiModelFallback(featureKey).trim();
  if (registryFallback) return registryFallback;
  if (provider === "generic") return null;
  if (modelCatalogCapabilityForKey(modelKey) === "embedding" && provider === "google") {
    return "gemini-embedding-001";
  }
  return getAgentProvider(provider)?.defaultModel?.trim() || null;
}

/**
 * Displayable default of a provider for a type of call, without reading a
 * user key; a text call type's for `tier`, or for its own tier.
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
  // Loaded on demand: the preferences module reads this one.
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
    // The account's model for the call's role (MIN-954): the LLM is the one
    // Numo runs on this provider, embeddings and speech to text the key's own.
    const chosen = params.applicationModelDefault || modelOverride
      ? null
      : roleOfUsageKey(params.modelKey) === "llm"
        ? await accountLlmModel(params.userId, byok.provider, routing?.tier ?? AUTO_DEFAULT_TIER)
        : byok.featureModels[roleUsageKey(params.modelKey)]?.trim();
    const model =
      modelOverride ||
      chosen ||
      (byok.provider === "openrouter"
        ? rootModel
        : await providerDefaultModel(byok.provider, params.modelKey, routing?.tier));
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
    params.catalogOnly ? sharedPlatformApiKey() : await resolvePlatformApiKey(params.userId),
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

export async function usesByokForSurface(
  userId: string,
  surface: AiSurface,
  modelKeys?: ByokModelKey | readonly ByokModelKey[],
): Promise<boolean> {
  const required = modelKeys
    ? Array.isArray(modelKeys)
      ? modelKeys
      : [modelKeys]
    : [];
  if (required.length === 0)
    return (await getUserByok(userId, surface, "text")) !== null;
  const credentials = await Promise.all(
    required.map((modelKey) =>
      getUserByok(userId, surface, modelCatalogCapabilityForKey(modelKey), modelKey),
    ),
  );
  return credentials.every(
    (byok, index) =>
      !!byok && providerSupportsModelKey(byok.provider, required[index]!),
  );
}

async function retryRejectedChatRequest(
  endpoint: string,
  firstResponse: Response,
  firstRequest: RequestInit,
  request: (url: string, init: RequestInit) => Promise<Response>,
): Promise<Response> {
  if (firstResponse.status !== 400 || typeof firstRequest.body !== "string") {
    return firstResponse;
  }

  const retryBody = repairRejectedAiChatBody(
    firstRequest.body,
    await firstResponse.clone().text(),
  );
  return retryBody === null
    ? firstResponse
    : request(endpoint, { ...firstRequest, body: retryBody });
}

const CLAUDE_LOOKUP_TIMEOUT_MS = 3_000;
const CLAUDE_LOOKUP_RETRY_MS = 10 * 60 * 1000;
const claudeLookups = new Map<string, number>();

/**
 * Reads a Claude model's published capabilities once per process before its
 * first request (`GET /v1/models/{id}`), so the thinking and effort fields
 * follow what the model supports rather than its family name. A failed or
 * slow lookup keeps the family rules and is not retried for ten minutes.
 */
async function ensureClaudeCapabilities(runtime: ResolvedAiRuntime, model: string): Promise<void> {
  if (claudeCapabilities(model)) return;
  const lastTry = claudeLookups.get(model);
  if (lastTry && Date.now() - lastTry < CLAUDE_LOOKUP_RETRY_MS) return;
  claudeLookups.set(model, Date.now());
  try {
    const response = await fetchAiProvider("anthropic",
      `${normalizeBaseUrl(runtime.baseUrl)}/models/${encodeURIComponent(model)}`, {
        headers: { "x-api-key": runtime.apiKey, "anthropic-version": ANTHROPIC_API_VERSION },
        signal: AbortSignal.timeout(CLAUDE_LOOKUP_TIMEOUT_MS),
      });
    if (!response.ok) return;
    const entry = await response.json() as { capabilities?: unknown };
    rememberClaudeCapabilities(model, parseClaudeCapabilities(entry.capabilities));
  } catch {
    // The family rules still apply.
  }
}

/**
 * Anthropic through its native Messages API (MIN-826): the chat body built for
 * every provider is converted, and the reply converted back, so callers keep
 * parsing one shape.
 */
async function fetchAnthropicMessages(
  runtime: ResolvedAiRuntime,
  chatRequest: RequestInit,
  http: (url: string, init: RequestInit) => Promise<Response>,
): Promise<Response> {
  const chatBody = JSON.parse(String(chatRequest.body)) as Record<string, unknown>;
  const body = toAnthropicMessagesBody(chatBody);
  const response = await http(`${normalizeBaseUrl(runtime.baseUrl)}/messages`, {
    ...chatRequest,
    headers: {
      "x-api-key": runtime.apiKey,
      "anthropic-version": ANTHROPIC_API_VERSION,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return toChatCompletionsResponse(response, body.stream === true);
}

/**
 * OpenAI models that need the Responses API (MIN-979): the chat body is
 * converted to `POST /responses` and the reply converted back, so callers keep
 * parsing one shape.
 */
async function fetchOpenAiResponses(
  runtime: ResolvedAiRuntime,
  chatRequest: RequestInit,
  http: (url: string, init: RequestInit) => Promise<Response>,
): Promise<Response> {
  const body = toResponsesBody(JSON.parse(String(chatRequest.body)) as Record<string, unknown>);
  const response = await http(`${normalizeBaseUrl(runtime.baseUrl)}/responses`, {
    ...chatRequest,
    body: JSON.stringify(body),
  });
  return toResponsesChatResponse(response, body.stream === true);
}

/**
 * Fetch chat OpenAI-compatible, with the particularities of the provider resolved.
 *
 * Profiles choose the documented contract. Only the 400s that
 * `repairRejectedAiChatBody` names are replayed, once: an explicitly rejected
 * ceiling alias, a reasoning disable refused by a model that must reason, a
 * forced tool choice refused by an endpoint that takes only `auto`, and the
 * GPT-5.6 / GPT-6 Sol-Luna function tools + reasoning couple refused by Chat
 * Completions. No other 400 is replayed.
 */
export async function fetchAiChat(
  runtime: ResolvedAiRuntime,
  model: string,
  requestFor: (model: string) => AiChatRequest,
  title: string,
  logPrefix: string,
  init?: Pick<RequestInit, "signal"> & {
    /** The conversation or run this call belongs to (OpenCode Go session header). */
    sessionId?: string | null;
  },
): Promise<{ response: Response; model: string }> {
  const endpoint = chatCompletionsUrl(runtime.baseUrl);
  const { sessionId, ...fetchInit } = init ?? {};
  // One id for every attempt of this call, so a replay stays in the session.
  const session = sessionId || crypto.randomUUID();
  const request = (attemptModel: string): RequestInit => {
    const body = translateAiChatRequest(
      { ...requestFor(attemptModel), model: attemptModel },
      runtime.provider,
    );
    return {
      method: "POST",
      headers: {
        Authorization: `Bearer ${runtime.apiKey}`,
        "Content-Type": "application/json",
        ...aiChatProviderHeaders(runtime.provider, title, session),
      },
      body: JSON.stringify(body),
      ...fetchInit,
    };
  };
  if (runtime.provider === "openrouter") {
    const result = await fetchOpenRouterWithSuffixFallback(
      endpoint,
      model,
      request,
      logPrefix,
      (url, options) => fetchAiProvider(runtime.provider, url, options),
    );
    // The same documented repairs as every other provider (a refused ceiling
    // alias, an "off" sent to a model that must reason, a forced tool choice
    // refused by the endpoint the request was routed to).
    const repaired = await retryRejectedChatRequest(
      endpoint,
      result.response,
      request(result.model),
      (url, options) => fetchAiProvider(runtime.provider, url, options),
    );
    const final = { response: repaired, model: result.model };
    if (!final.response.ok && runtime.managedKeyOwner) {
      await handleManagedKeyRejection(
        runtime,
        final.response.status,
        await final.response.clone().text().catch(() => ""),
      );
    }
    return reportFailedChat(runtime, final, logPrefix);
  }
  const http = (url: string, options: RequestInit) =>
    fetchAiProvider(runtime.provider, url, options);
  if (runtime.provider === "anthropic") {
    await ensureClaudeCapabilities(runtime, model);
    return reportFailedChat(runtime, {
      response: await fetchAnthropicMessages(runtime, request(model), http),
      model,
    }, logPrefix);
  }
  if (runtime.provider === "openai" && usesOpenAiResponses(model)) {
    return reportFailedChat(runtime, {
      response: await fetchOpenAiResponses(runtime, request(model), http),
      model,
    }, logPrefix);
  }
  const firstRequest = request(model);
  const firstResponse = await http(endpoint, firstRequest);
  return reportFailedChat(runtime, {
    response: await retryRejectedChatRequest(
      endpoint,
      firstResponse,
      firstRequest,
      http,
    ),
    model,
  }, logPrefix);
}

/**
 * Logs and reports a final provider rejection (after the documented replays),
 * for every surface that calls a model. The response is returned untouched.
 */
async function reportFailedChat(
  runtime: ResolvedAiRuntime,
  result: { response: Response; model: string },
  logPrefix: string,
): Promise<{ response: Response; model: string }> {
  if (!result.response.ok) {
    reportProviderError(
      await providerErrorFromResponse(runtime.provider, result.model, result.response),
      logPrefix.replace(/^\[|\]$/g, "") || "ai",
    );
  }
  return result;
}
