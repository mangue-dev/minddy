import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Invitation, Issue, Member, MembersResponse, Objective } from "@/lib/types";
import { getServiceClient } from "@/lib/supabase-service";
import { fetchAuthUsersById, toNamed } from "./auth-users";
import { fetchAvatarSeeds } from "./avatar-seeds";
import { getMemberLimit } from "./entitlements";
import { CompleteScopedRowsError, readCompleteScopedRows } from "./complete-scoped-rows";
import { ISSUE_SELECT } from "./issue-mapper";
import { issueStore } from "./issue-store";
import { objectiveStore } from "./objective-store";
import { memberRoleFromRow, projectCapabilities } from "@/lib/project-roles";
import { buildProjectIssueResponse, parseCountMap } from "./project-issue-response";
import { measureAllStartupPhase, type AllStartupTiming } from "./all-startup-timing";
import {
  decryptInvitationEmail, legacyInvitationEmailColumns, missingInvitationEncryptionSchema,
  type InvitationEmailColumns,
} from "./encryption/invitation-email";

export type ProjectWorkingSetAuth = { supabase: SupabaseClient; user: { id: string } };
export type ProjectWorkingSetReadResult<T> = { ok: true; data: T } |
  { ok: false; status: 404 | 500; errorKey: "databaseError" | "projectNotFound" };
const BATCH_SIZE = 1000;
const databaseError = { ok: false, status: 500, errorKey: "databaseError" } as const;
const projectNotFound = { ok: false, status: 404, errorKey: "projectNotFound" } as const;
type IdentifiedRow = Record<string, unknown> & { id: string };

function compareNumber(a: unknown, b: unknown): number {
  const value = (item: unknown) => {
    if (item === null) return Infinity;
    if (typeof item !== "number" || Number.isNaN(item)) throw new Error("Invalid issue ordering");
    return item;
  };
  const left = value(a), right = value(b);
  return left === right ? 0 : left < right ? -1 : 1;
}
function compareDate(a: string, b: string): number { return a < b ? -1 : a > b ? 1 : 0; }

/** The ordinary project issue DTO, including complete issue-level resource counts. */
export async function loadProjectIssues(auth: ProjectWorkingSetAuth, projectId: string,
  timing?: AllStartupTiming): Promise<ProjectWorkingSetReadResult<Issue[]>> {
  try {
    // Keep the existing independent issue/count reads parallel. Resource counts
    // deliberately remain best effort; unavailable counts do not hide a board.
    const [issues, resources] = await Promise.all([
      readCompleteScopedRows<IdentifiedRow>((after) => {
        let query = issueStore(auth.supabase, auth.user.id, timing).select(ISSUE_SELECT, { count: "exact" })
          .eq("project_id", projectId).order("id", { ascending: true }).limit(BATCH_SIZE);
        if (after) query = query.gt("id", after);
        return query;
      }, (row) => row.id),
      // One grouped count per ticket instead of one row per resource.
      Promise.resolve(measureAllStartupPhase(timing, "resources", async () => {
        try {
          const { data, error } = await auth.supabase.rpc("issue_resource_counts", { p_project_id: projectId });
          const counts = error ? null : parseCountMap(data);
          if (counts) return counts;
        } catch { /* reported below, like a failed read */ }
        console.error("[api/issues] resource counts unavailable");
        return new Map<string, number>();
      })),
    ]);
    issues.sort((a, b) => compareNumber(a.position, b.position) || compareNumber(a.number, b.number) || compareDate(a.id, b.id));
    return { ok: true, data: buildProjectIssueResponse(issues, resources) as unknown as Issue[] };
  } catch {
    console.error("[api/issues] complete list failed");
    return databaseError;
  }
}

/** Preserve the ordinary decrypted objective projection and creation order. */
export async function loadProjectObjectives(auth: ProjectWorkingSetAuth, projectId: string): Promise<ProjectWorkingSetReadResult<Objective[]>> {
  try {
    const rows = await readCompleteScopedRows<Objective>((after) => {
      let query = objectiveStore(auth.supabase, auth.user.id).select("*", { count: "exact" })
        .eq("project_id", projectId).order("id", { ascending: true }).limit(BATCH_SIZE);
      if (after) query = query.gt("id", after);
      return query;
    }, (row) => row.id);
    rows.sort((a, b) => compareDate(a.created_at, b.created_at) || compareDate(a.id, b.id));
    return { ok: true, data: rows };
  } catch {
    console.error("[api/objectives] complete list failed");
    return databaseError;
  }
}

type InvitationRow = InvitationEmailColumns & { id: string; project_id: string; status: string; created_at: string; expires_at?: string | null; invited_by?: string | null; role?: string | null; can_comment?: boolean | null };
type MembershipRow = {
  user_id: string; role: string; can_comment: boolean | null; created_at: string; added_by?: string | null;
};

/**
 * What the member list needs before any decryption or write: the project, its
 * members, its pending invitations and the Auth accounts of the people
 * involved. Every read is side-effect free, so a route may start it while the
 * live session check is still running (`getAuthedUserAlongside`) and discard it
 * on a denial.
 */
export type ProjectMembersSource =
  | { ok: false; failure: typeof databaseError | typeof projectNotFound }
  | { ok: true; ownerId: string; memberRows: MembershipRow[]; inviteRows: InvitationRow[]; users: Map<string, User>;
      /** When the viewer last handed this project over, if they did. */
      handedOverAt?: string | null };

/** Read the member list inputs for `userId`; returns a failure instead of throwing. */
export async function readProjectMembersSource(userId: string, projectId: string): Promise<ProjectMembersSource> {
  try {
    const service = getServiceClient();
    const expiresAfter = new Date().toISOString();
    const invitations = (columns: string) => readCompleteScopedRows<InvitationRow>((after) => {
      let query = service.from("project_invitations").select(columns, { count: "exact" })
        .eq("project_id", projectId).eq("status", "pending").gt("expires_at", expiresAfter)
        .order("id", { ascending: true }).limit(BATCH_SIZE);
      if (after) query = query.gt("id", after);
      return query.returns<InvitationRow[]>();
    }, (row) => row.id);
    const loadInvitations = async () => {
      try {
        return await invitations("id, project_id, invited_email, invited_email_ciphertext, invited_email_blind_index, encryption_version, status, created_at, expires_at, invited_by, role, can_comment");
      } catch (error) {
        if (!(error instanceof CompleteScopedRowsError) || !missingInvitationEncryptionSchema(error.databaseError)) throw error;
        return (await invitations("id, project_id, invited_email, status, created_at, expires_at, invited_by, role, can_comment")).map(legacyInvitationEmailColumns);
      }
    };
    const [projectResult, memberRows, inviteRows] = await Promise.all([
      service.from("projects").select("owner_id, deleted_at").eq("id", projectId).maybeSingle(),
      readCompleteScopedRows<MembershipRow>((after) => {
        let query = service.from("project_members").select("user_id, role, can_comment, created_at, added_by", { count: "exact" })
          .eq("project_id", projectId).order("user_id", { ascending: true }).limit(BATCH_SIZE);
        if (after) query = query.gt("user_id", after);
        return query;
      }, (row) => row.user_id),
      loadInvitations(),
    ]);
    // A failed metadata/member read cannot masquerade as an absent project or
    // a successful owner-only collection. Actual absence or access denial remains a 404 response.
    if (projectResult.error) return { ok: false, failure: databaseError };
    const project = projectResult.data;
    if (!project || project.deleted_at) return { ok: false, failure: projectNotFound };
    const ownerId = project.owner_id as string;
    if (ownerId !== userId && !memberRows.some((member) => member.user_id === userId)) {
      return { ok: false, failure: projectNotFound };
    }
    // Only a caller who may see the project resolves its accounts.
    const users = await fetchAuthUsersById(service, [ownerId, ...memberRows.map((member) => member.user_id)]);
    // A former owner's membership row is written by the transfer: it is not
    // a new arrival, and the welcome card must not treat it as one (MIN-1106).
    let handedOverAt: string | null = null;
    if (ownerId !== userId) {
      const { data: handover, error: handoverError } = await service.from("project_permission_events")
        .select("created_at").eq("project_id", projectId).eq("kind", "ownership_transferred")
        .eq("actor_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (handoverError) return { ok: false, failure: databaseError };
      handedOverAt = (handover?.created_at as string | undefined) ?? null;
    }
    return { ok: true, ownerId, memberRows, inviteRows, users, handedOverAt };
  } catch {
    console.error("[api/members] complete list failed");
    return { ok: false, failure: databaseError };
  }
}

/** Decrypt invitations and assemble the response once the caller is authorized. */
export async function buildProjectMembers(
  auth: ProjectWorkingSetAuth, source: ProjectMembersSource,
): Promise<ProjectWorkingSetReadResult<MembersResponse>> {
  if (!source.ok) return source.failure;
  try {
    const { ownerId, memberRows, inviteRows, users, handedOverAt } = source;
    const isOwner = ownerId === auth.user.id;
    // Members invite too (MIN-1105); readers do not.
    const canInvite = isOwner || memberRows.some((member) =>
      member.user_id === auth.user.id && memberRoleFromRow(member.role) === "member");
    memberRows.sort((a, b) => compareDate(a.created_at, b.created_at) || compareDate(a.user_id, b.user_id));
    inviteRows.sort((a, b) => compareDate(b.created_at, a.created_at) || compareDate(a.id, b.id));
    // The owner sees every pending invitation; a member sees the ones they
    // sent, and no one else's addresses.
    const visibleInvites = isOwner ? inviteRows
      : canInvite ? inviteRows.filter((row) => row.invited_by === auth.user.id) : [];
    const pending: Invitation[] = await Promise.all(visibleInvites.map(async (row) => ({
      id: row.id, project_id: row.project_id,
      invited_email: await decryptInvitationEmail(row, { actorId: auth.user.id, reason: "invitation_list" }),
      status: row.status, created_at: row.created_at, expires_at: row.expires_at ?? null,
      role: memberRoleFromRow(row.role), can_comment: row.role === "reader" && row.can_comment === true,
    })));
    const memberIds = [ownerId, ...memberRows.map((member) => member.user_id)];
    const seeds = await fetchAvatarSeeds(getServiceClient(), memberIds);
    const members: Member[] = [{ user_id: ownerId, ...toNamed(users.get(ownerId)), avatar_seed: seeds.get(ownerId) ?? ownerId,
      role: "owner", can_comment: true, is_owner: true },
    ...memberRows.map((member) => {
      const role = memberRoleFromRow(member.role);
      return { user_id: member.user_id, ...toNamed(users.get(member.user_id)),
        avatar_seed: seeds.get(member.user_id) ?? member.user_id, role,
        can_comment: role === "reader" && member.can_comment === true, is_owner: false };
    })];
    const me = members.find((member) => member.user_id === auth.user.id);
    const myCapabilities = projectCapabilities(me?.role ?? "reader", me?.can_comment === true);
    // A member invites against the owner's plan, which their own client
    // does not load: the count and the ceiling come from here.
    const seats = canInvite && !isOwner
      ? { used: memberRows.length + inviteRows.length, limit: await getMemberLimit(ownerId) }
      : undefined;
    // When and through whom the viewer joined, for the welcome card (MIN-1105).
    const myRow = memberRows.find((member) => member.user_id === auth.user.id);
    // The row the viewer's own transfer wrote is no arrival; a later rejoin is.
    const handedOver = myRow && handedOverAt
      && Date.parse(handedOverAt) >= Date.parse(myRow.created_at);
    const joined = myRow && !handedOver
      ? { at: myRow.created_at, invitedBy: myRow.added_by ?? null }
      : undefined;
    return { ok: true, data: { members, invitations: pending, isOwner, canInvite, seats, joined,
      myRole: myCapabilities.role, canComment: myCapabilities.canComment } };
  } catch {
    console.error("[api/members] complete list failed");
    return databaseError;
  }
}

/** Service-role member enrichment retains the ordinary living-project ACL. */
export async function loadProjectMembers(auth: ProjectWorkingSetAuth, projectId: string): Promise<ProjectWorkingSetReadResult<MembersResponse>> {
  return buildProjectMembers(auth, await readProjectMembersSource(auth.user.id, projectId));
}
