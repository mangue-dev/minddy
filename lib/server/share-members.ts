import "server-only";

import { displayName } from "@/lib/display-name";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { getServiceClient } from "@/lib/supabase-service";
import type { Member, MembersResponse } from "@/lib/types";

/** Members one project can hold stay far below this; a larger list is cut. */
const MAX_MEMBERS = 500;

/**
 * The project's members as a share guest sees them (MIN-1065).
 *
 * A shared page names people: who commented, who edited, who is mentioned,
 * who a database's "person" column holds. A guest reads those names and
 * faces, and can mention a member. Nothing else about the membership leaves:
 * no email address, no role, no invitation, and the guest's own capabilities
 * come from the link, never from this answer.
 *
 * The caller has resolved the guest on a live share of this project.
 */
export async function projectMembersForGuest(projectId: string): Promise<MembersResponse | null> {
  const service = getServiceClient();
  const [project, rows] = await Promise.all([
    service.from("projects").select("owner_id").eq("id", projectId)
      .is("deleted_at", null).maybeSingle(),
    service.from("project_members").select("user_id, created_at")
      .eq("project_id", projectId).order("created_at", { ascending: true }).limit(MAX_MEMBERS),
  ]);
  if (project.error || rows.error) throw new Error("Unable to read the project's members");
  if (!project.data) return null;
  const ownerId = project.data.owner_id as string;
  const ids = [...new Set([ownerId, ...(rows.data ?? []).map((row) => row.user_id as string)])];
  const [users, seeds] = await Promise.all([
    fetchAuthUsersById(service, ids),
    fetchAvatarSeeds(service, ids),
  ]);
  const members: Member[] = ids.map((id) => ({
    user_id: id,
    // The name the application shows, already resolved: the address it may
    // fall back on never travels.
    full_name: displayName(toNamed(users.get(id)), "") || null,
    email: null,
    avatar_seed: seeds.get(id) ?? id,
    role: "member",
    can_comment: false,
    is_owner: false,
  }));
  return { members, invitations: [], isOwner: false, canInvite: false, myRole: "reader", canComment: false };
}
