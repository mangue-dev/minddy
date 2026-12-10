import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { afterOrNow } from "@/lib/server/after-safe";
import { insertNotifications } from "@/lib/server/notifications";
import {
  decryptInvitationEmail,
  legacyInvitationEmailColumns,
  missingInvitationEncryptionSchema,
  isInvitationEncryptionEnabled,
  type InvitationEmailColumns,
} from "@/lib/server/encryption/invitation-email";

export type InvitationAnswer = "accept" | "reject";

/** Why an answer was refused, as a key of the `ApiErrors` namespace. */
export type InvitationResponseError = "invitationNotFound" | "invitationNotForYou" | "databaseError";

export type InvitationResponseResult =
  | {
      ok: true;
      projectId: string;
      /** Who sent the invitation: told when the person answers. */
      invitedBy: string;
      acceptedProjectId: string | null;
    }
  | { ok: false; error: InvitationResponseError; status: 403 | 404 | 500 };

type InvitationRow = InvitationEmailColumns & {
  id: string;
  project_id: string;
  invited_by: string;
  invited_user_id: string | null;
  status: string;
  expires_at: string;
};

const refuse = (error: InvitationResponseError, status: 403 | 404 | 500): InvitationResponseResult =>
  ({ ok: false, error, status });

/**
 * Accepts or declines one invitation for the signed-in `user`. Three places
 * answer an invitation: the inbox and Home (`PATCH /api/projects/invitations`),
 * the email link opened by someone already signed in (`/invitations/<token>`),
 * and the arrival after signing up through that link. They all go through
 * here so the same guards apply to each.
 */
export async function respondToInvitation(
  user: { id: string; email?: string | null },
  invitationId: string,
  action: InvitationAnswer,
): Promise<InvitationResponseResult> {
  const service = getServiceClient();
  const loadInvitation = (columns: string) => service
    .from("project_invitations")
    .select(columns)
    .eq("id", invitationId)
    .maybeSingle();
  const loadCompatibleInvitation = async () => {
    const current = await loadInvitation(
      "id, project_id, invited_by, invited_user_id, invited_email, invited_email_ciphertext, invited_email_blind_index, encryption_version, status, expires_at"
    );
    if (!missingInvitationEncryptionSchema(current.error)) return current;
    const legacy = await loadInvitation("id, project_id, invited_by, invited_user_id, invited_email, status, expires_at");
    return { ...legacy, data: legacy.data &&
      legacyInvitationEmailColumns(legacy.data as unknown as { invited_email: string | null }) };
  };
  const { data: invitationRaw, error: invitationError } = await loadCompatibleInvitation();
  if (invitationError) {
    console.error("[invitations] load failed:", invitationError.message);
    return refuse("databaseError", 500);
  }
  const invitation = invitationRaw as InvitationRow | null;

  // Expired = not found. This is the only place where expiry decides an
  // access: `attachPendingInvitations` already respects it for addresses
  // without an account, but an invitation born with its `invited_user_id`
  // (the address already had an account) never goes there. Without this
  // guard, it would still be accepted thirty days after it expired.
  const expired =
    invitation?.expires_at != null &&
    Date.parse(invitation.expires_at) <= Date.now();
  if (!invitation || invitation.status !== "pending" || expired) {
    return refuse("invitationNotFound", 404);
  }
  if (invitation.invited_user_id !== user.id) {
    return refuse("invitationNotForYou", 403);
  }

  // Defense in depth (MIN-325). The invitation row was once editable by its
  // invitee through PostgREST, `project_id` included, which was enough to
  // redirect an invitation to someone else's project and join it that way.
  // The faulty policy is gone (20261215090000), but a policy can come back by
  // mistake, so this checks that the row is the one the application wrote:
  //
  // - the invited address is the account's: an invitation is born with the
  //   `invited_user_id` of the account that owns this address, or is
  //   attached later on the session's VERIFIED email. Either way both columns
  //   name the same person, and a mismatch can only come from a write that
  //   is not ours;
  // - whoever invited may invite into that project (see `canInviteInto`),
  //   so an `invited_by` with no say in the row's `project_id` marks exactly
  //   the redirected invitation.
  const sessionEmail = user.email?.trim().toLowerCase();
  let invitedEmail: string;
  try {
    invitedEmail = (await decryptInvitationEmail(invitation, {
      actorId: user.id,
      reason: "invitation_response",
    })).trim().toLowerCase();
  } catch (error) {
    console.error("[invitations] email decrypt failed:", error);
    return refuse("databaseError", 500);
  }
  if (!sessionEmail || !invitedEmail || sessionEmail !== invitedEmail) {
    return refuse("invitationNotForYou", 403);
  }

  const now = new Date().toISOString();

  if (action === "accept") {
    if (!(await canInviteInto(invitation.project_id, invitation.invited_by))) {
      return refuse("invitationNotForYou", 403);
    }

    // Locked re-check and insert with the invitation's stored role (MIN-693):
    // a client never chooses its role, and an existing membership is never
    // overwritten. The inviter must still be allowed to invite.
    const { error: acceptError } = await service.rpc(
      "accept_project_invitation_guarded",
      { p_invitation_id: invitation.id, p_user_id: user.id }
    );
    if (acceptError) {
      if (acceptError.message.includes("invitation_not_found")) {
        return refuse("invitationNotFound", 404);
      }
      if (acceptError.message.includes("invitation_not_for_you")) {
        return refuse("invitationNotForYou", 403);
      }
      console.error("[invitations] add member failed:", acceptError.message);
      return refuse("databaseError", 500);
    }
  }

  const status = action === "accept" ? "accepted" : "rejected";
  const currentUpdate = await service
    .from("project_invitations")
    .update({
      status,
      responded_at: now,
      invited_email: null,
      invited_email_ciphertext: null,
      invited_email_blind_index: null,
    })
    .eq("id", invitationId);
  const updateError = missingInvitationEncryptionSchema(currentUpdate.error) &&
    !isInvitationEncryptionEnabled()
    ? (await service.from("project_invitations")
      .update({ status, responded_at: now })
      .eq("id", invitationId)).error
    : currentUpdate.error;
  if (updateError) {
    console.error("[invitations] respond failed:", updateError.message);
    return refuse("databaseError", 500);
  }

  notifyInviter(user.id, invitation.invited_by, invitation.project_id, action);
  return {
    ok: true,
    projectId: invitation.project_id,
    invitedBy: invitation.invited_by,
    acceptedProjectId: action === "accept" ? invitation.project_id : null,
  };
}

/**
 * Whether `userId` may invite into `projectId`: its owner, or one of its
 * members (MIN-1105). Readers cannot invite.
 */
async function canInviteInto(projectId: string, userId: string): Promise<boolean> {
  const service = getServiceClient();
  const [{ data: project }, { data: membership }] = await Promise.all([
    service.from("projects").select("owner_id").eq("id", projectId).maybeSingle(),
    service.from("project_members").select("role")
      .eq("project_id", projectId).eq("user_id", userId).maybeSingle(),
  ]);
  if (!project) return false;
  return project.owner_id === userId || membership?.role === "member";
}

/**
 * Tells whoever sent the invitation that it was answered (MIN-1105), in
 * their inbox and by push. Best-effort, after the response: an inviter who
 * left the project in the meantime is refused by the target-scope trigger,
 * and the answer stands either way.
 */
export function notifyInviter(
  inviteeId: string,
  inviterId: string,
  projectId: string,
  action: InvitationAnswer,
): void {
  if (inviterId === inviteeId) return;
  afterOrNow(async () => {
    try {
      await insertNotifications(getServiceClient(), [{
        user_id: inviterId,
        type: action === "accept" ? "invitation_accepted" : "invitation_declined",
        project_id: projectId,
        issue_id: null,
        actor_id: inviteeId,
      }]);
    } catch {
      console.error("[invitations] answer_notification_failed");
    }
  });
}
