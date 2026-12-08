/**
 * The Auto router (MIN-1097): every text call of minddy runs the model of a
 * TASK TIER, and the router decides the tier.
 *
 * - The tiers are fixed in code: `light` (very simple or high-volume work),
 *   `standard` (everyday work) and `complex` (long, hard work). The
 *   administrator picks one model per tier (`llm_model_*` in `app_config`).
 * - Every text call type is filed here, once: either under a fixed tier, when
 *   its difficulty is known in advance (a conversation title is always
 *   light), or as `auto`, when it is not (a Numo turn can be a greeting or a
 *   week of planning). An `auto` call is classified per request by the
 *   decision model, with `heuristicTier` as the fallback.
 *
 * Pure module: shared by the admin dashboard, the member's usage page and the
 * server. Model ids are NOT written here: the tier fields of
 * `lib/ai-model-config.ts` hold them.
 */
import type { ByokModelKey } from "@/lib/ai-surfaces";

export const AI_TASK_TIERS = ["light", "standard", "complex"] as const;

export type AiTaskTier = (typeof AI_TASK_TIERS)[number];

export function isAiTaskTier(value: unknown): value is AiTaskTier {
  return typeof value === "string" && (AI_TASK_TIERS as readonly string[]).includes(value);
}

/** The `app_config` key holding each tier's model. */
export const AI_TIER_MODEL_KEYS: Record<AiTaskTier, string> = {
  light: "llm_model_light",
  standard: "llm_model_standard",
  complex: "llm_model_complex",
};

/**
 * The `app_config` key holding each tier's reasoning level: a turn of Numo
 * runs at the level of its tier. Fixed tasks keep their own cheap request
 * (MIN-1001).
 */
export const AI_TIER_REASONING_KEYS: Record<AiTaskTier, string> = {
  light: "llm_reasoning_level_light",
  standard: "llm_reasoning_level_standard",
  complex: "llm_reasoning_level_complex",
};

/**
 * The `app_config` key of a personal-key provider's default model for one
 * tier: `byok_default_<provider>_llm_model_<tier>`.
 */
export function byokTierModelKey(provider: string, tier: AiTaskTier): string {
  return `byok_default_${provider}_${AI_TIER_MODEL_KEYS[tier]}`;
}

/**
 * The `app_config` key of a personal-key provider's default reasoning level
 * for one tier: `byok_default_<provider>_llm_reasoning_level_<tier>`. Empty
 * follows the instance's level for the tier.
 */
export function byokTierReasoningKey(provider: string, tier: AiTaskTier): string {
  return `byok_default_${provider}_${AI_TIER_REASONING_KEYS[tier]}`;
}

/** The tier of a personal-key default model key, or null for any other key. */
export function tierOfByokConfigKey(key: string): AiTaskTier | null {
  if (!key.startsWith("byok_default_")) return null;
  return AI_TASK_TIERS.find((tier) => key.endsWith(`_${AI_TIER_MODEL_KEYS[tier]}`)) ?? null;
}

/** The tier of a personal-key default reasoning key, or null for any other key. */
export function tierOfByokReasoningKey(key: string): AiTaskTier | null {
  if (!key.startsWith("byok_default_")) return null;
  return AI_TASK_TIERS.find((tier) => key.endsWith(`_${AI_TIER_REASONING_KEYS[tier]}`)) ?? null;
}

const TIER_BY_MODEL_KEY = new Map<string, AiTaskTier>(
  AI_TASK_TIERS.map((tier) => [AI_TIER_MODEL_KEYS[tier], tier]),
);

/** The tier whose model `key` holds, or null for any other key. */
export function tierOfModelKey(key: string): AiTaskTier | null {
  return TIER_BY_MODEL_KEY.get(key) ?? null;
}

/** How the tier of a call was decided, as the ledger records it. */
export const AI_ROUTING_METHODS = ["task", "model", "heuristic"] as const;

/**
 * `task`: fixed by the call type; `model`: classified by the decision model;
 * `heuristic`: the pure fallback below decided.
 */
export type AiRoutingMethod = (typeof AI_ROUTING_METHODS)[number];

export interface AiRouting {
  tier: AiTaskTier;
  routedBy: AiRoutingMethod;
}

/** A call type's routing: a fixed tier, or `auto` to classify each request. */
export type AiTaskRoute = AiTaskTier | "auto";

/** Text call types that are not personal-key call types. */
export type OtherLlmCallKey = "faq_ask_model" | "merge_message_model" | "fallback_model";

/** Every call type that runs the language model. */
export type LlmCallKey =
  | Exclude<ByokModelKey, "issue_embedding_model" | "feedback_embedding_model" | "transcription_model">
  | OtherLlmCallKey;

/**
 * The action catalog: every text call type and its tier, decided upfront.
 * A new text call type must be filed here; `routeOfCallKey` throws on an
 * unknown one rather than guess.
 */
export const AI_TASK_ROUTES: Record<LlmCallKey, AiTaskRoute> = {
  // Numo's turns (chat, comments, routines): anything from a greeting to a
  // long plan, so each request is classified.
  assistant_model: "auto",
  // Short, structured or high-volume work.
  conversation_title_model: "light",
  numo_wake_model: "light",
  home_brief_model: "light",
  smart_assign_model: "light",
  smart_fill_model: "light",
  smart_fill_title_model: "light",
  issue_relation_model: "light",
  dictate_model: "light",
  merge_message_model: "light",
  // Reading and writing that a weak model gets visibly wrong.
  web_search_model: "standard",
  import_map_model: "standard",
  feedback_analysis_model: "standard",
  faq_ask_model: "standard",
  // Turning a whole brief into objectives and issues.
  brief_model: "complex",
  // Retired key, still resolvable: it ran the main model.
  fallback_model: "standard",
};

/** The tier an `auto` call runs when there is nothing to classify. */
export const AUTO_DEFAULT_TIER: AiTaskTier = "standard";

export function isLlmCallKey(key: string): key is LlmCallKey {
  return Object.prototype.hasOwnProperty.call(AI_TASK_ROUTES, key);
}

export function routeOfCallKey(key: LlmCallKey): AiTaskRoute {
  const route = AI_TASK_ROUTES[key];
  if (!route) throw new Error(`No task route for ${key}`);
  return route;
}

/** The tier a call type runs without classification. */
export function defaultTierOfCallKey(key: LlmCallKey): AiTaskTier {
  const route = routeOfCallKey(key);
  return route === "auto" ? AUTO_DEFAULT_TIER : route;
}

/**
 * The tier of a ledger feature whose text calls all share one fixed tier.
 * Features whose tier varies per request (Numo) or that also hold other
 * calls (dictation, voice feedback, the landing demo) are absent: their
 * callers write the tier on each text row.
 */
export const FEATURE_TIERS: Readonly<Record<string, AiTaskTier>> = {
  web_search: "standard",
  smart_assign: "light",
  smart_fill: "light",
  smart_triage: "light",
  feedback_classify: "standard",
  feedback_analyze: "standard",
  import_map: "standard",
  brief_split: "complex",
  faq_ask: "standard",
  issue_relation: "light",
  numo_wake: "light",
  numo_home_brief: "light",
  merge_message: "light",
};

/** What the router knows about an `auto` request. Counts, never content. */
export interface AiRoutingSignals {
  /** The request's text, as the user wrote it. */
  text: string;
  /** Where the request comes from. */
  surface: "chat" | "comment" | "routine" | "background";
  /** Earlier messages of the conversation. */
  priorMessages?: number;
  /** Files, images and pasted context attached to the request. */
  attachments?: number;
  /** Repository skills selected for the request. */
  skills?: number;
}

const COMPLEX_WORDS =
  /\b(plan|roadmap|architecture|refactor|migrat\w*|audit|analy[sz]\w*|strateg\w*|spec\w*|design|break (it|this) down|step[- ]by[- ]step|compare|investigat\w*|debug\w*|r[ée]dige|planifi\w*|analys\w*|strat[ée]gi\w*|d[ée]coupe|compar\w*|enqu[êe]t\w*)\b/i;

const LIGHT_REPLY =
  /^(ok(ay)?|merci|thanks?( you)?|thx|yes|no|oui|non|super|parfait|perfect|great|cool|nice|d'accord|top|ça marche|got it|👍|🙏)[\s.!?]*$/i;

/**
 * The rule-based fallback of the classifier: cheap, deterministic, and wrong
 * on the edges, which is why it only decides when the decision model cannot.
 * Long or multi-part requests, planning words, attachments and skills push
 * up; acknowledgements and one-liners stay light.
 */
export function heuristicTier(signals: AiRoutingSignals): AiTaskTier {
  const text = signals.text.trim();
  if (LIGHT_REPLY.test(text)) return "light";
  const words = text ? text.split(/\s+/).length : 0;
  const lines = text ? text.split(/\n+/).filter((line) => line.trim()).length : 0;
  const attachments = signals.attachments ?? 0;
  const skills = signals.skills ?? 0;
  let score = 0;
  if (words > 200) score += 2;
  else if (words > 60) score += 1;
  if (lines > 8) score += 1;
  if (COMPLEX_WORDS.test(text)) score += 1;
  if (attachments > 0) score += 1;
  if (skills > 0) score += 1;
  if (signals.surface === "routine") score += 1;
  if (score >= 3) return "complex";
  if (score >= 1) return "standard";
  return words <= 12 && attachments === 0 ? "light" : "standard";
}
