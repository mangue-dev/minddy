import "server-only";

import type { AccountAccess } from "@/lib/account-access";
import { countRunners, removeAllRunners } from "@/lib/server/code-sessions/runners";
import { countOwnedIntegrations, revokeOwnedIntegrations } from "@/lib/server/integrations";
import { countGrants, revokeAllGrants } from "@/lib/server/oauth/grants";

/**
 * The access to an account that does not depend on its password or sessions
 * (MIN-1282): runners, connected apps, and the API keys of its projects.
 */

export async function countAccountAccess(userId: string): Promise<AccountAccess> {
  const [computers, apps, apiKeys] = await Promise.all([
    countRunners(userId), countGrants(userId), countOwnedIntegrations(userId),
  ]);
  return { computers, apps, apiKeys };
}

/**
 * Cuts all of it. One kind that fails does not spare the others; the call then
 * throws, and calling again finishes the work. Runners go first: one still
 * connected could ask for a new grant for its CLIs.
 */
export async function revokeAccountAccess(userId: string): Promise<void> {
  const runners = await Promise.allSettled([removeAllRunners(userId)]);
  const others = await Promise.allSettled([revokeAllGrants(userId), revokeOwnedIntegrations(userId)]);
  const failed = [...runners, ...others].filter((result) => result.status === "rejected");
  if (failed.length > 0) throw new AggregateError(failed.map((result) => result.reason), "Unable to revoke all access");
}
