import { type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getResolvedBilling } from "@/lib/server/billing-accounts";
import { readStorageUsage } from "@/lib/server/storage-usage";
import { isManagedBillingEnabled } from "@/lib/managed-services";
import type { StorageUsageResponse } from "@/lib/billing-types";

/**
 * GET /api/billing/storage — what the account stores, by category, against
 * the storage included in its plan (MIN-1045).
 *
 * A route of its own rather than a field of `/api/billing/usage`: that summary
 * feeds the header and is read every minute, while this one adds up every
 * stored object and is wanted on the billing page only.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  // A self-hosted instance sells no plan and shows no quota.
  if (!isManagedBillingEnabled()) {
    return Response.json({ storage: null } satisfies StorageUsageResponse);
  }
  const { plan } = await getResolvedBilling(auth.user.id);
  const storage = await readStorageUsage(auth.user.id, plan.maxStorageBytes);
  return Response.json({ storage } satisfies StorageUsageResponse);
}
