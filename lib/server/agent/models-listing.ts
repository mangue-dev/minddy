import "server-only";

import { listOpenRouterIndex } from "./openrouter-index";
import type { AgentModelEntry } from "@/lib/agent-models-catalog-types";
import { dedupeModelVariants } from "@/lib/model-variants";
import { NOT_ON_CHAT_COMPLETIONS_RE } from "@/lib/byok-model-catalog";
import { nativeModelReasoning } from "@/lib/model-reasoning-rules";
import { parseClaudeCapabilities, rememberClaudeCapabilities } from "@/lib/anthropic-model-capabilities";
import { getAgentProvider, type AgentProviderId } from "@/lib/agent-providers";
import { fetchAiProviderBytes } from "@/lib/server/ai-provider-request";
import type {
  AdminCatalogCapability,
  ModelCatalogCapability,
} from "@/lib/model-catalog-capability";
import { providerSupportsModelCapability } from "@/lib/model-catalog-capability";

/**
 * Provider model listings (MIN-46): one reader per listing strategy
 * (`AgentProviderDef.listStrategy`), each returning the ids a model picker may
 * propose for a capability. Caching, cost multipliers and recommendations are
 * the job of `models-catalog.ts`.
 */

const MAX_MODELS_RESPONSE_BYTES = 5 * 1024 * 1024;

/** Discard non-conversational models (embeddings, audio, image, etc.). */
const NON_CHAT_RE =
  /(embed(?:ding)?|whisper|tts|dall-e|moderation|audio|image|imagen|veo|realtime|transcribe|rerank)/i;

/**
 * Speech-to-text ids the `/audio/transcriptions` request cannot use: realtime
 * and live models, and the diarizing model, which refuses `prompt` and needs a
 * chunking strategy beyond 30 seconds.
 */
const NOT_FILE_TRANSCRIPTION_RE = /(realtime|live|diarize)/i;

/**
 * Whether a native id fits a model role. Pure; exported for the listing tests.
 * `ada-002` takes no `dimensions`, which the feedback board's fixed-size
 * vectors need, so it is left out of the embedding list.
 */
export function nativeIdFitsCapability(id: string, capability: ModelCatalogCapability): boolean {
  if (capability === "transcription") {
    return /(transcri|whisper)/i.test(id) && !NOT_FILE_TRANSCRIPTION_RE.test(id);
  }
  if (capability === "embedding") return /embed/i.test(id) && !/ada-00/i.test(id);
  return !NON_CHAT_RE.test(id) && !NOT_ON_CHAT_COMPLETIONS_RE.test(id);
}

/**
 * The list as PROPOSED: without its version duplicates, and row.
 *
 * The deduplication is valid for the four strategies and not only for
 * OpenRouter: `/v1/models` from OpenAI publishes `gpt-4o` alongside of three
 * `gpt-4o-2024-…`, and Anthropic's only publishes dated ids — in which case
 * the rule does not remove anything, for lack of a bare id opposite. This is exactly what we want:
 * it only stores where there is a duplicate.
 */
function sortById(models: AgentModelEntry[]): AgentModelEntry[] {
  return dedupeModelVariants(models).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * OpenRouter: the catalog comes from the shared index (`openrouter-index.ts`).
 * Text models are filtered on tool-calling; specialized admin catalogs instead
 * match the requested output capability. Only one reading of `/models` is used
 * here, by the loop capabilities and plan-cap pricing as well.
 *
 * Two exclusions in addition to tool-calling, and neither reads in
 * `supported_parameters` :
 * - SWITCHES (`openrouter/auto`, `~anthropic/claude-opus-latest`…) — this
 * are not models, and what they execute changes without warning;
 * - anything that renders something other than TEXT (image, audio, video). The filter
 * by id of `NON_CHAT_RE` is not sufficient and has never run here: `gpt-audio`
 * and `gemini-3-pro-image` both declare `tools`.
 * The index keeps them: one id pasted by hand must remain encryptable.
 *
 * VERSION DOUBLES (dated snapshots, pre-releases, price `:batch` — at
 * alone a fifth of the list here) fall a notch further, into
 * `sortById`, with those of other providers: same reason as referrals,
 * and same limit — we put away what we OFFER, not what we accept.
 */
function supportsCatalogCapability(
  model: Awaited<ReturnType<typeof listOpenRouterIndex>>[number],
  capability: AdminCatalogCapability,
): boolean {
  // Decision models publish `decisions` as their output modality and are
  // only callable on `/api/alpha/decisions` (MIN-561, MIN-694). The modality
  // is the capability: chat, embedding and transcription models never carry it.
  if (capability === "decision") {
    return model.outputModalities.includes("decisions");
  }
  if (capability === "transcription") {
    return model.outputModalities.includes("transcription");
  }
  if (capability === "embedding") {
    return model.outputModalities.includes("embeddings");
  }
  return model.tools && model.textOutput;
}

export async function listOpenRouter(
  apiKey?: string,
  capability: AdminCatalogCapability = "text",
): Promise<AgentModelEntry[]> {
  const index = await listOpenRouterIndex(apiKey);
  if (index.length === 0) throw new Error("empty index");
  return sortById(
    index
      .filter((m) => supportsCatalogCapability(m, capability) && !m.router)
      .map((m) => ({ id: m.id, name: m.name, reasoning: m.reasoning })),
  );
}

/** Validate a frozen Numo choice without constructing the account's picker. */
export async function getOpenRouterConversationModels(apiKey: string): Promise<AgentModelEntry[]> {
  // The shared index retains the picker's capability and variant filters. Plan
  // enforcement belongs to admission, not to display multipliers or suggestions.
  return listOpenRouter(apiKey).catch(() => []);
}

/**
 * Attaches the levels a direct provider really honors for this model
 * (`nativeModelReasoning`): without it the picker offered levels that the
 * endpoint ignored or rejected (MIN-826).
 */
function withNativeReasoning(provider: AgentProviderId, entry: AgentModelEntry): AgentModelEntry {
  const reasoning = nativeModelReasoning(provider, entry.id);
  return reasoning === undefined ? entry : { ...entry, reasoning };
}

/** A shutdown date (ISO string or Unix seconds) already past. */
function isPastShutdown(value: string | number | null | undefined, now: number): boolean {
  if (value === null || value === undefined || value === "") return false;
  const at = typeof value === "number" ? value * 1000 : Date.parse(value);
  return Number.isFinite(at) && at <= now;
}

/** OpenAI-compatible `/models` endpoint (OpenAI, Google, generic). */
async function listOpenAICompat(
  provider: AgentProviderId,
  baseUrl: string,
  apiKey: string,
  capability: ModelCatalogCapability,
): Promise<AgentModelEntry[]> {
  const res = await fetchAiProviderBytes(provider, `${baseUrl}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    maxBytes: MAX_MODELS_RESPONSE_BYTES,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = JSON.parse(res.bytes.toString("utf8")) as {
    data?: Array<{
      id: string;
      shutdown_date?: string | number | null;
      capabilities?: { tools?: { supported?: unknown } };
    }>;
  };
  const now = Date.now();
  const models = (body.data ?? [])
    // OpenAI publishes a shutdown date; a model past it refuses every call.
    .filter((m) => !isPastShutdown(m.shutdown_date, now))
    // OpenCode publishes tool support per model; Numo and every text task
    // call tools, so a model that declares none cannot serve the language role.
    .filter((m) => capability !== "text" || m.capabilities?.tools?.supported !== false)
    .map((m) => m.id?.replace(/^models\//, "")) // Gemini prefix `models/…`
    .filter((id): id is string => !!id && nativeIdFitsCapability(id, capability))
    .map((id) => withNativeReasoning(provider, { id, name: id }));
  return sortById(models);
}

/** Native Anthropic `/v1/models` endpoint (`x-api-key` + `anthropic-version`). */
async function listAnthropic(
  baseUrl: string,
  apiKey: string,
): Promise<AgentModelEntry[]> {
  const res = await fetchAiProviderBytes(
    "anthropic",
    `${baseUrl}/models?limit=1000`,
    {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      maxBytes: MAX_MODELS_RESPONSE_BYTES,
    },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = JSON.parse(res.bytes.toString("utf8")) as {
    data?: Array<{ id: string; display_name?: string; capabilities?: unknown }>;
  };
  const models = (body.data ?? [])
    .filter((m) => !!m.id)
    .map((m) => {
      // The published thinking and effort support drives the reasoning rules
      // for this model from now on, in the picker and in requests (MIN-979).
      rememberClaudeCapabilities(m.id, parseClaudeCapabilities(m.capabilities));
      return withNativeReasoning("anthropic", { id: m.id, name: m.display_name ?? m.id });
    });
  return sortById(models);
}

export async function loadModels(
  provider: AgentProviderId,
  baseUrl: string,
  apiKey: string,
  capability: AdminCatalogCapability = "text",
): Promise<AgentModelEntry[]> {
  // Decision models only exist on OpenRouter (MIN-980).
  if (capability === "decision") {
    return provider === "openrouter" ? listOpenRouter(apiKey, capability) : [];
  }
  if (!providerSupportsModelCapability(provider, capability)) return [];
  const strategy = getAgentProvider(provider)?.listStrategy ?? "openrouter";
  switch (strategy) {
    case "openrouter":
      return listOpenRouter(apiKey, capability);
    case "anthropic":
      return listAnthropic(baseUrl, apiKey);
    case "openai":
      return listOpenAICompat(provider, baseUrl, apiKey, capability);
    case "generic":
      // Arbitrary endpoint: may not expose /models → failure is tolerated.
      return listOpenAICompat(provider, baseUrl, apiKey, capability);
  }
}
