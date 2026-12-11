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
 *   decision model (`routeFromClassifier` reads its answer), with
 *   `heuristicTier` as the fallback when it gives none.
 *
 * Pure module: shared by the admin dashboard, the member's usage page and the
 * server. Model ids are NOT written here: the tier fields of
 * `lib/ai-model-config.ts` hold them.
 */
import { FEATURE_TIER_BY_ID } from "@/lib/ai-features";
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
export const FEATURE_TIERS: Readonly<Record<string, AiTaskTier>> = FEATURE_TIER_BY_ID;

/**
 * What a background wake asks of Numo (MIN-1131). Its first message is a
 * generated list of events, whose length says how many events arrived, not
 * how hard the work is: the router reads these counts instead.
 */
export interface AiBackgroundSignals {
  /** Events the wake kept. */
  events: number;
  /** Distinct kinds among them (`issue.status_changed`, `mention.received`…). */
  eventTypes: number;
  /** Why the wake triage woke Numo (`concerns_user`, `memory_instruction`…). */
  reason: string;
  /** The user's memories Numo reads with the events: standing instructions. */
  instructions: number;
}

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
  /** A background wake's own signals, in place of its generated text. */
  background?: AiBackgroundSignals;
}

const COMPLEX_WORDS =
  /\b(plan|roadmap|architecture|refactor|migrat\w*|audit|analy[sz]\w*|strateg\w*|spec\w*|design|break (it|this) down|step[- ]by[- ]step|compare|investigat\w*|debug\w*|r[ée]dige|planifi\w*|analys\w*|strat[ée]gi\w*|d[ée]coupe|compar\w*|enqu[êe]t\w*)\b/i;

const LIGHT_REPLY =
  /^(ok(ay)?|merci|thanks?( you)?|thx|yes|no|oui|non|super|parfait|perfect|great|cool|nice|d'accord|top|ça marche|got it|👍|🙏)[\s.!?]*$/i;

/**
 * The rule-based fallback of the classifier: cheap, deterministic, and wrong
 * on the edges, which is why it only decides when the decision model gives no
 * answer at all. Long or multi-part requests, planning words, attachments and
 * skills push up; acknowledgements and one-liners stay light.
 *
 * A background turn stays standard: its text is a generated event list whose
 * length the rules would read as a long request (MIN-1131), and it works
 * within fixed rules. Only a confident classifier sends it elsewhere.
 */
export function heuristicTier(signals: AiRoutingSignals): AiTaskTier {
  if (signals.surface === "background") return "standard";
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

/** The classifier's answer to "which tier?" (MIN-1131). */
export interface AiTierAnswer {
  /** The tier it picked: its most probable one. */
  tier: AiTaskTier;
  /** P(tier) of each tier, when the classifier gives them. */
  probabilities: Partial<Record<AiTaskTier, number>> | null;
  /** How sure it is of `tier`, 0–1; null when it says nothing. */
  confidence: number | null;
}

/**
 * Under this confidence the classifier hesitates, and the tier comes from its
 * two most probable tiers rather than from its pick alone. Calibrated on
 * MIN-1131's request set: a three-way answer sits lower than a yes/no one, so
 * this is below the floor of the other decisions (`jev_confidence_floor`).
 * `ai_routing_confidence_floor` in `app_config` overrides it.
 */
export const DEFAULT_ROUTING_CONFIDENCE_FLOOR = 0.5;

/**
 * The complex tier runs only when the classifier gives it at least this
 * probability, whatever else decides: it costs several times the others.
 */
export const COMPLEX_MIN_PROBABILITY = 0.35;

const TIER_RANK: Record<AiTaskTier, number> = { light: 0, standard: 1, complex: 2 };

/** P(tier) in `answer`; without a distribution, its confidence in its own pick. */
export function tierProbability(answer: AiTierAnswer, tier: AiTaskTier): number {
  if (answer.probabilities) return answer.probabilities[tier] ?? 0;
  return tier === answer.tier ? answer.confidence ?? 0 : 0;
}

/**
 * The tier of a request the classifier answered (MIN-1131). Confident, its
 * pick runs. Hesitant, the higher of its two most probable tiers runs: it
 * mostly hesitates between two neighbours, and a tier too low fails the
 * request where one too high only costs more. In every case the complex tier
 * needs `COMPLEX_MIN_PROBABILITY`, standard otherwise, so nothing escalates a
 * request the classifier itself does not see as complex. A background turn
 * needs a confident complex pick: it works within fixed rules, nobody waits
 * on it, and a hesitation over a long event list is not a hard task. Pure.
 */
export function routeFromClassifier(
  answer: AiTierAnswer,
  options: { floor?: number; background?: boolean } = {},
): AiRouting {
  const floor = options.floor ?? DEFAULT_ROUTING_CONFIDENCE_FLOOR;
  const confident = (answer.confidence ?? 0) >= floor;
  const ranked = [...AI_TASK_TIERS]
    .filter((tier) => tierProbability(answer, tier) > 0 || tier === answer.tier)
    .sort((a, b) => tierProbability(answer, b) - tierProbability(answer, a)
      || Number(b === answer.tier) - Number(a === answer.tier));
  let tier = answer.tier;
  if (!confident && ranked.length >= 2) {
    const [first, second] = ranked as [AiTaskTier, AiTaskTier];
    tier = TIER_RANK[first] >= TIER_RANK[second] ? first : second;
  }
  // Refused, the complex tier steps down one tier: the classifier still saw
  // more than a simple request.
  const refused = tierProbability(answer, "complex") < COMPLEX_MIN_PROBABILITY || (options.background && !confident);
  if (tier === "complex" && refused) tier = "standard";
  return { tier, routedBy: "model" };
}
