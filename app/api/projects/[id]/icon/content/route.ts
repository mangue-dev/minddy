import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { hasProjectAccess } from "@/lib/server/project-access";
import { hasLiveProjectInvitation } from "@/lib/server/invitation-access";
import {
  downloadProjectIcon,
  downloadProjectIconFromReference,
} from "@/lib/server/project-icon";
import { getBoardByToken } from "@/lib/server/feedback/boards";
import { getPublicShareTarget } from "@/lib/server/view-shares";
import { isShareUnlocked } from "@/lib/server/share-unlock";
import { findInvitationByToken } from "@/lib/server/invitation-token";
import { previewInviteLink } from "@/lib/server/invite-link";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Serve icon bytes only to a current project member, a person with a live
 invitation to the project, a valid public share, or the holder of an
 invitation or invite link token, whose sign-in screen shows the project. */
export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;
  const url = new URL(request.url);
  const token = url.searchParams.get("share_token");
  const kind = url.searchParams.get("share_kind");
  if (!UUID.test(id) || (token && token.length > 512)) {
    return new NextResponse(null, { status: 404 });
  }
  let allowed = false;
  let reference: { icon_url: unknown; icon_storage_path: unknown } | null = null;
  if (token && kind === "feedback") {
    const context = await getBoardByToken(token);
    allowed = context?.board.enabled === true && context.project.id === id;
  } else if (token && kind === "share") {
    const context = await getPublicShareTarget(token);
    allowed = context?.project.id === id &&
      await isShareUnlocked(context.share);
  } else if (token && kind === "invitation") {
    // The token already shows the project's name before sign-in (MIN-197).
    allowed = (await findInvitationByToken(token))?.projectId === id;
  } else if (token && kind === "invite_link") {
    allowed = (await previewInviteLink(token))?.projectId === id;
  } else {
    const auth = await getAuthedUser(request);
    // The access row carries the icon reference: one project read, no decode.
    const access = auth.ok
      ? await hasProjectAccess(auth.user.id, id, ["icon_url", "icon_storage_path"])
      : null;
    allowed = !!access;
    reference = access?.row ?? null;
    // Someone invited to the project sees its icon in their inbox before
    // joining (MIN-1066); `reference` stays null, so the icon is read afresh.
    if (!allowed && auth.ok) {
      allowed = await hasLiveProjectInvitation(auth.user.id, id);
    }
  }
  if (!allowed) return new NextResponse(null, { status: 404 });
  try {
    const icon = reference
      ? await downloadProjectIconFromReference(id, reference)
      : await downloadProjectIcon(id);
    if (!icon) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(icon.bytes), {
      headers: { "content-type": icon.mimeType,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff" },
    });
  } catch (error) {
    console.error("[project-icon] authorized read failed", error);
    return new NextResponse(null, { status: 500 });
  }
}
