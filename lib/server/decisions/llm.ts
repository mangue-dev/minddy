import "server-only";

import type { ByokModelKey } from "@/lib/ai-surfaces";
import type { ReasoningLevel } from "@/lib/agent-reasoning";
import type { AiRouting } from "@/lib/ai-router";
import type { AiFeature } from "@/lib/server/ai-usage-shape";
import { loadOpenRouterIndex } from "@/lib/server/agent/openrouter-index";
import { forcedToolCall } from "@/lib/server/feedback/forced-tool-call";
import { resolveConfiguredModel } from "@/lib/server/model-config";
import { clamp01, type DecisionAnswers, type DecisionSpec } from "@/lib/server/decisions/types";
import type { DecisionCallContext } from "@/lib/server/decisions/decision-model";

/**
 * The LLM adapter of the decision layer (MIN-562): the fallback pass, built
 * on `forcedToolCall()` and the EXISTING per-use-case tools (`fill_issue`,
 * `choose_assignee`, `review_feedback`). The prompts and tool schemas ride
 * in the spec, produced verbatim by the builders of `prepare.ts` — MIN-562
 * changes nothing to them, so a fallback decision behaves exactly like the
 * pass it replaces. Aligning them later on the System One question format
 * (for fair model/LLM comparisons in MIN-567) is an open option.
 *
 * The mapping is strict, as in the passes today: a value outside the spec's
 * options is dropped, a missing argument simply produces no answer — the
 * use case's pure policy (`sanitizeSmartFill`, `decideFeedbackReview`, …)
 * decides what a missing answer is worth. `null` on any failure; the use
 * case then applies its own degradation.
 */

interface LlmPassProfile {
  modelKey: ByokModelKey;
  feature: AiFeature;
  xTitle: string;
  logPrefix: string;
  maxTokens?: number;
  timeoutMs?: number;
  reasoning?: ReasoningLevel;
  preferNonReasoning?: boolean;
}

/**
 * The output ceiling of a decision. The answer itself takes a few hundred
 * tokens, but a model that must reason counts its reasoning here too, even at
 * low effort: at 1,024 it could reach the ceiling before the tool call and the
 * decision was lost after being paid for (MIN-1392). Only generated tokens are
 * billed, so the margin costs nothing.
 */
export const DECISION_MAX_TOKENS = 4_096;

/** The existing pass of each use case, unchanged (model, tool, billing feature). */
const LLM_PASSES: Record<DecisionSpec["useCase"], LlmPassProfile> = {
  smart_fill: {
    modelKey: "smart_fill_model",
    feature: "smart_fill",
    xTitle: "minddy Smart-fill",
    logPrefix: "smart-fill",
    // Reasoning tokens share the output budget with the four-field tool call.
    // Disable optional reasoning when supported; otherwise request low effort.
    maxTokens: DECISION_MAX_TOKENS,
    reasoning: "low",
    preferNonReasoning: true,
    // Someone is waiting in front of their screen: the same ceiling as the pass.
    timeoutMs: 20_000,
  },
  smart_assign: {
    modelKey: "smart_assign_model",
    feature: "smart_assign",
    xTitle: "Smart Fill assignment (minddy)",
    logPrefix: "[smart-assign]",
    maxTokens: DECISION_MAX_TOKENS,
  },
  feedback_review: {
    modelKey: "feedback_analysis_model",
    feature: "feedback_classify",
    xTitle: "Feedback Review (minddy)",
    logPrefix: "[feedback-review]",
    maxTokens: DECISION_MAX_TOKENS,
  },
  // Smart Fill relations (MIN-717): runs after the save, nobody waits on it.
  issue_relations: {
    modelKey: "issue_relation_model",
    feature: "issue_relation",
    xTitle: "minddy Smart-fill relations",
    logPrefix: "[issue-relations]",
    maxTokens: DECISION_MAX_TOKENS,
    reasoning: "low",
    preferNonReasoning: true,
    timeoutMs: 30_000,
  },
  // Background Numo (MIN-928): one call per due batch of events, nobody waits.
  numo_wake: {
    modelKey: "numo_wake_model",
    feature: "numo_wake",
    xTitle: "minddy Numo wake",
    logPrefix: "[numo-wake]",
    maxTokens: DECISION_MAX_TOKENS,
    reasoning: "low",
    preferNonReasoning: true,
    timeoutMs: 30_000,
  },
  // The Auto router (MIN-1097) only asks the decision model and never takes
  // this pass: a router that waited on a language model would delay every
  // turn twice. Kept for the type, on a light text call type.
  task_routing: {
    modelKey: "conversation_title_model",
    feature: "ai_routing",
    xTitle: "minddy Auto router",
    logPrefix: "[ai-router]",
    maxTokens: 256,
    reasoning: "low",
    preferNonReasoning: true,
    timeoutMs: 5_000,
  },
};

/** One allowed-value check for a choice answer. */
function choiceAnswer(
  raw: unknown,
  allowed: string[]
): { value: string; probability: null; confidence: null } | null {
  return typeof raw === "string" && allowed.includes(raw)
    ? { value: raw, probability: null, confidence: null }
    : null;
}

/**
 * Raw tool arguments → decision answers, per use case. The keys mirror the
 * tool arguments, which the builders made identical to the question keys;
 * the special cases are the ones the passes already handle today.
 */
export function mapLlmAnswers(spec: DecisionSpec, raw: Record<string, unknown>): DecisionAnswers {
  const question = (key: string): DecisionSpec["questions"][number] | undefined =>
    spec.questions.find((q) => q.key === key);
  const options = (key: string): string[] => {
    const q = question(key);
    if (!q || (q.kind !== "single_choice" && q.kind !== "multi_choice")) return [];
    return q.options.map((o) => o.value);
  };
  const answers: DecisionAnswers = {};

  switch (spec.useCase) {
    case "issue_relations": {
      // One verdict enum per candidate question; anything else is silence.
      for (const q of spec.questions) {
        const verdict = choiceAnswer(raw[q.key], options(q.key));
        if (verdict) answers[q.key] = verdict;
      }
      break;
    }
    case "numo_wake": {
      if (typeof raw.wake === "boolean") {
        answers.wake = { value: raw.wake, probability: null, confidence: null };
      }
      const reason = choiceAnswer(raw.reason, options("reason"));
      if (reason) answers.reason = reason;
      const allowed = options("event_ids");
      if (Array.isArray(raw.event_ids)) {
        const picked = raw.event_ids
          .map((id) => (typeof id === "number" ? String(id) : id))
          .filter((id): id is string => typeof id === "string" && allowed.includes(id));
        // Ids picked then all filtered out were garbage, not a verdict.
        if (picked.length === 0 && raw.event_ids.length > 0) break;
        answers.event_ids = { value: [...new Set(picked)], probability: null, confidence: null };
      }
      break;
    }
    case "smart_fill": {
      const priority = choiceAnswer(raw.priority, options("priority"));
      if (priority) answers.priority = priority;
      const effort = choiceAnswer(raw.effort, options("effort"));
      if (effort) answers.effort = effort;
      const objective = choiceAnswer(raw.objective_id, options("objective_id"));
      if (objective) answers.objective_id = objective;
      const allowedCategories = options("category_ids");
      const categoryQuestion = question("category_ids");
      const max =
        categoryQuestion?.kind === "multi_choice" ? categoryQuestion.maxSelections : 0;
      if (allowedCategories.length > 0 && Array.isArray(raw.category_ids)) {
        const picked = raw.category_ids.filter(
          (id): id is string => typeof id === "string" && allowedCategories.includes(id)
        );
        // An EMPTY selection is a verdict — "nothing fits" — never silence:
        // the tool schema REQUIRES the argument, so a missing key is silence
        // and an empty array is a judged "no category". But ids picked then
        // ALL filtered out were garbage, not a verdict — that stays silence
        // (the sanitizer's own reading). The shadow comparison (MIN-567)
        // reads the difference; the use case's policy still decides what an
        // empty list is worth on the write side.
        if (picked.length === 0 && raw.category_ids.length > 0) break;
        const ids = [...new Set(picked)].slice(0, max);
        answers.category_ids = { value: ids, probability: null, confidence: null };
      }
      break;
    }
    case "task_routing": {
      const tier = choiceAnswer(raw.tier, options("tier"));
      if (tier) answers.tier = tier;
      break;
    }
    case "smart_assign": {
      const assignee = choiceAnswer(raw.user_id, options("user_id"));
      if (assignee) answers.user_id = assignee;
      break;
    }
    case "feedback_review": {
      // A missing boolean reads "no" — exactly what the pass does today
      // (`args.is_junk === true`); the moderation is fail-safe by construction.
      answers.is_junk = { value: raw.is_junk === true, probability: null, confidence: null };
      answers.is_sensitive = { value: raw.is_sensitive === true, probability: null, confidence: null };
      const sensitivity = choiceAnswer(
        typeof raw.sensitivity_kind === "string" && raw.sensitivity_kind
          ? raw.sensitivity_kind
          : "none",
        options("sensitivity_kind")
      );
      if (sensitivity) answers.sensitivity_kind = sensitivity;
      // A null duplicate is a real verdict ("no duplicate"): the "none"
      // sentinel carries it, the confidence rides on the same answer.
      const duplicateRaw =
        typeof raw.duplicate_of === "string" && raw.duplicate_of ? raw.duplicate_of : "none";
      const duplicate = choiceAnswer(duplicateRaw, options("duplicate_of"));
      if (duplicate) {
        answers.duplicate_of = { ...duplicate, confidence: clamp01(raw.confidence) };
      }
      const allowedCategories = options("category_ids");
      if (allowedCategories.length > 0 && Array.isArray(raw.category_ids)) {
        // Empty selection = an explicit "no category fits"; ids picked then
        // all filtered out stay silence (same reading as smart_fill above).
        const picked = raw.category_ids.filter(
          (id): id is string => typeof id === "string" && allowedCategories.includes(id)
        );
        if (picked.length === 0 && raw.category_ids.length > 0) break;
        const ids = [...new Set(picked)];
        answers.category_ids = { value: ids, probability: null, confidence: null };
      }
      break;
    }
  }
  return answers;
}

/**
 * Start loading the model catalog while the decision model answers (MIN-687), so a
 * fallback on a fresh instance already knows whether reasoning can be
 * disabled. Fire-and-forget: `forcedToolCall` shares the in-flight load and
 * bounds any remaining wait itself.
 */
export function warmLlmDecision(spec: DecisionSpec): void {
  if (!LLM_PASSES[spec.useCase].preferNonReasoning) return;
  void loadOpenRouterIndex().catch(() => {});
}

/**
 * One LLM decision: resolve the use case's configured model, replay the pass
 * verbatim through `forcedToolCall`, map the answer. `null` on any failure —
 * the use case applies its own degradation, never the user waits for a retry
 * here.
 *
 * When the language model is the account's decision engine (MIN-980), the
 * provider and model of the account's decisions in `ctx.route` replace the
 * language model's route.
 *
 * A decision is short, structured work: whatever its use case, the language
 * model answers it on the simple tasks tier (MIN-1097).
 */
export async function runLlmDecision(
  spec: DecisionSpec,
  ctx: DecisionCallContext
): Promise<DecisionAnswers | null> {
  const profile = LLM_PASSES[spec.useCase];
  const routing: AiRouting = { tier: "light", routedBy: "task" };
  const { model } = await resolveConfiguredModel(profile.modelKey, routing.tier).catch(() => ({ model: null }));
  if (!model) return null;
  const args = await forcedToolCall(
    model,
    spec.llm.systemPrompt,
    spec.llm.userMessage,
    spec.llm.toolName,
    spec.llm.parameters,
    {
      xTitle: profile.xTitle,
      logPrefix: profile.logPrefix,
      modelKey: profile.modelKey,
      routing,
      ...(profile.maxTokens !== undefined ? { maxTokens: profile.maxTokens } : {}),
      ...(profile.timeoutMs !== undefined ? { timeoutMs: profile.timeoutMs } : {}),
      ...(profile.reasoning !== undefined ? { reasoning: profile.reasoning } : {}),
      ...(profile.preferNonReasoning ? { preferNonReasoning: true } : {}),
      ...(ctx.route?.engine === "llm" && ctx.route.provider
        ? { provider: ctx.route.provider, modelOverride: ctx.route.model }
        : {}),
      record: {
        // The shadow replay (MIN-567) overrides the feature so the sampling
        // delta does not read as a real pass of the use case.
        feature: ctx.feature ?? profile.feature,
        runId: ctx.runId,
        seq: ctx.seq,
        billTo: ctx.billTo,
        projectId: ctx.projectId ?? null,
      },
    }
  );
  if (!args) return null;
  return mapLlmAnswers(spec, args);
}
