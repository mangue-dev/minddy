/**
 * The AI knobs an admin can tune from the dashboard (`/admin`) — the single
 * source of truth shared by the admin API (allowed keys + validation) and the
 * admin UI (fields to render). Each entry maps 1:1 to a row in the `app_config`
 * key/value table (read/written via `lib/server/app-config.ts`).
 *
 * NO server-only imports here: this module is pulled into the client dashboard.
 * Keep it a plain data registry.
 *
 * `fallback` is the value used at runtime when the row is unset — the literal
 * written in code, mirrored by the migration `insert` for the keys that have one
 * (the newer keys have no seeded row at all). It is surfaced in the UI as the
 * placeholder so an admin sees what "empty" resolves to. **This is the ONLY
 * place a model id is written in code**: every caller reads its own from here
 * via `aiModelFallback` instead of redeclaring the constant on its side.
 */
import { AGENT_PROVIDERS } from "@/lib/agent-providers";
import {
  NUMO_WAKE_DAILY_LIMIT_DEFAULT,
  NUMO_WAKE_DAILY_LIMIT_KEY,
  NUMO_WAKE_DAILY_LIMIT_MAX,
} from "@/lib/numo-background";
import {
  ROLE_USAGE_KEYS,
  byokFeatureDefaultModelKey,
  isByokModelKey,
  roleUsageKey,
} from "@/lib/ai-surfaces";
import { DEFAULT_REASONING_LEVEL } from "@/lib/agent-reasoning";
import { isByokCatalogProvider } from "@/lib/byok-model-catalog";
import { DECISION_ENGINE_CONFIG_KEY, DEFAULT_DECISION_ENGINE } from "@/lib/decision-engine";
import {
  AI_TASK_TIERS,
  AI_TIER_MODEL_KEYS,
  AI_TIER_REASONING_KEYS,
  byokTierModelKey,
  byokTierReasoningKey,
  defaultTierOfCallKey,
  isLlmCallKey,
  type AiTaskTier,
} from "@/lib/ai-router";
import {
  modelCatalogCapabilityForKey,
  providerSupportsModelKey,
  type AdminCatalogCapability,
} from "@/lib/model-catalog-capability";

/**
 * `model` → id `provider/model` chosen in the platform key catalog;
 * `modelId` → id entered as is, in the namespace of a BYOK provider (`gpt-…`,
 * `claude-…`): the platform catalog would write invalid ids;
 * `reasoning` → one of the shared Numo reasoning levels;
 * `count` → a whole number from 0 to `max` (a cap, not a model);
 * `engine` → the engine that answers decisions, `model` or `llm` (MIN-980).
 *
 * There is no on/off switch here: every AI feature is always on (MIN-733).
 */
export type AiConfigKind =
  | "model"
  | "modelId"
  | "reasoning"
  /** A whole number, such as a daily cap. Not part of the models file. */
  | "count"
  /** A decision model or the language model (`lib/decision-engine.ts`). */
  | "engine";

/**
 * The dashboard sections (MIN-954): one per model role, plus the defaults of
 * personal keys. The LLM section also holds each tier's reasoning level and
 * background Numo's cap.
 */
export type AiConfigGroup =
  | "assistant"
  | "embeddings"
  | "voice"
  | "decision"
  | "byok";

export interface AiConfigField {
  /** `app_config` key. */
  key: string;
  kind: AiConfigKind;
  /** Value used at runtime when the row is unset (the literal written in code). */
  fallback: string;
  /** Section the field is grouped under in the dashboard. */
  group: AiConfigGroup;
  /**
   * Restricts the admin picker to models usable by this runtime call. A
   * `decision` field is also validated on save (`/api/admin/app-config`).
   */
  catalogCapability?: AdminCatalogCapability;
  /** Technical label generated for provider × feature defects. */
  adminLabel?: string;
  /** Highest value of a `count`. */
  max?: number;
}

/**
 * Retired rows still READ below a key's own row, first match wins, so an
 * instance keeps the model it ran until an administrator picks one:
 * - the light tier reads the single language model of MIN-954
 *   (`assistant_model`), then its MIN-829 category default: high-volume
 *   work keeps the model it ran before the Auto router (MIN-1097);
 * - each tier's reasoning level reads the single level of MIN-954, and each
 *   tier default of a personal-key provider its single language model: the
 *   three tiers share that row until one of them is saved
 *   (`lib/server/admin-model-config.ts` then gives each its own copy);
 * - the embedding model reads its MIN-829 category default.
 */
const LEGACY_KEYS: Record<string, readonly string[]> = {
  [AI_TIER_MODEL_KEYS.light]: ["assistant_model", "category_assistant_model"],
  ...Object.fromEntries(AI_TASK_TIERS.map((tier) => [AI_TIER_REASONING_KEYS[tier], ["assistant_reasoning_level"]])),
  issue_embedding_model: ["category_embeddings_model"],
};

/**
 * The `app_config` key that holds the model of `key`: a text call type reads
 * the model of its task tier (MIN-1097), `tier` when the router classified
 * the request, the call type's own tier otherwise; both embedding indexes
 * read `issue_embedding_model` (MIN-954). Other keys are their own.
 */
export function roleModelKey(key: string, tier?: AiTaskTier | null): string {
  if (isLlmCallKey(key)) return AI_TIER_MODEL_KEYS[tier ?? defaultTierOfCallKey(key)];
  if (isByokModelKey(key)) return roleUsageKey(key);
  return key;
}

/**
 * OpenRouter routing shortcuts (MIN-263): `:nitro`, `:floor` and `:exacto`
 * order the providers of one model. The dashboard no longer sets them
 * (MIN-954), but a model id may still carry one: a refused call is replayed
 * on the bare id (`stripModelSuffix`). The replay path stays until the stored
 * model ids (app_config rows, account preferences, conversations) are checked
 * and none still carries one of these suffixes.
 */
const MODEL_SUFFIXES = ["nitro", "floor", "exacto"] as const;

type ModelSuffix = (typeof MODEL_SUFFIXES)[number];

function isModelSuffix(value: string): value is ModelSuffix {
  return (MODEL_SUFFIXES as readonly string[]).includes(value);
}

/**
 * Origin (×1) of the model cost multiplier the model picker displays
 * (`lib/model-multiplier.ts`): the light tier's model, as configured in the
 * admin dashboard (its code fallback when unset), which is the single model
 * every task ran before the Auto router. Changing that model moves the whole
 * scale.
 */
export const PRICING_BASELINE_CONFIG_KEY = AI_TIER_MODEL_KEYS.light;

/**
 * The single reasoning level of MIN-954, retired by the tiers (MIN-1097):
 * still read below each tier's own level, never written.
 */
export const ASSISTANT_REASONING_CONFIG_KEY = "assistant_reasoning_level";

/** The global decision model (MIN-694); historical key name, see the registry entry. */
export const DECISION_MODEL_CONFIG_KEY = "jev_model";

/**
 * Code default of each task tier's model (MIN-1097). The light tier keeps the
 * model every task ran before the Auto router.
 */
const TIER_MODEL_FALLBACKS: Record<AiTaskTier, string> = {
  light: "deepseek/deepseek-v4-flash",
  standard: "deepseek/deepseek-v4-pro",
  complex: "anthropic/claude-sonnet-5",
};

/**
 * The registry (MIN-954, MIN-1097): one model per role, never one per task.
 * Text runs the Auto router's three tiers (`lib/ai-router.ts` files every
 * text call type under one); both embedding indexes run
 * `issue_embedding_model`. `roleModelKey` maps every historical key to the
 * key it reads, so callers keep asking for their own key.
 */
export const AI_MODEL_CONFIG_FIELDS: AiConfigField[] = [
  // The language model tiers: Numo and every text task, each tier with the
  // reasoning level a Numo turn of that tier runs at.
  ...AI_TASK_TIERS.flatMap((tier): AiConfigField[] => [
    {
      key: AI_TIER_MODEL_KEYS[tier],
      kind: "model",
      fallback: TIER_MODEL_FALLBACKS[tier],
      group: "assistant",
    },
    {
      key: AI_TIER_REASONING_KEYS[tier],
      kind: "reasoning",
      fallback: DEFAULT_REASONING_LEVEL,
      group: "assistant",
    },
  ]),
  // Background Numo (lib/server/numo/wake.ts, MIN-929): background turns one
  // user gets in 24 hours. Past it, a due batch closes without waking Numo.
  // 0 turns background Numo off on the instance.
  {
    key: NUMO_WAKE_DAILY_LIMIT_KEY,
    kind: "count",
    fallback: String(NUMO_WAKE_DAILY_LIMIT_DEFAULT),
    max: NUMO_WAKE_DAILY_LIMIT_MAX,
    group: "assistant",
  },
  // Embeddings: issues (search by meaning, relations, MIN-717) and feedback
  // (similar posts) share one model. Changing it versions each index
  // (provider:model:dimensions): old vectors are never compared with new ones.
  {
    key: "issue_embedding_model",
    kind: "model",
    fallback: "openai/text-embedding-3-small",
    group: "embeddings",
    catalogCapability: "embedding",
  },
  // Speech to text, for every dictation; the cleanup that follows is LLM work.
  {
    key: "transcription_model",
    kind: "model",
    fallback: "openai/whisper-large-v3",
    group: "voice",
    catalogCapability: "transcription",
  },
  // The engine of every decision (MIN-980): a decision model, or the
  // language model above. Accounts follow it unless they chose their own.
  {
    key: DECISION_ENGINE_CONFIG_KEY,
    kind: "engine",
    fallback: DEFAULT_DECISION_ENGINE,
    group: "decision",
  },
  // AI decision layer (MIN-557, MIN-694): ONE decision model for the whole
  // instance — Smart Fill, Smart Assign, relation decisions, background
  // screening and the feedback review all read it. A decision model answers
  // typed questions over a structured state on OpenRouter's decisions
  // endpoint. The picker lists only models publishing the `decisions` output
  // modality, and the save probes the candidate before writing it. The
  // `jev_*` key names are historical, kept so existing rows carry over; Jev
  // stays the default.
  {
    key: DECISION_MODEL_CONFIG_KEY,
    kind: "model",
    fallback: "typesafe/jev-1.13",
    group: "decision",
    catalogCapability: "decision",
  },
];

/**
 * Provider × role matrix. OpenRouter is absent: its default is, by
 * definition, the platform setting of the same type. Empty fields of a generic
 * provider force the account to choose an id of its endpoint. The language
 * model takes one default per task tier (MIN-1097), each reading the
 * provider's former single default until it is saved.
 */
for (const provider of AGENT_PROVIDERS.filter((entry) => entry.id !== "openrouter")) {
  for (const modelKey of Object.values(ROLE_USAGE_KEYS)) {
    if (!providerSupportsModelKey(provider.id, modelKey)) continue;
    if (modelKey === ROLE_USAGE_KEYS.llm) {
      for (const tier of AI_TASK_TIERS) {
        const key = byokTierModelKey(provider.id, tier);
        LEGACY_KEYS[key] = [byokFeatureDefaultModelKey(provider.id, modelKey)];
        AI_MODEL_CONFIG_FIELDS.push({
          key,
          kind: "modelId",
          fallback: provider.defaultModel ?? "",
          group: "byok",
          catalogCapability: modelCatalogCapabilityForKey(modelKey),
          adminLabel: `${provider.label} · ${AI_TIER_MODEL_KEYS[tier]}`,
        });
        // Its reasoning level, for providers whose models' levels are known
        // (MIN-1097). Empty follows the instance's level for the tier; other
        // endpoints keep the instance's level.
        if (!isByokCatalogProvider(provider.id)) continue;
        AI_MODEL_CONFIG_FIELDS.push({
          key: byokTierReasoningKey(provider.id, tier),
          kind: "reasoning",
          fallback: "",
          group: "byok",
          adminLabel: `${provider.label} · ${AI_TIER_REASONING_KEYS[tier]}`,
        });
      }
      continue;
    }
    let fallback = provider.defaultModel ?? "";
    if (modelKey === "transcription_model") {
      // `gpt-4o-mini-transcribe` is deprecated since 2026-08-26 (shutdown
      // 2027-02-26); the OpenAI changelog names `gpt-transcribe` as its
      // replacement on the same /audio/transcriptions endpoint.
      fallback = provider.id === "openai"
        ? "gpt-transcribe"
        : provider.id === "google" ? "gemini-3.5-transcribe" : "";
    } else if (modelKey === "issue_embedding_model") {
      fallback =
        provider.id === "openai"
          ? "text-embedding-3-small"
          : provider.id === "google"
            ? "gemini-embedding-001"
            : "";
    }
    AI_MODEL_CONFIG_FIELDS.push({
      key: byokFeatureDefaultModelKey(provider.id, modelKey),
      kind: "modelId",
      fallback,
      group: "byok",
      catalogCapability: modelCatalogCapabilityForKey(modelKey),
      adminLabel: `${provider.label} · ${modelKey}`,
    });
  }
}

/** Display order of the dashboard sections. */
export const AI_MODEL_CONFIG_GROUPS: AiConfigGroup[] = [
  "assistant",
  "embeddings",
  "voice",
  "decision",
  "byok",
];

/** The retired rows a key still reads below its own, first match wins. */
export function legacyKeysOf(key: string): readonly string[] {
  return LEGACY_KEYS[key] ?? [];
}

/**
 * The bare id, without its ROUTING suffix — what we replay on after a failure.
 *
 * We only cut `:nitro`, `:floor`, `:exacto`. The colon also serves
 * to denote a pattern VARIANT (`…:free`, `…:thinking`), which is another
 * pattern, not a routing order: cutting it would replay a denial on the
 * paid variant, silently.
 */
export function stripModelSuffix(model: string): string {
  const cut = model.lastIndexOf(":");
  if (cut < 0) return model;
  return isModelSuffix(model.slice(cut + 1)) ? model.slice(0, cut) : model;
}

/** Fast membership check for the admin API (write allowlist). */
export const AI_MODEL_CONFIG_KEYS = new Set(AI_MODEL_CONFIG_FIELDS.map((f) => f.key));

export function getAiConfigField(key: string): AiConfigField | undefined {
  return AI_MODEL_CONFIG_FIELDS.find((f) => f.key === key);
}

/**
 * Default of a setting, to be used when the `app_config` line is absent or empty.
 *
 * Throws on an unknown key: this is a programming fault, not a case of
 * production — better to break on the first call than route silently du
 * traffic to `undefined`.
 */
export function aiModelFallback(key: string, tier?: AiTaskTier | null): string {
  const field = getAiConfigField(roleModelKey(key, tier));
  if (!field) throw new Error(`Unknown AI config key: ${key}`);
  return field.fallback;
}
