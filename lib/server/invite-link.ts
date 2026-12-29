import "server-only";

import { randomBytes } from "node:crypto";

import { getServiceClient } from "@/lib/supabase-service";
import { auditDecryption } from "@/lib/server/encryption/audit";
import { isContentEncryptionEnabled } from "@/lib/server/encryption/content-config";
import { getEncryptedStore } from "@/lib/server/encryption/registry";
import { digestInvitationToken } from "@/lib/server/encryption/invitation-token-digest";
import { getProjectAccess } from "@/lib/server/project-access";
import { getMemberLimit } from "@/lib/server/entitlements";
import { decodeProjectName } from "@/lib/server/project-content";
import { publicProjectIconRoute } from "@/lib/server/project-icon-content";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import type { ProjectOrbPreview } from "@/lib/types";
import { canInvite } from "@/lib/server/members";
import { instanceCanInvite } from "@/lib/server/capabilities";
import { isMemberRole, type MemberRole } from "@/lib/project-roles";
import { notifyInviter } from "./invitation-response";

/**
 * The invite link of a project (MIN-1105): one per project, always there,
 * created the first time someone who may invite looks at it, and without an
 * expiry. Whoever holds it joins, signed in and by an explicit gesture, with
 * the role it grants, under the owner's guest limit. Resetting it replaces
 * the token in the same row, so the old link stops working at once.
 *
 * The token must be shown again (copied) at any time, so it is stored
 * recoverably: sealed in the project's scope when content encryption is on,
 * clear otherwise. A link finds its row through `token_lookup`, the token's
 * SHA-256 digest, never through the stored token.
 */

const PREFIX = "mdyl1";
const ENCODED = /^mdyl1:([1-9][0-9]*):([A-Za-z0-9_-]+)$/;
const TOKEN_MAX = 128;

export interface InviteLink {
  token: string;
  role: MemberRole;
  canComment: boolean;
}

type LinkRow = {
  project_id: string;
  token: string;
  role: string;
  can_comment: boolean;
};

function binding(projectId: string) {
  return { scope: { kind: "project" as const, id: projectId },
    table: "project_invite_links", column: "token", rowId: projectId };
}

async function encodeToken(projectId: string, token: string): Promise<string> {
  if (!isContentEncryptionEnabled()) return token;
  const store = getEncryptedStore();
  const cipher = await store.encrypt(token, binding(projectId));
  return `${PREFIX}:${store.versionOf(cipher)}:${Buffer.from(cipher).toString("base64url")}`;
}

async function decodeToken(projectId: string, value: string, actorId: string): Promise<string> {
  if (!value.startsWith(`${PREFIX}:`)) return value;
  const match = ENCODED.exec(value);
  if (!match) throw new Error("Invalid invite link ciphertext");
  const serialized = Buffer.from(match[2], "base64url").toString("utf8");
  if (Buffer.from(serialized).toString("base64url") !== match[2]) {
    throw new Error("Invalid invite link encoding");
  }
  const store = getEncryptedStore();
  const cipher = store.fromDatabase<string>(serialized);
  if (store.versionOf(cipher) !== Number(match[1])) {
    throw new Error("Invite link key version mismatch");
  }
  const context = binding(projectId);
  const clear = await store.decrypt(cipher, context);
  if (typeof clear !== "string") throw new Error("Invalid invite link content");
  auditDecryption(context, { actorId, reason: "repository_read" });
  return clear;
}

function newToken() {
  const raw = randomBytes(24).toString("base64url");
  return { raw, lookup: digestInvitationToken(raw) };
}

async function toLink(row: LinkRow, actorId: string): Promise<InviteLink> {
  const role: MemberRole = isMemberRole(row.role) ? row.role : "member";
  return {
    token: await decodeToken(row.project_id, row.token, actorId),
    role,
    canComment: role === "reader" && row.can_comment === true,
  };
}

type LinkError =
  | "projectNotFound"
  | "readerCannotInvite"
  | "localInstanceCannotInvite"
  | "invalidRole"
  | "databaseError";
type LinkResult =
  | { ok: true; link: InviteLink }
  | { ok: false; status: number; errorKey: LinkError };

async function guard(projectId: string, actorId: string): Promise<
  { ok: true } | { ok: false; status: number; errorKey: LinkError }
> {
  const access = await getProjectAccess(actorId, projectId);
  if (!access) return { ok: false, status: 404, errorKey: "projectNotFound" };
  if (!canInvite(access)) return { ok: false, status: 403, errorKey: "readerCannotInvite" };
  // Nobody else opens a local instance (MIN-1166): its link would reach no one.
  if (!instanceCanInvite()) return { ok: false, status: 403, errorKey: "localInstanceCannotInvite" };
  return { ok: true };
}

const LINK_COLUMNS = "project_id, token, role, can_comment";

/**
 * The project's link when it exists, null otherwise: for reads nobody asked
 * for yet, which must not create one. The owner and members only.
 */
export async function peekInviteLink(projectId: string, actorId: string): Promise<
  { ok: true; link: InviteLink | null } | Extract<LinkResult, { ok: false }>
> {
  // Read beside the access check, decoded only once access is granted.
  const [allowed, { data, error }] = await Promise.all([
    guard(projectId, actorId),
    getServiceClient().from("project_invite_links").select(LINK_COLUMNS)
      .eq("project_id", projectId).maybeSingle(),
  ]);
  if (!allowed.ok) return allowed;
  if (error) {
    console.error("[invite-link] read failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, link: data ? await toLink(data as LinkRow, actorId) : null };
}

/** The project's link, created on this first read. The owner and members only. */
export async function getInviteLink(projectId: string, actorId: string): Promise<LinkResult> {
  const service = getServiceClient();
  const read = async () => service.from("project_invite_links").select(LINK_COLUMNS)
    .eq("project_id", projectId).maybeSingle();
  // The stored row is read beside the access check; it is decoded, or created,
  // only once access is granted.
  const [allowed, stored] = await Promise.all([guard(projectId, actorId), read()]);
  if (!allowed.ok) return allowed;
  let { data, error } = stored;
  if (!error && !data) {
    const token = newToken();
    // Two first reads at once: the primary key keeps one row, and both read it.
    const insert = await service.from("project_invite_links").upsert({
      project_id: projectId,
      token: await encodeToken(projectId, token.raw),
      token_lookup: token.lookup,
      updated_by: actorId,
    }, { onConflict: "project_id", ignoreDuplicates: true });
    if (insert.error) {
      console.error("[invite-link] create failed:", insert.error.message);
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
    ({ data, error } = await read());
  }
  if (error || !data) {
    if (error) console.error("[invite-link] read failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, link: await toLink(data as LinkRow, actorId) };
}

/** The role the link grants to the people who join next. */
export async function updateInviteLinkRole(
  projectId: string,
  actorId: string,
  role: unknown,
  canComment: unknown,
): Promise<LinkResult> {
  if (!isMemberRole(role) || (canComment !== undefined && typeof canComment !== "boolean")) {
    return { ok: false, status: 400, errorKey: "invalidRole" };
  }
  const current = await getInviteLink(projectId, actorId);
  if (!current.ok) return current;
  const { data, error } = await getServiceClient().from("project_invite_links")
    .update({
      role,
      can_comment: role === "reader" && canComment === true,
      updated_by: actorId,
      updated_at: new Date().toISOString(),
    })
    .eq("project_id", projectId)
    .select(LINK_COLUMNS)
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[invite-link] role change failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, link: await toLink(data as LinkRow, actorId) };
}

/** A new token in the same row: the old link stops working at once. */
export async function resetInviteLink(projectId: string, actorId: string): Promise<LinkResult> {
  const current = await getInviteLink(projectId, actorId);
  if (!current.ok) return current;
  const token = newToken();
  const now = new Date().toISOString();
  const { data, error } = await getServiceClient().from("project_invite_links")
    .update({
      token: await encodeToken(projectId, token.raw),
      token_lookup: token.lookup,
      updated_by: actorId,
      rotated_at: now,
      updated_at: now,
    })
    .eq("project_id", projectId)
    .select(LINK_COLUMNS)
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[invite-link] reset failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, link: await toLink(data as LinkRow, actorId) };
}

/** What a link shows before joining: the project and the role it grants. */
export interface InviteLinkPreview {
  projectId: string;
  projectName: string;
  /** Its icon, readable by a signed-out visitor holding the link. */
  projectOrb: ProjectOrbPreview;
  ownerId: string;
  role: MemberRole;
  canComment: boolean;
}

export async function previewInviteLink(token: string): Promise<InviteLinkPreview | null> {
  const normalized = token.trim();
  if (!normalized || normalized.length > TOKEN_MAX) return null;
  const { data, error } = await getServiceClient().from("project_invite_links")
    .select("project_id, role, can_comment, projects(id, owner_id, name, orb_seed, icon_url, encrypted_content, encryption_version, deleted_at)")
    .eq("token_lookup", digestInvitationToken(normalized))
    .maybeSingle();
  if (error) {
    console.error("[invite-link] lookup failed:", error.message);
    return null;
  }
  if (!data) return null;
  const embed = data.projects as unknown as
    | { id: string; owner_id: string; name?: string | null; orb_seed?: string | null;
        icon_url?: string | null; encrypted_content?: string | null;
        encryption_version?: number; deleted_at?: string | null }
    | Array<{ id: string; owner_id: string; name?: string | null; orb_seed?: string | null;
        icon_url?: string | null; encrypted_content?: string | null;
        encryption_version?: number; deleted_at?: string | null }>
    | null;
  const project = Array.isArray(embed) ? embed[0] : embed;
  if (!project || project.deleted_at) return null;
  const role: MemberRole = isMemberRole(data.role) ? data.role : "member";
  return {
    projectId: data.project_id as string,
    projectName: await decodeProjectName(project),
    projectOrb: {
      seed: projectOrbSeed({ id: data.project_id as string, orb_seed: project.orb_seed ?? null }),
      iconUrl: publicProjectIconRoute(project.icon_url ?? null, normalized, "invite_link"),
    },
    ownerId: project.owner_id,
    role,
    canComment: role === "reader" && data.can_comment === true,
  };
}

export type JoinResult =
  | { ok: true; projectId: string; joined: boolean }
  | { ok: false; error: "linkNotFound" | "memberLimitReached" | "databaseError"; limit?: number };

/**
 * Joins the project behind a link, under the owner's guest limit. Someone
 * already in the project is simply sent to it (`joined: false`).
 */
export async function joinByInviteLink(userId: string, token: string): Promise<JoinResult> {
  const preview = await previewInviteLink(token);
  if (!preview) return { ok: false, error: "linkNotFound" };
  const limit = await getMemberLimit(preview.ownerId);
  const { data, error } = await getServiceClient().rpc("join_project_by_invite_link", {
    p_token_lookup: digestInvitationToken(token.trim()),
    p_user_id: userId,
    p_member_limit: limit,
  });
  if (error) {
    if (error.message.includes("invite_link_not_found")) return { ok: false, error: "linkNotFound" };
    if (error.message.includes("member_limit_reached")) {
      return { ok: false, error: "memberLimitReached", limit: limit ?? 0 };
    }
    console.error("[invite-link] join failed:", error.message);
    return { ok: false, error: "databaseError" };
  }
  const result = (data ?? {}) as { project_id?: unknown; joined?: unknown; inviters?: unknown };
  const projectId = typeof result.project_id === "string" ? result.project_id : preview.projectId;
  // The email invitations the join settled: their senders hear it was
  // accepted, as when it is answered from the inbox (MIN-1106).
  if (Array.isArray(result.inviters)) {
    for (const inviter of result.inviters) {
      if (typeof inviter === "string") notifyInviter(userId, inviter, projectId, "accept");
    }
  }
  return { ok: true, projectId, joined: result.joined === true };
}
