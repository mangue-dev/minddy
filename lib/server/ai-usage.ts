import "server-only";

import { randomUUID } from "node:crypto";
import { getServiceClient } from "@/lib/supabase-service";

// FORMES have lived apart since MIN-224 (see `ai-usage-shape.ts`): the loop
// agent needs it in the microVM, where this module — which writes in the key of
// service — has nothing to do. Re-exported here so nothing has to change
// d'import.
import {
  type AiFeature,
  type AiUsageBillTo,
} from "./ai-usage-shape";
import { FEATURE_TIERS, type AiRouting, type AiTaskTier } from "@/lib/ai-router";
import { computeCallCost } from "@/lib/server/ai-cost-estimate";

export type {
  AiFeature,
  AiUsageBillTo,
  NormalizedUsage,
  OpenRouterUsage,
} from "./ai-usage-shape";
export { parseOpenRouterUsage } from "./ai-usage-shape";

/**
 * LLM Cost Tracker — the SINGLE recording point for all IA calls.
 *
 * Each LLM call writes a line to `ai_usage`. Calls of the same agentic
 * action share a `runId` (see `newRunId`) → we can aggregate by call,
 * by run and by type (`feature`). The cost comes from the usage reported by
 * OpenRouter when adding `usage: { include: true }` to the request body.
 *
 * Calls made with a member's personal key (`keyMode: "byok"`, MIN-874) are
 * never written: the member pays the provider, so minddy keeps no trace of
 * them, neither for the quota nor for the instance's cost dashboard.
 *
 * RULE: `recordAiUsage` NEVER throw — cost tracking must never make
 * fail the AI feature who calls it (best effort, like `insertStatEvents`).
 */

/** A fresh run_id: to be generated once per user action (shared by its calls). */
export function newRunId(): string {
  return randomUUID();
}

/**
 * What a run spent, READ AT THE LEDGER (MIN-215) — all features combined.
 * The ledger lines are written call by call, so the sum stays true even when
 * the caller died halfway through.
 *
 * Returns `null` when the reading fails, never 0: a zero would be confused with
 * "this run has spent nothing" and would recharge the ceiling that we are trying to achieve hold.
 * The caller then falls back on what he has — at worst the behavior from before.
 */
export async function spentFromLedger(runId: string): Promise<number | null> {
  try {
    const service = getServiceClient();
    // Sum made IN BASE (`get_ai_run_spend`): a reading of lines would be
    // capped by PostgREST (1,000 by default) and would render, on a chatty run,
    // a silently low sum.
    const { data, error } = await service.rpc("get_ai_run_spend", { p_run_id: runId });
    if (error) {
      console.error("[ai-usage] get_ai_run_spend failed:", error.message);
      return null;
    }
    const spent = Number(data ?? 0);
    return Number.isFinite(spent) ? spent : null;
  } catch (err) {
    console.error("[ai-usage] get_ai_run_spend threw:", (err as Error).message);
    return null;
  }
}

/**
 * What one durable Numo operation spent across its parent turns, delegated
 * workers, summaries, web searches, and sandbox compute.
 */
export async function spentFromNumoOperation(turnId: string): Promise<number | null> {
  try {
    const service = getServiceClient();
    const { data, error } = await service.rpc("get_numo_operation_spend", {
      p_turn_id: turnId,
    });
    if (error) {
      console.error("[ai-usage] get_numo_operation_spend failed:", error.message);
      return null;
    }
    const spent = Number(data ?? 0);
    return Number.isFinite(spent) ? spent : null;
  } catch (err) {
    console.error(
      "[ai-usage] get_numo_operation_spend threw:",
      (err as Error).message,
    );
    return null;
  }
}

export interface AiUsageInput {
  runId: string;
  /** Index of the call in the run (0 for a single call). */
  seq?: number;
  feature: AiFeature;
  /** Who pays, and in what capacity. See `AiUsageBillTo`. */
  billTo: AiUsageBillTo;
  model?: string | null;
  /** DB default: 'openrouter'. Add 'vercel' for the compute sandbox. */
  provider?: string;
  /** Who paid for the LLM call. A `byok` call is dropped, never recorded. */
  keyMode?: "platform" | "byok";
  generationId?: string | null;
  promptTokens?: number | null;
  completionTokens?: number | null;
  totalTokens?: number | null;
  /**
 * Prompt caching (MIN-242): tokens RELEASED to the provider's cache, and tokens
 * that he has just written there. `undefined`/`null` = the vendor doesn't say anything about it,
 * which doesn't read like a cache that didn't bite.
 */
  cachedTokens?: number | null;
  cacheWriteTokens?: number | null;
  cost?: number | null;
  /**
 * Cost is CALCULATED, not reported by the provider (MIN-216) — an attempt to
 * abandoned stream (interrupt, cut, resume) is charged without
 * the `usage` object ever arriving. The line still counts: it's the
 * only way for the expense to enter the counters. But it stands out,
 * otherwise the finance admin would compare its margin to dollars never recorded.
 * A shared-AI call to a provider that returns no price (OpenAI, MIN-852) is
 * priced here from its tokens and flagged the same way.
 */
  estimated?: boolean;
  projectId?: string | null;
  conversationId?: string | null;
  /** Durable Numo operation shared by parent and delegated worker charges. */
  numoTurnId?: string | null;
  /** Routine whose occurrence is the durable Numo operation. */
  routineId?: string | null;
  /**
   * The task tier of a text call and how it was decided (MIN-1097). Absent,
   * a feature whose text calls share one fixed tier still records it
   * (`FEATURE_TIERS`); other rows record none.
   */
  routing?: AiRouting | null;
  /**
   * The Auto router's classifier answer (MIN-1131), on its own `ai_routing`
   * row only: the probability of each tier, its confidence and the tier that
   * ran. Numbers and tier names, never the request.
   */
  routingAnswer?: AiRoutingAnswerRecord | null;
}

/** The `ai_usage.routing_answer` column: what calibrates the Auto router. */
export interface AiRoutingAnswerRecord {
  light: number | null;
  standard: number | null;
  complex: number | null;
  confidence: number | null;
  tier: AiTaskTier;
}

/** Imputation reason written in base — 1:1 with the migration check. */
type BilledReason = "trigger" | "project_owner" | "platform" | "unattributed";

function toRow(input: AiUsageInput) {
  const seq = input.seq ?? 0;
  return {
    run_id: input.runId,
    seq,
    // Provider generation ids deduplicate retried inserts without collapsing
    // two real calls at the same logical sequence. Compute has no generation
    // id, so its stable run/feature/sequence identity is the fallback.
    idempotency_key: input.generationId
      ? `${input.provider ?? "openrouter"}:generation:${input.generationId}`
      : `${input.runId}:${input.feature}:${seq}`,
    // Preserve the original idempotency identity above when correcting the
    // display segment, so a retried search cannot create a second charge.
    feature: input.routineId && ["numo_chat", "web_search"].includes(input.feature)
      ? "routine_code"
      : input.feature,
    ...(input.provider ? { provider: input.provider } : {}),
    ...(input.keyMode ? { key_mode: input.keyMode } : {}),
    model: input.model ?? null,
    generation_id: input.generationId ?? null,
    prompt_tokens: input.promptTokens ?? null,
    completion_tokens: input.completionTokens ?? null,
    total_tokens: input.totalTokens ?? null,
    // Omitted when the supplier says nothing (MIN-242): same precaution as
    // `estimated` just below — a deployment that would precede its migration
    // would only lose the cache detail, never the line.
    ...(input.cachedTokens != null ? { cached_tokens: input.cachedTokens } : {}),
    ...(input.cacheWriteTokens != null ? { cache_write_tokens: input.cacheWriteTokens } : {}),
    cost: input.cost ?? null,
    // Omitted when it is false: the column has a base default, and a row
    // ordinary should owe NOTHING to a migration. If the code went to production
    // before it, only the estimated lines would be refused — not the ledger
    // integer, what an always-present field would have caused.
    ...(input.estimated ? { estimated: true } : {}),
    user_id: null as string | null,
    billed_reason: "unattributed" as BilledReason,
    project_id: input.projectId ?? null,
    conversation_id: input.conversationId ?? null,
    numo_turn_id: input.numoTurnId ?? null,
    routine_id: input.routineId ?? null,
    ...routingColumns(input),
    ...(input.routingAnswer ? { routing_answer: input.routingAnswer } : {}),
  };
}

/**
 * The Auto router's columns (MIN-1097), only when the row has a tier: a
 * deployment that preceded its migration then keeps writing every other row.
 */
function routingColumns(input: AiUsageInput): { model_tier?: string; routed_by?: string } {
  const featureTier = FEATURE_TIERS[input.feature];
  const routing = input.routing ?? (featureTier ? { tier: featureTier, routedBy: "task" as const } : null);
  return routing ? { model_tier: routing.tier, routed_by: routing.routedBy } : {};
}

/**
 * Providers that bill a call themselves and return its cost (OpenRouter), or
 * whose lines carry a cost computed elsewhere (Vercel machine time).
 */
const PROVIDERS_WITH_COST = new Set(["openrouter", "vercel"]);

/**
 * A shared-AI call to a provider that returns tokens and no price (MIN-852)
 * gets the cost those tokens have at the published prices, flagged as
 * computed. Without a known price the cost stays null: unknown, not free.
 */
async function withComputedCost(input: AiUsageInput): Promise<AiUsageInput> {
  const provider = input.provider ?? "openrouter";
  if (input.cost != null || PROVIDERS_WITH_COST.has(provider) || !input.model) return input;
  const cost = await computeCallCost(provider, input.model, {
    promptTokens: input.promptTokens ?? null,
    completionTokens: input.completionTokens ?? null,
    cachedTokens: input.cachedTokens ?? null,
    cacheWriteTokens: input.cacheWriteTokens ?? null,
  }).catch(() => null);
  return cost == null ? input : { ...input, cost, estimated: true };
}

/** PostgREST and Postgres codes of a column this database does not have yet. */
const MISSING_COLUMN_CODES = new Set(["PGRST204", "42703"]);

/**
 * Imputation of background jobs (MIN-87) — short cache of project owners.
 *
 * The usage budget is counted BY USER (`get_user_usage_since` filter on
 * `user_id`): a line without `user_id` therefore does not enter the counter of
 * anyone. However, the background passes (feedback review, smart-assign, embeddings
 * from the public board) are AUTHORIZED by the budget of the project owner
 * (`ownerHasUsageBudget`) — leaving them off the meter was tantamount to opening a
 * unlimited consumption next to the door that guards it. Hence `projectOwner`:
 * what MIN-131 removed was the automation, not the fallback itself.
 */
const OWNER_CACHE_TTL_MS = 60_000;
const ownerCache = new Map<string, { ownerId: string | null; expiresAt: number }>();

async function resolveProjectOwners(projectIds: string[]): Promise<Map<string, string | null>> {
  const now = Date.now();
  const resolved = new Map<string, string | null>();
  const missing: string[] = [];
  for (const id of new Set(projectIds)) {
    const cached = ownerCache.get(id);
    if (cached && cached.expiresAt > now) resolved.set(id, cached.ownerId);
    else missing.push(id);
  }
  if (missing.length === 0) return resolved;

  const service = getServiceClient();
  const { data } = await service.from("projects").select("id, owner_id").in("id", missing);
  for (const row of (data ?? []) as { id: string; owner_id: string | null }[]) {
    resolved.set(row.id, row.owner_id);
    ownerCache.set(row.id, { ownerId: row.owner_id, expiresAt: now + OWNER_CACHE_TTL_MS });
  }
  // Project not found: we memorize the absence so as not to re-query in a loop.
  for (const id of missing) {
    if (!resolved.has(id)) {
      resolved.set(id, null);
      ownerCache.set(id, { ownerId: null, expiresAt: now + OWNER_CACHE_TTL_MS });
    }
  }
  return resolved;
}

/**
 * Records one (or more) AI call(s) in the `ai_usage` ledger. Best-effort:
 * logs the error and swallows it — never interrupts the caller.
 *
 * The charge comes from `billTo` and nowhere else (MIN-131): a call
 * with trigger pays to trigger, a call without a nameable trigger must
 * ask the project owner, a call offered to a visitor without an account
 * is announced as `platform`, and anything that does not fall into any of the three is written as
 * `unattributed` — counted as no one, but logged in error.
 */
export async function recordAiUsage(
  input: AiUsageInput | AiUsageInput[]
): Promise<void> {
  // Personal-key usage belongs to the member alone (MIN-874): drop it before
  // anything is resolved or written.
  const kept = (Array.isArray(input) ? input : [input]).filter(
    (entry) => entry.keyMode !== "byok"
  );
  if (kept.length === 0) return;
  try {
    const inputs = await Promise.all(kept.map(withComputedCost));
    const rows = inputs.map(toRow);
    // The owners of the lines that request them, in a single request (short cache).
    const ownerRequests = inputs
      .map((i) => ("projectOwner" in i.billTo ? i.billTo.projectOwner : null))
      .filter((id): id is string => Boolean(id));
    const owners =
      ownerRequests.length > 0
        ? await resolveProjectOwners(ownerRequests)
        : new Map<string, string | null>();

    for (const [i, row] of rows.entries()) {
      const billTo = inputs[i].billTo;
      if ("userId" in billTo && billTo.userId) {
        row.user_id = billTo.userId;
        row.billed_reason = "trigger";
      } else if ("projectOwner" in billTo) {
        const ownerId = owners.get(billTo.projectOwner) ?? null;
        row.user_id = ownerId;
        row.billed_reason = ownerId ? "project_owner" : "unattributed";
        if (!ownerId) {
          // The fallback has been requested but there is no one to go to: the expense
          // output all counters. It's said, otherwise it's never seen.
          console.error(
            `[ai-usage] ${row.feature}: owner introuvable pour le projet ${billTo.projectOwner} — ligne non imputée`
          );
        }
      } else if ("platform" in billTo) {
        // Expense offered, decided: nothing to charge, and nothing to report.
        row.billed_reason = "platform";
      } else {
        const reason =
          "unattributed" in billTo ? billTo.unattributed : "déclencheur annoncé mais vide";
        console.error(`[ai-usage] ${row.feature}: ligne non imputée — ${reason}`);
      }
    }

    const service = getServiceClient();
    const insert = (batch: typeof rows) => service.from("ai_usage").upsert(batch, {
      onConflict: "idempotency_key",
      ignoreDuplicates: true,
    });
    let { error } = await insert(rows);
    // Code deployed before the classifier answer's migration (MIN-1131):
    // the row still counts, without the answer.
    if (error && MISSING_COLUMN_CODES.has(error.code ?? "") && rows.some((row) => "routing_answer" in row)) {
      ({ error } = await insert(rows.map(({ routing_answer: _answer, ...row }) => row)));
    }
    // Code deployed before the routing columns' migration (MIN-1097): the
    // spend still counts, without its tier.
    if (error && MISSING_COLUMN_CODES.has(error.code ?? "")) {
      ({ error } = await insert(rows.map(({ model_tier: _tier, routed_by: _routedBy, routing_answer: _answer, ...row }) => row)));
    }
    if (error) console.error("[ai-usage] insert failed:", error.message);
  } catch (err) {
    console.error("[ai-usage] insert threw:", (err as Error).message);
  }
}
