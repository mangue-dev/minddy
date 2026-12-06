import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { resolvePageActor } from "@/lib/server/page-actor";
import { getProjectAccess } from "@/lib/server/project-access";
import { listProjectShareGuests } from "@/lib/server/share-guests";

type RouteContext = { params: Promise<{ id: string }> };

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * GET /api/projects/[id]/share-guests — the guests a mention menu offers
 * beside the project's members (MIN-1065): `{ guests: [{ id, name, label }] }`, where
 * `label` is the name as the interface writes a guest's, "Name (guest)".
 *
 * A member reads the guests of every page link of the project. A share guest
 * reads the guests of their own link, the people who see the same pages.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const resolved = await resolvePageActor(request, id, null);
  if (!resolved.ok) return resolved.response;
  const t = await getTranslations("ApiErrors");
  const { actor } = resolved;
  if (actor.kind === "member" && !(await getProjectAccess(actor.id, id))) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404, headers: NO_STORE });
  }
  try {
    const guests = await listProjectShareGuests(id,
      actor.kind === "guest" ? actor.shareId : null,
      actor.kind === "member" ? actor.id : null);
    const tCommon = await getTranslations("Common");
    return NextResponse.json({
      guests: guests.map((guest) => ({ ...guest, label: tCommon("guestName", { name: guest.name }) })),
    }, { headers: NO_STORE });
  } catch {
    console.error("[api/projects/:id/share-guests] list failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500, headers: NO_STORE });
  }
}
