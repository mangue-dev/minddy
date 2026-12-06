import "server-only";

import { authenticationProof } from "@/lib/server/encryption/auth-proof";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * WHERE THE CARETS OF A SHARED PAGE TRAVEL (MIN-1065).
 *
 * Members exchange carets on a private Realtime channel bound to their
 * project membership (lib/page-collaboration-presence.ts). A share guest has
 * no account and cannot join it. Each live link that lets guests comment or
 * edit therefore has one more channel, public in Realtime's terms and named
 * by a value nobody can guess: an HMAC of the share and its generation.
 *
 * The topic is handed to the link's guests, once unlocked, and to the members
 * who open a page the link covers. It rotates with the generation: changing
 * the password or the access, or disabling the link, leaves the old topic to
 * whoever held it, with nobody on it.
 *
 * What travels there is what a caret is: a position in a page the holder can
 * already read, and the name its publisher claims. Never content.
 */
export function shareLiveTopic(share: { id: string; generation: number }): string {
  return `share-live:${authenticationProof("share_live", [share.id, String(share.generation)])}`;
}

/** A page's ancestors are walked this far; a deeper branch is not followed. */
const MAX_DEPTH = 32;

/**
 * The caret topics of the live links that cover a page: the links on the page
 * itself and, with subpages included, on a page above it. The caller has
 * checked that the reader is a member who reads this page.
 */
export async function shareLiveTopicsForPage(projectId: string, pageId: string): Promise<string[]> {
  const service = getServiceClient();
  const chain: string[] = [];
  let cursor: string | null = pageId;
  while (cursor && chain.length < MAX_DEPTH && !chain.includes(cursor)) {
    const { data, error }: { data: { id: string; parent_id: string | null } | null; error: unknown } =
      await service.from("pages").select("id, parent_id")
        .eq("id", cursor).eq("project_id", projectId).is("deleted_at", null).maybeSingle();
    if (error) throw new Error("Unable to read the page's branch");
    if (!data) break;
    chain.push(data.id);
    cursor = data.parent_id;
  }
  if (chain.length === 0) return [];
  const { data: shares, error } = await service.from("view_shares")
    .select("id, page_id, include_children, generation")
    .in("page_id", chain).eq("level", "password").in("access", ["comment", "edit"])
    .is("disabled_at", null);
  if (error) throw new Error("Unable to read the page's links");
  return (shares ?? [])
    .filter((share) => share.page_id === pageId || share.include_children === true)
    .map((share) => shareLiveTopic({ id: share.id as string, generation: Number(share.generation) }));
}
