import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * The storage quota of a self-hosted instance (MIN-1157).
 *
 * The database gives every account without a plan the Free plan's quota,
 * unless `instance_storage_policy` holds a row: then the instance sells no
 * plan, and its row's `account_quota_bytes` is every account's limit (NULL
 * for none). A self-hosted server inserts that row, with no limit, the first
 * time it starts on a database without one; a row that exists is never
 * changed here. minddy Cloud never writes it: its accounts keep their plan.
 *
 * Insert only: a database that already has the row costs one statement per
 * server process. A failure is logged and the server starts anyway; the
 * accounts keep the plan quota until the next start succeeds.
 */
export async function startInstanceStoragePolicy(): Promise<void> {
  if (getDeploymentEdition() !== "self-hosted") return;
  try {
    const { error } = await getServiceClient()
      .from("instance_storage_policy")
      .upsert({ singleton: true, account_quota_bytes: null }, { onConflict: "singleton", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } catch (error) {
    console.error(
      "[instance-storage-policy] the instance's storage policy could not be saved; accounts keep the Free plan quota until the next start:",
      error instanceof Error ? error.message : error,
    );
  }
}
