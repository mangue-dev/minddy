/**
 * The engine that answers AI decisions (MIN-980): Smart Fill, Smart Assign,
 * relations, background screening and the feedback review.
 *
 * - `model`: a decision model on OpenRouter's decisions endpoint (Jev by
 *   default), with the language model as fallback when it cannot answer
 *   confidently.
 * - `llm`: the language model answers directly. Decision models are rare
 *   outside OpenRouter, so this mode lets an instance or an account decide
 *   with any provider that serves a language model.
 *
 * The administrator sets the instance's engine (`decision_engine` in
 * `app_config`), which every account follows unless it chose its own.
 *
 * Pure module: shared by the admin dashboard, the account settings and the
 * server.
 */
import type { AgentProviderId } from "@/lib/agent-providers";
import { providerSupportsModelCapability } from "@/lib/model-catalog-capability";

export const DECISION_ENGINES = ["model", "llm"] as const;

export type DecisionEngine = (typeof DECISION_ENGINES)[number];

/** `app_config` key of the instance's engine. */
export const DECISION_ENGINE_CONFIG_KEY = "decision_engine";

export const DEFAULT_DECISION_ENGINE: DecisionEngine = "model";

/** Someone may be waiting in front of their screen: Jev's announced latency
 * is 70–500 ms, the ceiling absorbs a cold start without ever resembling a
 * retry window. The same budget applies to every decision model, and the
 * compatibility check refuses a model that cannot answer within it. */
export const DECISION_MODEL_TIMEOUT_MS = 5_000;

/** Why a decision-model call produced no usable answers. */
export type DecisionModelFailure =
  /** No OpenRouter key can carry the call (no BYOK, managed AI off). */
  | "no_key"
  /** The endpoint answered an error status (unknown model, refused body…). */
  | "http"
  /** No answer within `DECISION_MODEL_TIMEOUT_MS`. */
  | "timeout"
  /** The request never completed (DNS, TLS, reset). */
  | "network"
  /** An answer came back but failed the spec's strict validation. */
  | "invalid_response";

export function isDecisionEngine(value: unknown): value is DecisionEngine {
  return typeof value === "string" && (DECISION_ENGINES as readonly string[]).includes(value);
}

/** A stored value, or the default when it is unset or unknown. */
export function toDecisionEngine(value: string | null | undefined): DecisionEngine {
  const trimmed = value?.trim();
  return isDecisionEngine(trimmed) ? trimmed : DEFAULT_DECISION_ENGINE;
}

/**
 * Whether an account credential of this provider can answer decisions with
 * this engine. Only OpenRouter publishes the decisions endpoint; any provider
 * that serves a language model on the server can answer as an LLM.
 */
export function providerServesDecisions(provider: AgentProviderId, engine: DecisionEngine): boolean {
  if (engine === "model") return provider === "openrouter";
  return providerSupportsModelCapability(provider, "text");
}

/**
 * The engine the instance's decisions really run (MIN-1183). The decision
 * model only runs through OpenRouter: when the instance AI has providers but
 * none of them serves it (Anthropic alone, for example), decisions go to the
 * language model, whatever was saved, so Smart Fill, Smart Assign and triage
 * keep working without the administrator touching anything. An instance
 * without providers keeps its saved engine: its members decide on their own keys.
 */
export function effectiveDecisionEngine(
  stored: string | null | undefined,
  providers: readonly AgentProviderId[],
): DecisionEngine {
  const engine = toDecisionEngine(stored);
  return engine === "model" && !decisionModelServed(providers) ? "llm" : engine;
}

/** Whether a provider of the instance serves the decision model; no providers reads as served. */
export function decisionModelServed(providers: readonly AgentProviderId[]): boolean {
  return providers.length === 0 || providers.some((provider) => providerServesDecisions(provider, "model"));
}
