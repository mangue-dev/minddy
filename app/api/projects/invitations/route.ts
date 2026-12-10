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
import { respondToInvitation } from "@/lib/server/invitation-response";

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
      .in("id", projectIds)
      // A project in the trash cannot be joined: its invitations wait, hidden,
      // until it is restored (MIN-1106).
      .is("deleted_at", null),
    fetchAuthUsersById(service, inviterIds),
    // The inbox shows the portrait of who is inviting: a name alone does not say
    // much about someone we have not joined yet.
    fetchAvatarSeeds(service, inviterIds),
  ]);

  const projectMap = new Map(await Promise.all((projects ?? []).map(async (p) =>
    [p.id as string, { ...p, name: await decodeProjectName(p, auth.user.id) }] as const)));

  const result: MyInvitation[] = invites.filter((i) => projectMap.has(i.project_id as string)).map((i) => {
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

  const result = await respondToInvitation(auth.user, invitationId, action);
  if (!result.ok) {
    return NextResponse.json({ error: t(result.error) }, { status: result.status });
  }
  return NextResponse.json({ ok: true, acceptedProjectId: result.acceptedProjectId });
}
