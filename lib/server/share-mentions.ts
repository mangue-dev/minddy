import "server-only";

import type { NextRequest } from "next/server";

import { UNTITLED_PAGE_LABEL, type MentionRef, type ResolvedMention } from "@/lib/server/mention-access";
import { resolvePageActor, type ResolvedGuestActor } from "@/lib/server/page-actor";
import { decodePageProjection } from "@/lib/server/page-content";
import { guestBranch, type GuestPageActor } from "@/lib/server/page-guest";
import { getProjectAccess } from "@/lib/server/project-access";
import { shareGuestNames } from "@/lib/server/share-guests";
import { projectMembersForGuest } from "@/lib/server/share-members";
import { findShareByToken, liveSharedPageProject } from "@/lib/server/view-shares";
import { getServiceClient } from "@/lib/supabase-service";
import { SHARE_HEADER } from "@/lib/share-access";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The share guest a mention request comes from (MIN-1065), or null when the
 * request names no share, or names one that does not open for it. The route
 * has no project in its address: the share's page gives it.
 */
export async function mentionGuestOfRequest(request: NextRequest): Promise<ResolvedGuestActor | null> {
  const token = request.headers.get(SHARE_HEADER);
  if (!token) return null;
  const share = await findShareByToken(token);
  if (!share?.page_id) return null;
  const projectId = await liveSharedPageProject(share.page_id);
  if (!projectId) return null;
  const resolved = await resolvePageActor(request, projectId, null);
  return resolved.ok && resolved.actor.kind === "guest" ? resolved.actor : null;
}

/**
 * What a share guest may see of the mentions a text makes: the project's
 * members, by name and portrait, and the pages of the shared branch. Every
 * other target (an issue, an objective, a page outside the branch) answers as
 * unavailable, exactly like a target that does not exist. `guestLabel` writes
 * the name of another guest of the link, as "Name (guest)".
 */
export async function resolvedMentionsForGuest(
  guest: GuestPageActor,
  refs: readonly MentionRef[],
  guestLabel: (name: string) => string,
): Promise<ResolvedMention[]> {
  const service = getServiceClient();
  const wantsMembers = refs.some((ref) => ref.type === "member");
  const pageIds = [...new Set(refs.filter((ref) => ref.type === "page").map((ref) => ref.id))];
  const [membersView, branch] = await Promise.all([
    wantsMembers ? projectMembersForGuest(guest.projectId) : null,
    pageIds.length ? guestBranch(service, guest) : new Set<string>(),
  ]);
  const members = new Map((membersView?.members ?? []).map((member) => [member.user_id, member]));
  // A person mention may name another guest of the same link, one who has
  // since left included: a name already written stays readable.
  const unknown = [...new Set(refs
    .filter((ref) => ref.type === "member" && !members.has(ref.id) && UUID.test(ref.id))
    .map((ref) => ref.id))];
  const guests = new Map<string, string>();
  if (unknown.length) {
    const { data, error } = await service.from("share_guests").select("id")
      .eq("project_id", guest.projectId).eq("share_id", guest.shareId).in("id", unknown);
    if (error) throw new Error("Unable to read the mentioned guests");
    const sameLink = (data ?? []).map((row) => row.id as string);
    for (const [id, name] of await shareGuestNames(guest.projectId, sameLink)) guests.set(id, name);
  }
  const reachable = pageIds.filter((id) => branch.has(id));
  const pages = new Map<string, { title: string; icon: string | null; database: boolean }>();
  if (reachable.length) {
    const { data, error } = await service.from("pages")
      .select("id, project_id, title, icon, database_schema, deleted_at, encrypted_content, encryption_version")
      .in("id", reachable).eq("project_id", guest.projectId).is("deleted_at", null);
    if (error) throw new Error("Unable to read the mentioned pages");
    const decoded = await Promise.all((data ?? []).map((row) => decodePageProjection(row, null)));
    for (const row of decoded) {
      pages.set(row.id as string, {
        title: (typeof row.title === "string" ? row.title.trim() : "") || UNTITLED_PAGE_LABEL,
        icon: typeof row.icon === "string" && row.icon ? row.icon : null,
        database: Array.isArray(row.database_schema),
      });
    }
  }
  return refs.map((ref): ResolvedMention => {
    if (ref.type === "member") {
      const member = members.get(ref.id);
      if (member?.full_name) {
        return { type: ref.type, id: ref.id, label: member.full_name, seed: member.avatar_seed };
      }
      const other = guests.get(ref.id);
      return other
        ? { type: ref.type, id: ref.id, label: guestLabel(other), seed: ref.id }
        : { type: ref.type, id: ref.id, label: null };
    }
    const page = ref.type === "page" ? pages.get(ref.id) : undefined;
    return page
      ? { type: ref.type, id: ref.id, label: page.title, icon: page.icon, database: page.database }
      : { type: ref.type, id: ref.id, label: null };
  });
}

/**
 * Name the share guests a member's text mentions (MIN-1065). A guest is
 * mentioned like a person, by the id of their session; the member resolver
 * knows accounts only and leaves those unavailable. Each is named when the
 * reader can open the project the guest belongs to.
 */
export async function nameGuestMentions(
  userId: string,
  mentions: ResolvedMention[],
  guestLabel: (name: string) => string,
): Promise<ResolvedMention[]> {
  const ids = [...new Set(mentions
    .filter((mention) => mention.type === "member" && mention.label === null)
    .map((mention) => mention.id))].filter((id) => UUID.test(id));
  if (ids.length === 0) return mentions;
  const { data, error } = await getServiceClient().from("share_guests")
    .select("id, project_id").in("id", ids);
  if (error) throw new Error("Unable to read the mentioned guests");
  const byProject = new Map<string, string[]>();
  for (const row of data ?? []) {
    const projectId = row.project_id as string;
    byProject.set(projectId, [...(byProject.get(projectId) ?? []), row.id as string]);
  }
  const names = new Map<string, string>();
  await Promise.all([...byProject].map(async ([projectId, guestIds]) => {
    if (!(await getProjectAccess(userId, projectId))) return;
    for (const [id, name] of await shareGuestNames(projectId, guestIds, userId)) names.set(id, name);
  }));
  return mentions.map((mention) => {
    const name = mention.type === "member" && mention.label === null ? names.get(mention.id) : undefined;
    return name ? { ...mention, label: guestLabel(name), seed: mention.id } : mention;
  });
}
