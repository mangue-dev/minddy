import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { DatabaseProperty } from "@/lib/page-databases";
import { actorUserId } from "@/lib/server/page-guest";
import { resolveMentionTargets } from "@/lib/server/mention-access";

export interface LinkedPagesChange {
  propertyId: string;
  value: unknown;
  /** The value before the write; null for an entry being created. */
  expected: unknown;
}

function pageIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/**
 * Whether the writer reads every page a write adds to a linked-pages cell
 * (MIN-1186). Only added pages are checked: a link someone else made to a
 * page this writer cannot open stays, and still reads as unavailable to them.
 * An account reads a page as a mention resolves it; a share-link guest may
 * link the pages of this project only. Protected pages seal their values, so
 * this check runs in the application, like `peopleBelongToProject`.
 */
export async function linkedPagesReadable(service: SupabaseClient, {
  actorId, projectId, schema, changes,
}: {
  actorId: string;
  projectId: string;
  schema: readonly DatabaseProperty[];
  changes: Iterable<LinkedPagesChange>;
}): Promise<boolean> {
  const added = new Set<string>();
  for (const change of changes) {
    if (schema.find((p) => p.id === change.propertyId)?.type !== "pages") continue;
    const before = new Set(pageIds(change.expected));
    for (const id of pageIds(change.value)) if (!before.has(id)) added.add(id);
  }
  if (added.size === 0) return true;
  const ids = [...added];
  const userId = actorUserId(actorId);
  if (userId) {
    const resolution = await resolveMentionTargets(userId,
      ids.map((id) => ({ type: "page" as const, id })), service);
    return [...resolution.values()].every((label) => label !== null);
  }
  const { data, error } = await service.from("pages").select("id")
    .eq("project_id", projectId).is("deleted_at", null).in("id", ids);
  if (error) throw new Error("linked pages read failed");
  return (data ?? []).length === ids.length;
}
