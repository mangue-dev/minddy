/**
 * The model list of a NATIVE BYOK provider (OpenAI, Anthropic, Google), as
 * the admin "Models" tab proposes it (MIN-416).
 *
 * Source: the public OpenRouter index (`/api/v1/models?output_modalities=all`,
 * readable without a key — see lib/server/agent/openrouter-index.ts). Each entry carries a
 * `vendor/model` id; a BYOK field expects the PROVIDER's own namespace
 * (`claude-sonnet-5`, not `anthropic/claude-sonnet-5`), so the prefix is
 * stripped after filtering. This keeps the list automatically current —
 * neither Anthropic nor OpenAI publishes their catalog without credentials,
 * while OpenRouter's mirrors both within hours.
 *
 * Pure module: no server-only import, shared by the API route (server) and
 * the admin dashboard (client). The fetch itself lives server-side.
 */
import { dedupeModelVariants } from "@/lib/model-variants";
import { nativeAnthropicModelId } from "@/lib/anthropic-model-capabilities";
import { BYOK_MODEL_KEYS, type ByokModelKey } from "@/lib/ai-surfaces";
import type { ModelCatalogCapability } from "@/lib/model-catalog-capability";
import {
  AI_TIER_MODEL_KEYS,
  AI_TIER_REASONING_KEYS,
  tierOfByokConfigKey,
  tierOfByokReasoningKey,
} from "@/lib/ai-router";

/** Providers whose native ids can be derived from an OpenRouter `vendor/…` id. */
export const BYOK_CATALOG_PROVIDERS = ["openai", "anthropic", "google"] as const;

export type ByokCatalogProvider = (typeof BYOK_CATALOG_PROVIDERS)[number];

/** OpenRouter's vendor segment for each supported provider. */
const VENDOR_PREFIXES: Record<ByokCatalogProvider, string> = {
  openai: "openai/",
  anthropic: "anthropic/",
  google: "google/",
};

/**
 * What each provider's own API serves of the models OpenRouter files under its
 * name. OpenRouter's vendor segment is the AUTHOR, not the host: OpenAI's
 * open-weight models (`gpt-oss-120b`, `whisper-large-v3-turbo`) run on Groq,
 * DeepInfra and others, never on api.openai.com, which answers 404. Google's
 * Gemini API does serve its open Gemma models, but not Chirp, a Cloud Speech
 * model of Vertex AI that an AI Studio key cannot reach.
 */
const NATIVE_API: Record<ByokCatalogProvider, { openWeights: boolean; notServed?: RegExp }> = {
  openai: { openWeights: false },
  anthropic: { openWeights: false },
  google: { openWeights: true, notServed: /^chirp(?:-|$)/i },
};

/** Non-conversational names excluded only from text-model pickers. */
const NON_CHAT_RE =
  /(embed(?:ding)?|whisper|tts|dall-e|moderation|audio|image|imagen|veo|realtime|transcribe|rerank)/i;

/**
 * Native ids a `/models` listing returns without any capability field, and
 * that minddy's transports cannot serve (MIN-979). Every Numo turn on one of
 * them failed with a 400:
 * - OpenAI models built for other tools than a chat with functions (Codex,
 *   deep research, computer use) and Sora. The Responses-only chat models
 *   (GPT-6 Astra, GPT-6.1, `-pro`) go through the Responses transport;
 * - Gemini ids that are not chat models (Live audio, Lyria music, Omni video,
 *   Nano Banana images, agents, robotics, the decision model).
 */
export const NOT_ON_CHAT_COMPLETIONS_RE =
  /^(?:sora|computer-use)(?:-|$)|codex|deep-research|(?:^|-)live(?:-|$)|^lyria|^gemini-omni|nano-banana|antigravity|robotics|^gemini-decision/i;

/** Minimal shape this module needs from an index entry. */
export interface ByokCatalogSourceModel {
  id: string;
  name?: string;
  /** Router entries (`openrouter/auto`, `~vendor/latest`) are switches, not models. */
  router?: boolean;
  /** Models whose output is not text have no place in a settings picker. */
  textOutput?: boolean;
  /** Output capabilities published by OpenRouter. */
  outputModalities?: string[];
  /** Public weights: hosts other than the author may be the only ones to serve it. */
  openWeight?: boolean;
}

export interface ByokCatalogEntry {
  /** Native id, in the provider's own namespace (`claude-sonnet-5`). */
  id: string;
  /** Display name published by OpenRouter. */
  name: string;
}

/**
 * The provider's native models, derived from an OpenRouter-shaped list:
 * filtered on the vendor prefix and requested capability, cleared of routers,
 * of OpenRouter's routing variants (`:free`, `:tee`, `:batch`…, never part of
 * a native id), of what the provider's own API does not serve (`NATIVE_API`)
 * and of version duplicates, then stripped of the prefix. Anthropic's ids get
 * their native dashes back (`claude-sonnet-5.5` → `claude-sonnet-5-5`); the
 * OpenAI and Gemini APIs spell their ids as OpenRouter does.
 */
export function byokModelsForProvider(
  models: readonly ByokCatalogSourceModel[],
  provider: ByokCatalogProvider,
  capability: ModelCatalogCapability = "text",
): ByokCatalogEntry[] {
  const prefix = VENDOR_PREFIXES[provider];
  const native = NATIVE_API[provider];
  return dedupeModelVariants(
    models
      .filter((m) => {
        if (m.router === true) return false;
        if (m.openWeight === true && !native.openWeights) return false;
        if (capability === "transcription") {
          return m.outputModalities?.includes("transcription") === true;
        }
        if (capability === "embedding") {
          return m.outputModalities?.includes("embeddings") === true;
        }
        return m.textOutput !== false;
      })
      .filter((m) => m.id.startsWith(prefix))
      .filter((m) => !m.id.includes(":", prefix.length))
      .filter((m) => !native.notServed?.test(m.id.slice(prefix.length)))
      .filter((m) => capability !== "text" || !NON_CHAT_RE.test(m.id.slice(prefix.length)))
      // Same Chat Completions limit as the account listings (MIN-979).
      .filter((m) => capability !== "text" || !NOT_ON_CHAT_COMPLETIONS_RE.test(m.id.slice(prefix.length)))
      .map((m) => {
        const id = m.id.slice(prefix.length);
        return { id: provider === "anthropic" ? nativeAnthropicModelId(id) : id, name: m.name ?? m.id };
      }),
  ).sort((a, b) => a.id.localeCompare(b.id));
}

export function isByokCatalogProvider(value: string | null | undefined): value is ByokCatalogProvider {
  return (BYOK_CATALOG_PROVIDERS as readonly string[]).includes(value ?? "");
}

/**
 * The call-type tail of a BYOK config key (`assistant_model`,
 * `transcription_model`…), or `null` for other shapes.
 *
 * Keys are matched longest-first so future overlapping names cannot produce
 * an ambiguous provider split.
 */
export function modelKeyFromByokConfigKey(key: string): ByokModelKey | null {
  const sortedKeys = [...BYOK_MODEL_KEYS].sort((a, b) => b.length - a.length);
  return sortedKeys.find((modelKey) => key === modelKey || key.endsWith(`_${modelKey}`)) ?? null;
}

/**
 * Which provider a BYOK `app_config` key belongs to, or `null` when the key
 * is not a BYOK default of a catalog-backed provider.
 *
 * The key shape is `byok_default_<provider>_<modelKey>` — one per call type
 *   (`byokFeatureDefaultModelKey`, lib/ai-surfaces.ts).
 */
export function byokProviderFromConfigKey(key: string): ByokCatalogProvider | null {
  if (!key.startsWith("byok_default_")) return null;
  const rest = key.slice("byok_default_".length);
  // A language model default per task tier, and its reasoning level
  // (MIN-1097): `byok_default_<provider>_llm_model_<tier>` and
  // `byok_default_<provider>_llm_reasoning_level_<tier>`.
  const tier = tierOfByokConfigKey(key);
  const reasoningTier = tierOfByokReasoningKey(key);
  const suffix = tier
    ? AI_TIER_MODEL_KEYS[tier]
    : reasoningTier ? AI_TIER_REASONING_KEYS[reasoningTier] : modelKeyFromByokConfigKey(rest);
  const provider = suffix ? rest.slice(0, rest.length - suffix.length - 1) : null;
  return isByokCatalogProvider(provider) ? provider : null;
}
