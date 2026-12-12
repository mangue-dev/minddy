import "server-only";

import type { AiModelRole } from "@/lib/ai-surfaces";
import { isManagedAiEnabled } from "@/lib/managed-services";
import { rolesServedByOwnKeys } from "@/lib/server/ai-routes";
import { ManagedAiUnavailableError } from "@/lib/server/ai-runtime";

/**
 * Where an account's AI comes from (MIN-851): the plan's managed AI on
 * minddy Cloud, or the account's own provider key. `none` means no AI
 * feature may run for it, and none is shown to it.
 *
 * The answer is per account: on the same instance, an account with its own
 * key keeps Numo while an account without one has no AI at all. A key shared
 * by the administrator for the whole instance (MIN-860) will be a third
 * source.
 */
export type AiAvailabilitySource = "plan" | "own_key" | "none";

/**
 * The source that serves one model role of an account (the LLM by default:
 * Numo, Smart Fill, dictation's polish and every other text task).
 */
export async function aiAvailabilityFor(
  userId: string,
  role: AiModelRole = "llm",
): Promise<AiAvailabilitySource> {
  if (isManagedAiEnabled()) return "plan";
  const served = await rolesServedByOwnKeys(userId);
  return served.has(role) ? "own_key" : "none";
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
