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

/** Waits before each new try of a rate-limited call, unless the provider names its own. */
const RATE_LIMIT_DELAYS_MS = [1_500, 4_000];
/** A provider asking for a longer wait is not retried: the caller has a deadline. */
const RATE_LIMIT_MAX_WAIT_MS = 10_000;

/** How long to wait before trying a 429 again, or `null` when waiting cannot help. */
async function rateLimitWaitMs(response: Response, delayMs: number): Promise<number | null> {
  if (response.status !== 429) return null;
  // OpenAI answers 429 for an account out of credit too.
  if (/insufficient_quota/.test(await response.clone().text().catch(() => ""))) return null;
  const header = response.headers.get("retry-after");
  if (!header) return delayMs;
  const seconds = Number(header);
  const asked = Number.isFinite(seconds) ? seconds * 1_000 : Date.parse(header) - Date.now();
  if (!Number.isFinite(asked)) return delayMs;
  return asked > RATE_LIMIT_MAX_WAIT_MS ? null : Math.max(asked, delayMs);
}

/** Waits, or rejects with the signal's reason as an aborted request would. */
function waitUnlessAborted(ms: number, signal: AbortSignal | null | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

interface ChatFetchResult { response: Response; model: string }

type ChatFetchInit = Pick<RequestInit, "signal"> & {
  /** The conversation or run this call belongs to (OpenCode Go session header). */
  sessionId?: string | null;
};

/**
 * One chat call, whatever the provider, with the refusals that can pass
 * handled in one place:
 *
 * - a rate limit (429) is tried again twice after a short wait (MIN-1385), then
 *   once on the role's built-in model. An upstream limit belongs to one
 *   model's provider, so another model answers when waiting did not help;
 * - a configured model OpenRouter no longer serves (MIN-1193) runs on the
 *   built-in model at once.
 *
 * Only the final refusal is logged and reported.
 */
export async function fetchAiChat(
  runtime: ResolvedAiRuntime,
  model: string,
  requestFor: (model: string) => AiChatRequest,
  title: string,
  logPrefix: string,
  init?: ChatFetchInit,
): Promise<ChatFetchResult> {
  // One id for every attempt of this call, so a replay stays in the session.
  const attemptInit = { ...init, sessionId: init?.sessionId || crypto.randomUUID() };
  const attempt = (attemptModel: string) =>
    sendAiChat(runtime, attemptModel, requestFor, title, logPrefix, attemptInit);

  let result = await attempt(model);
  for (const delayMs of RATE_LIMIT_DELAYS_MS) {
    const waitMs = await rateLimitWaitMs(result.response, delayMs);
    if (waitMs === null) break;
    try {
      await waitUnlessAborted(waitMs, init?.signal);
    } catch (aborted) {
      // The caller's deadline passed while waiting: the rate limit is why.
      await reportFailedChat(runtime, result, logPrefix);
      throw aborted;
    }
    result = await attempt(result.model);
  }

  const fallback = builtInReplacement(runtime, model, result);
  if (fallback) {
    if (result.response.status === 404) {
      // The configured model is gone: report it, so the outage stays visible.
      await reportFailedChat(runtime, result, logPrefix);
      console.warn(`${logPrefix} ${result.model} is no longer served, running on ${fallback}`);
    } else {
      console.warn(`${logPrefix} ${result.model} is rate limited, running on ${fallback}`);
    }
    result = await attempt(fallback);
  }
  return reportFailedChat(runtime, result, logPrefix);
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
async function sendAiChat(
  runtime: ResolvedAiRuntime,
  model: string,
  requestFor: (model: string) => AiChatRequest,
  title: string,
  logPrefix: string,
  init: ChatFetchInit & { sessionId: string },
): Promise<ChatFetchResult> {
  const endpoint = chatCompletionsUrl(runtime.baseUrl);
  const { sessionId, ...fetchInit } = init;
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
        ...aiChatProviderHeaders(runtime.provider, title, sessionId),
      },
      body: JSON.stringify(body),
      ...fetchInit,
    };
  };
  const http = (url: string, options: RequestInit) =>
    fetchAiProvider(runtime.provider, url, options);
  if (runtime.provider === "openrouter") {
    const result = await fetchOpenRouterWithSuffixFallback(endpoint, model, request, logPrefix, http);
    // The same documented repairs as every other provider (a refused ceiling
    // alias, an "off" sent to a model that must reason, a forced tool choice
    // refused by the endpoint the request was routed to).
    const response = await retryRejectedChatRequest(endpoint, result.response, request(result.model), http);
    if (!response.ok && runtime.managedKeyOwner) {
      await handleManagedKeyRejection(
        runtime,
        response.status,
        await response.clone().text().catch(() => ""),
      );
    }
    return { response, model: result.model };
  }
  if (runtime.provider === "anthropic") {
    await ensureClaudeCapabilities(runtime, model);
    return { response: await fetchAnthropicMessages(runtime, request(model), http), model };
  }
  if (runtime.provider === "openai" && usesOpenAiResponses(model)) {
    return { response: await fetchOpenAiResponses(runtime, request(model), http), model };
  }
  const firstRequest = request(model);
  return {
    response: await retryRejectedChatRequest(endpoint, await http(endpoint, firstRequest), firstRequest, http),
    model,
  };
}

/**
 * The built-in model to run instead, or `null` when this refusal has none.
 * OpenRouter answers 404 when it serves no endpoint for the requested model: a
 * withdrawn `:free` variant ("This model is unavailable for free"), a retired
 * id, a routing shortcut no provider honours; and 429 when the model's own
 * provider limits it. Only the configured model is replaced, never another
 * model a caller chose for one request, and only once: the built-in model
 * itself failing is reported as is.
 */
function builtInReplacement(
  runtime: ResolvedAiRuntime,
  model: string,
  result: ChatFetchResult,
): string | null {
  const fallback = runtime.fallbackModel;
  if (!fallback || (result.response.status !== 404 && result.response.status !== 429)) return null;
  if (stripModelSuffix(model) !== stripModelSuffix(runtime.model)) return null;
  return stripModelSuffix(result.model) === fallback ? null : fallback;
}

/**
 * Logs and reports a final provider rejection (after the documented replays),
 * for every surface that calls a model. The response is returned untouched.
 */
async function reportFailedChat(
  runtime: ResolvedAiRuntime,
  result: ChatFetchResult,
  logPrefix: string,
): Promise<ChatFetchResult> {
  if (!result.response.ok) {
    reportProviderError(
      await providerErrorFromResponse(runtime.provider, result.model, result.response),
      logPrefix.replace(/^\[|\]$/g, "") || "ai",
    );
  }
  return result;
}
