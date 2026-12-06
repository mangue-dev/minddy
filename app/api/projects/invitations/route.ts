import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getServiceClient } from "@/lib/supabase-service";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { displayName } from "@/lib/display-name";
import { decodeProjectName } from "@/lib/server/project-content";
import { claimPendingInvitationsLate } from "@/lib/server/members";
import type { MyInvitation } from "@/lib/types";
import {
  decryptInvitationEmail,
  legacyInvitationEmailColumns,
  missingInvitationEncryptionSchema,
  isInvitationEncryptionEnabled,
  type InvitationEmailColumns,
} from "@/lib/server/encryption/invitation-email";

/** GET /api/projects/invitations — the caller's own pending invitations (Home banner). */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const service = getServiceClient();
  const listMine = () =>
    service
      .from("project_invitations")
      .select("id, project_id, invited_by, created_at")
      .eq("invited_user_id", auth.user.id)
      .eq("status", "pending")
      // `status = 'pending'` does not say that an invitation is alive: nothing
      // reverts the expired ones to another status (MIN-197 sets `expires_at` to 30
      // days, purging `retention.ts` only clears at 90). Without this filter,
      // Dead invitation remains in the inbox for two months.
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

  // The catch-up runs IN PARALLEL of the reading, not before: in the case
  // current - nothing to claim - it only costs an indexed probe which does not extend
  // no clock, and the reading is already good. It is only if he has attached
  // something that the first reading is out of date and we do it again.
  const [claimed, first] = await Promise.all([
    claimPendingInvitationsLate(auth.user),
    listMine(),
  ]);
  const { data: invites, error } = claimed ? await listMine() : first;

  if (error) {
    console.error("[api/invitations] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!invites || invites.length === 0) {
    return NextResponse.json([]);
  }

  // Hydrate project name/key + inviter identity (both need service-side reads:
  // the invitee can't yet SELECT the project, and user names come from auth).
  const projectIds = [...new Set(invites.map((i) => i.project_id as string))];
  const inviterIds = [...new Set(invites.map((i) => i.invited_by as string))];

  const [{ data: projects }, invitersById, seeds] = await Promise.all([
    service.from("projects")
      .select("id, name, key, orb_seed, icon_url, encrypted_content, encryption_version")
      .in("id", projectIds),
    fetchAuthUsersById(service, inviterIds),
    // The inbox shows the portrait of who is inviting: a name alone does not say
    // much about someone we have not joined yet.
    fetchAvatarSeeds(service, inviterIds),
  ]);

  const projectMap = new Map(await Promise.all((projects ?? []).map(async (p) =>
    [p.id as string, { ...p, name: await decodeProjectName(p, auth.user.id) }] as const)));

  const result: MyInvitation[] = invites.map((i) => {
    const project = projectMap.get(i.project_id as string);
    const inviter = invitersById.get(i.invited_by as string);
    const named = toNamed(inviter);
    return {
      id: i.id as string,
      project_id: i.project_id as string,
      project_name: (project?.name as string) ?? "Projet",
      project_key: (project?.key as string) ?? "",
      // The pill draws the project as the app does (MIN-1066): the invitee
      // may read its icon through the content route, not through membership.
      project_orb_seed: (project?.orb_seed as string | null) ?? null,
      project_icon_url: (project?.icon_url as string | null) ?? null,
      inviter_email: named.email,
      inviter_name: inviter ? displayName(named) : null,
      inviter_avatar_seed: seeds.get(i.invited_by as string) ?? null,
      created_at: i.created_at as string,
    };
  });

  return NextResponse.json(result);
}

/** PATCH /api/projects/invitations — accept/reject one of the caller's invitations. */
export async function PATCH(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const { invitationId, action } = (body ?? {}) as {
    invitationId?: string;
    action?: string;
  };
  if (!invitationId || (action !== "accept" && action !== "reject")) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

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
    console.error("[api/invitations] load failed:", invitationError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  const invitation = invitationRaw as InvitationEmailColumns & {
    id: string;
    project_id: string;
    invited_by: string;
    invited_user_id: string | null;
    status: string;
    expires_at: string;
  } | null;

  // Expired = not found. This is the ONLY place where exhalation decides a
  // access: `attachPendingInvitations` already respects it for addresses without
  // account, but an invitation born with its `invited_user_id` (the address had
  // already an account) never goes there — without this guard, it still accepts itself
  // thirty days after his death.
  const expired =
    invitation?.expires_at != null &&
    Date.parse(invitation.expires_at as string) <= Date.now();
  if (!invitation || invitation.status !== "pending" || expired) {
    return NextResponse.json({ error: t("invitationNotFound") }, { status: 404 });
  }
  if (invitation.invited_user_id !== auth.user.id) {
    return NextResponse.json({ error: t("invitationNotForYou") }, { status: 403 });
  }

  // Depth guard (MIN-325). The invitation line was editable by
  // his guest via PostgREST — `project_id` included — which was enough to
  // redirect an invitation to someone else's project and register there by
  // this road. The faulty policy is deleted (20261215090000), but a
  // policy is reintroduced by distraction: we recheck here that the line IS
  // the one that the application wrote.
  //
  // - the invited address is that of the account: an invitation is born either with
  // the `invited_user_id` of the account which bears this address, is attached
  // later on the VERIFIED email of the session — in both cases the
  // two columns designate the same person, and a discrepancy cannot
  // come only from a writing that is not ours;
  // - who invites owns the project: inviting is reserved for the owner
  // (`inviteMember`), therefore a `invited_by` which is not the owner of the
  // `project_id` of the line signs exactly the diverted invitation.
  const sessionEmail = auth.user.email?.trim().toLowerCase();
  let invitedEmail: string;
  try {
    invitedEmail = (await decryptInvitationEmail(invitation as InvitationEmailColumns & {
      id: string;
      project_id: string;
    }, { actorId: auth.user.id, reason: "invitation_response" })).trim().toLowerCase();
  } catch (error) {
    console.error("[api/invitations] email decrypt failed:", error);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!sessionEmail || !invitedEmail || sessionEmail !== invitedEmail) {
    return NextResponse.json({ error: t("invitationNotForYou") }, { status: 403 });
  }

  const now = new Date().toISOString();

  if (action === "accept") {
    const { data: project } = await service
      .from("projects")
      .select("owner_id")
      .eq("id", invitation.project_id)
      .maybeSingle();
    if (!project || project.owner_id !== invitation.invited_by) {
      return NextResponse.json(
        { error: t("invitationNotForYou") },
        { status: 403 }
      );
    }

    // Locked re-check and insert with the invitation's stored role (MIN-693):
    // a client never chooses its role, and an existing membership is never
    // overwritten. The project's current owner must still be the inviter.
    const { error: acceptError } = await service.rpc(
      "accept_project_invitation_guarded",
      { p_invitation_id: invitation.id, p_user_id: auth.user.id }
    );
    if (acceptError) {
      if (acceptError.message.includes("invitation_not_found")) {
        return NextResponse.json({ error: t("invitationNotFound") }, { status: 404 });
      }
      if (acceptError.message.includes("invitation_not_for_you")) {
        return NextResponse.json({ error: t("invitationNotForYou") }, { status: 403 });
      }
      console.error("[api/invitations] add member failed:", acceptError.message);
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }

  const currentUpdate = await service
    .from("project_invitations")
    .update({
      status: action === "accept" ? "accepted" : "rejected",
      responded_at: now,
      invited_email: null,
      invited_email_ciphertext: null,
      invited_email_blind_index: null,
    })
    .eq("id", invitationId);
  const updateError = missingInvitationEncryptionSchema(currentUpdate.error) &&
    !isInvitationEncryptionEnabled()
    ? (await service.from("project_invitations")
      .update({
        status: action === "accept" ? "accepted" : "rejected",
        responded_at: now,
      })
      .eq("id", invitationId)).error
    : currentUpdate.error;
  if (updateError) {
    console.error("[api/invitations] respond failed:", updateError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    acceptedProjectId: action === "accept" ? invitation.project_id : null,
  });
}
