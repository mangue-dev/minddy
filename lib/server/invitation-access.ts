import "server-only";

import { getServiceClient } from "@/lib/supabase-service";

/**
 * Whether `userId` holds a live invitation to `projectId`: pending, addressed
 * to that account, and not expired (MIN-1066).
 *
 * It opens exactly one thing: the project's icon, so the inbox row that asks
 * the person to join shows the project as it looks in the app. The invitation
 * already names the project to its recipient; its icon says nothing more.
 * Membership checks never go through here.
 */
export async function hasLiveProjectInvitation(
  userId: string,
  projectId: string,
): Promise<boolean> {
  const { data, error } = await getServiceClient()
    .from("project_invitations")
    .select("id")
    .eq("project_id", projectId)
    .eq("invited_user_id", userId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .limit(1);
  if (error) {
    console.error("[invitation-access] lookup failed:", error.message);
    return false;
  }
  return (data?.length ?? 0) > 0;
}
