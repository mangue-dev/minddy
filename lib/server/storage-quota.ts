import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { afterOrNow } from "@/lib/server/after-safe";

/**
 * Enforces an account's storage limit for server-side writes (MIN-348).
 *
 * Browser uploads are constrained by the Storage policy. Server uploads use
 * the service role and bypass RLS, so they must ask the same database-owned
 * quota model whether the complete pending write still fits.
 *
 * The quota also counts the rows of the account (MIN-1045), from a measure the
 * database keeps. Each check asks for a new one once the stored one is a day
 * old, after the response, so an account that never opens its billing page is
 * still measured.
 */

/**
 * Returns `false` when the project owner cannot store all additional bytes.
 * Database errors fail closed because the service role has no downstream RLS
 * policy to catch an upload admitted here.
 */
export async function projectStorageAllowed(
  service: SupabaseClient,
  projectId: string,
  additionalBytes = 0,
): Promise<boolean> {
  if (!Number.isSafeInteger(additionalBytes) || additionalBytes < 0) return false;
  const { data, error } = await service.rpc("project_storage_quota_allows", {
    p_project: projectId,
    p_additional_bytes: additionalBytes,
  });
  if (error) {
    console.error("[storage-quota] check failed:", error.message);
    return false;
  }
  afterOrNow(async () => {
    const refreshed = await service.rpc("refresh_project_storage_data", {
      p_project: projectId,
    });
    if (refreshed.error) {
      console.error("[storage-quota] measure failed:", refreshed.error.message);
    }
  });
  return data === true;
}
