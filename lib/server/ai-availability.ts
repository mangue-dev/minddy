import "server-only";

import type { AiModelRole } from "@/lib/ai-surfaces";
import { sharedAiSource } from "@/lib/managed-services";
import { rolesServedByOwnKeys } from "@/lib/server/ai-routes";
import { ManagedAiUnavailableError } from "@/lib/server/ai-runtime";
import { effectiveInstanceUsagePlan } from "@/lib/server/instance-usage-plans";

/**
 * Where an account's AI comes from (MIN-851): the plan's managed AI on
 * minddy Cloud, the instance AI an administrator shares with every account of
 * a self-hosted instance (MIN-860), or the account's own provider key. `none`
 * means no AI feature may run for it, and none is shown to it.
 *
 * The answer is per account: on an instance without shared AI, an account
 * with its own key keeps Numo while an account without one has no AI at all.
 */
export type AiAvailabilitySource = "plan" | "instance" | "own_key" | "none";

/**
 * The source that serves one model role of an account (the LLM by default:
 * Numo, Smart Fill, dictation's polish and every other text task).
 *
 * A usage plan without access to the instance AI (MIN-864) takes the
 * instance AI away from the account: it keeps only its own keys. A plan
 * that cannot be read leaves the instance AI in place, as budget checks do.
 */
export async function aiAvailabilityFor(
  userId: string,
  role: AiModelRole = "llm",
): Promise<AiAvailabilitySource> {
  const shared = sharedAiSource();
  if (shared === "cloud_plan") return "plan";
  if (shared === "instance" && (await instanceAiAllowed(userId))) return "instance";
  const served = await rolesServedByOwnKeys(userId);
  return served.has(role) ? "own_key" : "none";
}

async function instanceAiAllowed(userId: string): Promise<boolean> {
  try {
    return (await effectiveInstanceUsagePlan(userId))?.aiAccess !== false;
  } catch (err) {
    console.error("[ai-availability] usage plan unreadable, keeping the instance AI:", (err as Error).message);
    return true;
  }
}

/** True when the account has any AI for this role. */
export async function hasAi(userId: string, role: AiModelRole = "llm"): Promise<boolean> {
  return (await aiAvailabilityFor(userId, role)) !== "none";
}

/**
 * Refuses AI work for an account without AI, before anything is written or
 * sent. Callers already answer `ManagedAiUnavailableError` with
 * `ai_provider_unavailable`.
 */
export async function assertAiAvailable(userId: string, role: AiModelRole = "llm"): Promise<void> {
  if (!(await hasAi(userId, role))) throw new ManagedAiUnavailableError();
}
