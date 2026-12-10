import "server-only";

import {
  DEFAULT_ROUTING_CONFIDENCE_FLOOR,
  heuristicTier,
  isAiTaskTier,
  routeFromClassifier,
  tierProbability,
  type AiRouting,
  type AiRoutingSignals,
  type AiTaskTier,
  type AiTierAnswer,
} from "@/lib/ai-router";
import { newRunId, type AiRoutingAnswerRecord } from "@/lib/server/ai-usage";
import { getAppConfigValues } from "@/lib/server/app-config";
import { callDecisionModel } from "@/lib/server/decisions/decision-model";
import { resolveDecisionRoute } from "@/lib/server/decisions/engine";
import type { DecisionAnswers, DecisionSpec } from "@/lib/server/decisions/types";

/**
 * The Auto router's classifier (MIN-1097): files a request whose difficulty
 * is unknown under a task tier, before the model that answers it is chosen.
 *
 * The decision model answers ONE typed question over counts and an excerpt
 * of the request, with a probability for each tier. It runs inside a short
 * budget because someone waits on the answer. `routeFromClassifier` turns its
 * answer into a tier, hesitation included (MIN-1131); on a timeout, a refusal,
 * an invalid answer, an account whose decisions run on a language model, or
 * no key at all, `heuristicTier` decides. There is no language-model
 * fallback: routing must never cost a second model call before the first
 * token.
 */

/** Someone waits for the first token: the classifier gets this long, not more. */
export const ROUTING_TIMEOUT_MS = 2_500;

/** The excerpt of the request the decision model reads. */
const MAX_EXCERPT_CHARS = 2_000;

/** At most this many words with nothing attached: a reply, not a task. */
const TRIVIAL_WORDS = 3;

const TIER_OPTIONS: Array<{ value: AiTaskTier; label: string; description: string }> = [
  {
    value: "light",
    label: "Simple",
    description: "A short reply, an acknowledgement, a lookup or a one-step change.",
  },
  {
    value: "standard",
    label: "Standard",
    description: "Everyday work: answer a question, write or edit a few items, summarize.",
  },
  {
    value: "complex",
    label: "Complex",
    description:
      "Long or hard work: plan a project, analyze or compare at length, many steps or files, careful reasoning.",
  },
];

/**
 * A background wake's counts ride beside its event list (MIN-1131). Replacing
 * the list with a summary of the counts ("act on 40 events") read as a large
 * task and drew confident complex answers on the calibration set; the list
 * itself does not.
 */
export function buildRoutingSpec(signals: AiRoutingSignals): DecisionSpec {
  const background = signals.background;
  const text = signals.text.trim();
  return {
    useCase: "task_routing",
    state: {
      request: text.length > MAX_EXCERPT_CHARS ? `${text.slice(0, MAX_EXCERPT_CHARS)}…` : text,
      request_words: text ? text.split(/\s+/).length : 0,
      surface: signals.surface,
      earlier_messages: signals.priorMessages ?? 0,
      attachments: signals.attachments ?? 0,
      selected_skills: signals.skills ?? 0,
      ...(background
        ? {
            background_events: background.events,
            background_event_types: background.eventTypes,
            background_reason: background.reason,
            standing_instructions: background.instructions,
          }
        : {}),
    },
    questions: [
      {
        key: "tier",
        kind: "single_choice",
        label: "How demanding is this request for an AI assistant working in an issue tracker?",
        options: TIER_OPTIONS,
      },
    ],
    llm: {
      toolName: "route_task",
      parameters: {
        type: "object",
        properties: { tier: { type: "string", enum: TIER_OPTIONS.map((option) => option.value) } },
        required: ["tier"],
      },
      systemPrompt: "Classify how demanding the request is.",
      userMessage: text.slice(0, MAX_EXCERPT_CHARS),
    },
  };
}

/** The classifier's answer to the tier question, or null when it gave none. */
export function tierAnswerOf(answers: DecisionAnswers): AiTierAnswer | null {
  const answer = answers.tier;
  if (!answer || !isAiTaskTier(answer.value)) return null;
  const distribution = answer.optionProbabilities;
  const probabilities = distribution
    ? Object.fromEntries(Object.entries(distribution).filter(([tier]) => isAiTaskTier(tier)))
    : null;
  return {
    tier: answer.value,
    probabilities: probabilities && Object.keys(probabilities).length > 0 ? probabilities : null,
    confidence: answer.confidence ?? answer.probability ?? null,
  };
}

/** What the ledger keeps of one classification: numbers and tiers only. */
function answerRecord(answer: AiTierAnswer, tier: AiTaskTier): AiRoutingAnswerRecord {
  const p = (value: AiTaskTier) => (answer.probabilities ? answer.probabilities[value] ?? 0 : null);
  return {
    light: p("light"),
    standard: p("standard"),
    complex: p("complex"),
    confidence: answer.confidence,
    tier,
  };
}

/** `ai_routing_confidence_floor` in `app_config`, 0–1; the calibrated default otherwise. */
export async function loadRoutingConfidenceFloor(): Promise<number> {
  const cfg = await getAppConfigValues(["ai_routing_confidence_floor"])
    .catch(() => ({}) as Record<string, string | null>);
  const value = Number.parseFloat(cfg["ai_routing_confidence_floor"] ?? "");
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_ROUTING_CONFIDENCE_FLOOR;
}

/** Why the classifier's answer did not decide: the rules did. */
type FallbackReason = "no_key" | "http" | "timeout" | "network" | "invalid_response" | "no_tier" | "error";

/** One line per request the rules decided: the reason and their tier, never the request. */
function logFallback(reason: FallbackReason, tier: AiTaskTier, detail?: string): void {
  console.warn(`[ai-router] fallback reason=${reason} tier=${tier}${detail ? `: ${detail}` : ""}`);
}

/** The classifier's numbers for a log line. */
export function describeTierAnswer(answer: AiTierAnswer): string {
  const p = (tier: AiTaskTier) => tierProbability(answer, tier).toFixed(2);
  return `light=${p("light")} standard=${p("standard")} complex=${p("complex")} confidence=${answer.confidence?.toFixed(2) ?? "none"}`;
}

/**
 * The tier of one `auto` request. Never throws: any failure reads as the
 * heuristic's tier.
 */
export async function routeAutoTask(input: {
  /** The account that pays; null for a call that bills no account. */
  userId: string | null;
  signals: AiRoutingSignals;
  projectId?: string | null;
}): Promise<AiRouting> {
  const heuristic: AiRouting = { tier: heuristicTier(input.signals), routedBy: "heuristic" };
  const words = input.signals.text.trim().split(/\s+/).filter(Boolean).length;
  if (words <= TRIVIAL_WORDS && !input.signals.attachments && !input.signals.skills && !input.signals.background) {
    return heuristic;
  }
  try {
    const [route, floor] = await Promise.all([
      resolveDecisionRoute(input.userId),
      loadRoutingConfidenceFloor(),
    ]);
    if (route.engine !== "model") return heuristic;
    const call = await callDecisionModel(
      buildRoutingSpec(input.signals),
      {
        runId: newRunId(),
        seq: 0,
        billTo: input.userId ? { userId: input.userId } : { platform: "auto router" },
        projectId: input.projectId ?? null,
        feature: "ai_routing",
        route,
        routingAnswer: (answers) => {
          const answer = tierAnswerOf(answers);
          const options = { floor, background: input.signals.surface === "background" };
          return answer ? answerRecord(answer, routeFromClassifier(answer, options).tier) : null;
        },
      },
      { timeoutMs: ROUTING_TIMEOUT_MS },
    );
    if (!call.ok) {
      logFallback(call.reason, heuristic.tier);
      return heuristic;
    }
    const answer = tierAnswerOf(call.answers);
    if (!answer) {
      logFallback("no_tier", heuristic.tier);
      return heuristic;
    }
    const routing = routeFromClassifier(answer, { floor, background: input.signals.surface === "background" });
    // Set aside, not discarded: the tier comes from the two most probable
    // ones, or the complex tier was refused (MIN-1131).
    if ((answer.confidence ?? 0) < floor || routing.tier !== answer.tier) {
      console.info(`[ai-router] hesitant ${describeTierAnswer(answer)} picked=${answer.tier} tier=${routing.tier}`);
    }
    return routing;
  } catch (error) {
    logFallback("error", heuristic.tier, (error as Error).message);
    return heuristic;
  }
}
