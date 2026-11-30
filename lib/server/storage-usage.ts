import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getServiceClient } from "@/lib/supabase-service";
import { storageUsageFromRows, type StorageUsage } from "@/lib/storage-usage";

/** How old the measure of an account's rows may be when its owner reads it. */
const DATA_MEASURE_MAX_AGE_SECONDS = 600;

/**
 * What an account stores, by category (MIN-1045), or `null` when the database
 * cannot say: the billing page then shows no storage rather than a wrong one.
 *
 * The rows are measured first, so the page shows a figure at most ten minutes
 * old. A failed measure is not fatal: the previous one is still stored and the
 * files, which make most of the weight, are always read live.
 */
export async function readStorageUsage(
  userId: string,
  limitBytes: number,
  service: SupabaseClient = getServiceClient(),
): Promise<StorageUsage | null> {
  const measured = await service.rpc("refresh_account_data_bytes", {
    p_user: userId,
    p_max_age_seconds: DATA_MEASURE_MAX_AGE_SECONDS,
  });
  if (measured.error) {
    console.error("[storage-usage] measure failed:", measured.error.message);
  }
  const { data, error } = await service.rpc("account_storage_usage", {
    p_user: userId,
  });
  if (error || !Array.isArray(data)) {
    console.error("[storage-usage] read failed:", error?.message ?? "no rows");
    return null;
  }
  return storageUsageFromRows(data, limitBytes);
}
