import { NextResponse, type NextRequest } from "next/server";

import { requireMember } from "@/lib/server/page-actor";
import { pageReadAccess } from "@/lib/server/pages";
import { shareLiveTopicsForPage } from "@/lib/server/share-live";

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/**
 * GET — the caret channels of the share links that cover this page
 * (MIN-1065), for a member who edits it beside the links' guests. Empty for a
 * page no live link reaches. A guest gets their own link's channel with the
 * page itself and never asks here.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id, pageId } = await params;
  const auth = await requireMember(request);
  if (!auth.ok) return auth.response;
  if (!(await pageReadAccess(auth.user.id, id, pageId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const topics = await shareLiveTopicsForPage(id, pageId);
  return NextResponse.json({ topics }, { headers: { "Cache-Control": "no-store" } });
}
