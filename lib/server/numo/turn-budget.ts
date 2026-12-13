import "server-only";

import { type ResolvedAiRuntime } from "@/lib/server/ai-runtime";
import { spentFromNumoOperation } from "@/lib/server/ai-usage";
import { budgetReadFailedOpen, ensureUsageBudget, getUserUsage } from "@/lib/server/usage";
import { nextBillingPlanId } from "@/lib/billing-plans";
import { isManagedAiEnabled } from "@/lib/managed-services";
import { isBudgetExhausted } from "@/lib/usage-math";
import { NumoUsageExhaustedError } from "./turn-types";
import type { NumoTurn } from "./turn-types";

/**
 * OpenRouter refused the account's own key at its cap (MIN-761): the turn ends
 * the way the pre-flight ends it, never on the provider's error.
 */
export async function providerCapExhausted(turn: NumoTurn): Promise<NumoUsageExhaustedError> {
  const usage = await getUserUsage(turn.user_id).catch(() => null);
  return new NumoUsageExhaustedError({
    cause: "account",
    percent: 100,
    resetsAt: usage?.period.end ?? null,
    // A self-hosted instance's usage plan (MIN-864) has no paid plan above it.
    nextPlanId: usage && isManagedAiEnabled() ? nextBillingPlanId(usage.billing.plan.id) : null,
    byok: false,
    routineId: turn.intent.routineId ?? null,
  });
}

export async function ensureNumoOperationBudget(
  turn: NumoTurn,
  runtime: ResolvedAiRuntime,
): Promise<void> {
  if (!isManagedAiEnabled()) {
    // A usage plan of a self-hosted instance (MIN-864) caps the rounds the
    // instance AI runs, as the pre-flight does; the turn's caller turns its
    // refusal into the same usage card (`providerCapExhausted`).
    if (runtime.mode === "platform") await ensureUsageBudget(turn.user_id);
    return;
  }

  let usage: Awaited<ReturnType<typeof getUserUsage>> | null = null;
  if (runtime.mode === "platform") {
    // An unreadable usage ledger lets the turn run, as every other budget
    // check does (see `ensureUsageBudget`).
    try {
      usage = await getUserUsage(turn.user_id);
    } catch (err) {
      return budgetReadFailedOpen("numo turn", err, undefined);
    }
    const included = usage.billing.plan.includedUsageUsd;
    if (isBudgetExhausted(usage.usedUsd, included)) {
      throw new NumoUsageExhaustedError({
        cause: "account",
        percent: 100,
        resetsAt: usage.period.end,
        nextPlanId: nextBillingPlanId(usage.billing.plan.id),
        byok: false,
        routineId: turn.intent.routineId ?? null,
      });
    }
  }

  const operationCap = turn.intent.operationBudgetUsd;
  const spent = operationCap == null ? null : await spentFromNumoOperation(turn.id);
  if (operationCap == null || spent == null || spent < operationCap) return;
  if (!usage) {
    try {
      usage = await getUserUsage(turn.user_id);
    } catch (err) {
      return budgetReadFailedOpen("numo operation cap", err, undefined);
    }
  }
  const derivedPercent = usage.billing.plan.includedUsageUsd > 0
    ? Math.round((operationCap / usage.billing.plan.includedUsageUsd) * 100)
    : 100;
  throw new NumoUsageExhaustedError({
    cause: "routine_cap",
    percent: turn.intent.operationBudgetPercent ?? derivedPercent,
    resetsAt: usage.period.end,
    nextPlanId: null,
    byok: runtime.mode === "byok",
    routineId: turn.intent.routineId ?? null,
  });
}
