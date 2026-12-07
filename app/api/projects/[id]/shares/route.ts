import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { getAuthedUser } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { getBoardForProject } from "@/lib/server/feedback/boards";
import { setShareOnBoard } from "@/lib/server/share-board";
import { listProjectShares } from "@/lib/server/share-stats";

type RouteContext = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/projects/[id]/shares — what the project shares by link, with each
 * link's statistics (MIN-1065) and whether the collaboration board is on
 * (MIN-1060): the "Sharing" settings tab and the share dialogs.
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
    const [shares, board] = await Promise.all([
      listProjectShares(id, auth.user.id),
      getBoardForProject(id),
    ]);
    return NextResponse.json(
      { shares, board_enabled: board?.enabled === true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("[api/projects/:id/shares] list failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}

/**
 * PATCH /api/projects/[id]/shares — put one link on the collaboration board,
 * or take it off: { share_id, on_board }.
 *
 * The only writer of that setting, whichever dialog asks. Like every other
 * setting of a link, it takes write access to the project.
 */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const { share_id, on_board } = (body ?? {}) as { share_id?: unknown; on_board?: unknown };
  if (typeof share_id !== "string" || !UUID.test(share_id) || typeof on_board !== "boolean") {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

  try {
    const done = await setShareOnBoard({
      projectId: id, shareId: share_id, actorId: auth.user.id, onBoard: on_board,
    });
    if (!done) return NextResponse.json({ error: t("invalidRequest") }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    console.error("[api/projects/:id/shares] board update failed");
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
}
