import "server-only";

import {
  heuristicTier,
  isAiTaskTier,
  type AiRouting,
  type AiRoutingSignals,
  type AiTaskTier,
} from "@/lib/ai-router";
import { newRunId } from "@/lib/server/ai-usage";
import { callDecisionModel } from "@/lib/server/decisions/decision-model";
import { resolveDecisionRoute } from "@/lib/server/decisions/engine";
import { loadDecisionModelSettings } from "@/lib/server/decisions/runner";
import type { DecisionSpec } from "@/lib/server/decisions/types";

/**
 * The Auto router's classifier (MIN-1097): files a request whose difficulty
 * is unknown under a task tier, before the model that answers it is chosen.
 *
 * The decision model answers ONE typed question over counts and an excerpt
 * of the request. It runs inside a short budget because someone waits on
 * the answer; on a timeout, a refusal, an answer under the confidence floor,
 * an account whose decisions run on a language model, or no key at all,
 * `heuristicTier` decides. There is no language-model fallback: routing must
 * never cost a second model call before the first token.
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

export function buildRoutingSpec(signals: AiRoutingSignals): DecisionSpec {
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
  if (words <= TRIVIAL_WORDS && !input.signals.attachments && !input.signals.skills) return heuristic;
  try {
    const [route, settings] = await Promise.all([
      resolveDecisionRoute(input.userId),
      loadDecisionModelSettings(),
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
      },
      { timeoutMs: ROUTING_TIMEOUT_MS },
    );
    if (!call.ok) return heuristic;
    const answer = call.answers.tier;
    const confidence = answer?.confidence ?? answer?.probability ?? null;
    if (!answer || !isAiTaskTier(answer.value)) return heuristic;
    if (confidence !== null && confidence < settings.confidenceFloor) return heuristic;
    return { tier: answer.value, routedBy: "model" };
  } catch (error) {
    console.warn("[ai-router] classification failed:", (error as Error).message);
    return heuristic;
  }
}
