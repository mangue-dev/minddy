import { actorGuestId, actorUserId } from "@/lib/server/page-guest";
import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { DatabaseProperty } from "@/lib/page-databases";
import { insertNotifications } from "@/lib/server/notifications";

export interface PeopleCellChange {
  propertyId: string;
  value: unknown;
  /** The value before the write; null for an entry being created. */
  expected: unknown;
}

function memberIds(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return typeof value === "string" ? [value] : [];
}

/** The accounts a people cell may name: the project's owner and members. */
async function projectPeople(service: SupabaseClient, projectId: string): Promise<Set<string>> {
  const [project, members] = await Promise.all([
    service.from("projects").select("owner_id").eq("id", projectId).maybeSingle(),
    service.from("project_members").select("user_id").eq("project_id", projectId),
  ]);
  if (project.error || members.error) throw new Error("project people read failed");
  const ids = new Set<string>((members.data ?? []).map((row) => row.user_id as string));
  if (project.data?.owner_id) ids.add(project.data.owner_id as string);
  return ids;
}

/**
 * Whether every people value names someone of the project. The database
 * trigger checks this for clear rows only: a protected page seals its values,
 * so the writers check before encoding (MIN-1106).
 */
export async function peopleBelongToProject(service: SupabaseClient, {
  projectId, schema, values,
}: {
  projectId: string;
  schema: readonly DatabaseProperty[];
  values: Iterable<readonly [propertyId: string, value: unknown]>;
}): Promise<boolean> {
  const named = new Set<string>();
  for (const [propertyId, value] of values) {
    if (schema.find((p) => p.id === propertyId)?.type !== "people") continue;
    for (const id of memberIds(value)) if (typeof id === "string") named.add(id);
  }
  if (named.size === 0) return true;
  const people = await projectPeople(service, projectId);
  return [...named].every((id) => people.has(id));
}

/**
 * Tell each member newly added to a people cell of an entry, once per write
 * however many people cells it touched. The actor is never notified.
 */
export async function notifyAddedPeople(service: SupabaseClient, {
  projectId, pageId, actorId, schema, changes,
}: {
  projectId: string;
  pageId: string;
  actorId: string;
  schema: readonly DatabaseProperty[];
  changes: readonly PeopleCellChange[];
}): Promise<void> {
  const added = new Set<string>();
  for (const change of changes) {
    if (schema.find((p) => p.id === change.propertyId)?.type !== "people") continue;
    const previous = memberIds(change.expected);
    for (const id of memberIds(change.value)) {
      if (typeof id === "string" && id !== actorId && !previous.includes(id)) added.add(id);
    }
  }
  if (added.size === 0) return;
  // Only people of the project hear about it, whatever a cell holds.
  const people = await projectPeople(service, projectId);
  for (const id of added) if (!people.has(id)) added.delete(id);
  await insertNotifications(service, [...added].map((userId) => ({
    user_id: userId,
    project_id: projectId,
    type: "page_mention" as const,
    issue_id: null,
    page_id: pageId,
    block_id: null,
    // A share guest who adds a person is named as a guest (MIN-1065).
    actor_id: actorUserId(actorId),
    guest_id: actorGuestId(actorId),
  })));
}
