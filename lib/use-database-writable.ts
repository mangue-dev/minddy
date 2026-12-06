"use client";

import { useProjectCapabilities } from "@/lib/use-project-capabilities";

/**
 * Whether the viewer changes a database: its entries, their values, its
 * columns. A project reader does not, and neither does a share guest
 * (MIN-1065) unless their link grants editing and they gave their name.
 *
 * Every database control reads this, so a viewer who cannot write is shown
 * values, not editors that would open and then fail.
 */
export function useDatabaseWritable(projectId: string): boolean {
  return useProjectCapabilities(projectId).canWrite;
}
