import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { listProjectShares } from "@/lib/server/share-stats";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/projects/[id]/shares — what the project shares by link, with each
 * link's statistics (MIN-1065): the "Shared items" settings tab.
 *
 * The answer carries the links' tokens, so it takes write access: a reader
 * never sees a share token (MIN-693).
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }
  if (!access.canWrite) {
    return NextResponse.json({ error: t("readOnlyProject") }, { status: 403 });
  }

  try {
    return NextResponse.json(
      { shares: await listProjectShares(id, auth.user.id) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("[api/projects/:id/shares] list failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}
