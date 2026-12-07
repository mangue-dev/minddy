import { NextResponse, type NextRequest } from "next/server";

import { viewGuestNotFound, viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { guestBoardConfig } from "@/lib/server/view-share-board";

type RouteContext = { params: Promise<{ token: string }> };

/**
 * GET /api/shares/[token]/board: the columns, the order and the display
 * options of a shared view as its owner last saved them (MIN-1060).
 *
 * The guest's tab asks again with the issues, so a change of the view reaches
 * an open link without a reload. The share is named by the request's header
 * like on every guest route; the token of the path must be the same one.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const shared = await viewShareGuestOfRequest(request, null);
  if (!shared) return viewGuestNotFound();
  if ("response" in shared) return shared.response;
  if (shared.guest.token !== token) return viewGuestNotFound();
  return NextResponse.json(
    { config: guestBoardConfig(shared.guest.config) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
