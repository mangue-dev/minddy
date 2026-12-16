import "server-only";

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
import { stripModelSuffix } from "@/lib/ai-model-config";
import { fetchAiProvider } from "@/lib/server/ai-provider-request";
import {
  providerErrorFromResponse,
  reportProviderError,
} from "@/lib/server/ai-provider-errors";
import {
  ANTHROPIC_API_VERSION,
  toAnthropicMessagesBody,
  toChatCompletionsResponse,
} from "@/lib/server/anthropic-messages";
import {
  claudeCapabilities,
  nativeAnthropicModelId,
  parseClaudeCapabilities,
  rememberClaudeCapabilities,
} from "@/lib/anthropic-model-capabilities";
import { handleManagedKeyRejection } from "@/lib/server/platform-api-key";
import type { ResolvedAiRuntime } from "@/lib/server/ai-runtime";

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
      `${normalizeBaseUrl(runtime.baseUrl)}/models/${encodeURIComponent(nativeAnthropicModelId(model))}`, {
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
    const openRouter = (attemptModel: string) => fetchOpenRouterWithSuffixFallback(
      endpoint,
      attemptModel,
      request,
      logPrefix,
      (url, options) => fetchAiProvider(runtime.provider, url, options),
    );
    let result = await openRouter(model);
    if (servesNoLonger(runtime, model, result)) {
      // The configured model is gone (MIN-1193): report it, so the outage
      // stays visible, then run the role's built-in model instead.
      await reportFailedChat(runtime, result, logPrefix);
      console.warn(`${logPrefix} ${result.model} is no longer served, running on ${runtime.fallbackModel}`);
      result = await openRouter(runtime.fallbackModel!);
    }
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
 * OpenRouter answers 404 when it serves no endpoint for the requested model:
 * a withdrawn `:free` variant ("This model is unavailable for free"), a
 * retired id, a routing shortcut no provider honours. Only the configured
 * model is replayed, never another model a caller chose for one request, and
 * only once: the built-in model itself failing is reported as is.
 */
function servesNoLonger(
  runtime: ResolvedAiRuntime,
  model: string,
  result: { response: Response; model: string },
): boolean {
  const fallback = runtime.fallbackModel;
  if (!fallback || result.response.ok || result.response.status !== 404) return false;
  if (stripModelSuffix(model) !== stripModelSuffix(runtime.model)) return false;
  return stripModelSuffix(result.model) !== fallback;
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
