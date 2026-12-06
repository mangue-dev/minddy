import type { ShareAccess } from "./types";
import type { MemberRole } from "./project-roles";

/**
 * What a share link grants, for the code both sides share (MIN-1065).
 *
 * The server stays the authority: these values only say which header names a
 * share, and which capabilities the guest interface shows.
 */

/** Request header that carries a share's URL token to the page API. */
export const SHARE_HEADER = "x-minddy-share";

/** Error code of a guest request whose share must be unlocked (again). */
export const SHARE_LOCKED_CODE = "share_locked";

export const SHARE_ACCESS_LEVELS: readonly ShareAccess[] = ["read", "comment", "edit"];

export function isShareAccess(value: unknown): value is ShareAccess {
  return value === "read" || value === "comment" || value === "edit";
}

/**
 * The role the interface shows a guest. A guest who has not given a name yet
 * is shown what the link grants: the first gesture asks for the name.
 * Sharing, Numo and project administration are never a guest's; the guest
 * shell withholds them separately (lib/share-context.tsx).
 */
export function shareViewerRole(access: ShareAccess): { role: MemberRole; canComment: boolean } {
  return access === "edit"
    ? { role: "member", canComment: true }
    : { role: "reader", canComment: access === "comment" };
}
