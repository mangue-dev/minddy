import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { requireProjectMember } from "@/lib/server/feedback/team-guard";
import { isAccentColor } from "@/lib/feedback/accent";
import { FEEDBACK_TAB_KEY, MAX_BOARD_TAB_ORDER } from "@/lib/feedback/board-state";
import { isUuid } from "@/lib/app-urls";
import {
  clearSsoSecret,
  disableBoardForProject,
  enableBoardForProject,
  getBoardForProject,
  rotateBoardToken,
  rotateSsoSecret,
  setBoardAccent,
  setBoardAllowComments,
  setBoardShowCategories,
  setBoardShowFeedback,
  setBoardTabOrder,
} from "@/lib/server/feedback/boards";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Collaboration board settings (MIN-37). GET for any member; the mutations
 * (publication, token rotation, SSO secret) are owner-only, like
 * integrations. The SSO secret is only returned to the owner.
 *
 * Which shared views and pages have a tab on the board is not set here: each
 * link says so itself (MIN-1060, `PATCH /api/projects/[id]/shares`).
 */

function boardPayload(
  board: Awaited<ReturnType<typeof getBoardForProject>>,
  isOwner: boolean,
  /** Readers never receive the board token (MIN-693). */
  canWrite: boolean
) {
  if (!board) return null;
  return {
    enabled: board.enabled,
    show_feedback: board.show_feedback,
    tab_order: board.tab_order ?? [],
    show_categories: board.show_categories,
    allow_comments: board.allow_comments,
    accent_light: board.accent_light,
    accent_dark: board.accent_dark,
    token: canWrite ? board.token : null,
    sso_secret: isOwner ? board.sso_secret : null,
    sso_configured: board.sso_secret !== null,
  };
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const guard = await requireProjectMember(request, id);
  if (!guard.ok) return guard.response;

  const board = await getBoardForProject(id);
  return NextResponse.json({
    board: boardPayload(board, guard.access.isOwner, guard.access.canWrite),
  });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const guard = await requireProjectMember(request, id);
  if (!guard.ok) return guard.response;
  const t = await getTranslations("ApiErrors");
  if (!guard.access.isOwner) {
    return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  // `null` is valid JSON: reading body.enabled on it would make a 500.
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
  if (typeof body.enabled === "boolean") {
    if (body.enabled) {
      // Turning the board on may say at once whether it carries "Feedback".
      const board = await enableBoardForProject(
        id, typeof body.show_feedback === "boolean" ? body.show_feedback : undefined);
      if (!board) {
        return NextResponse.json({ error: t("databaseError") }, { status: 500 });
      }
    } else {
      const ok = await disableBoardForProject(id);
      if (!ok) {
        return NextResponse.json({ error: t("databaseError") }, { status: 500 });
      }
    }
  }
  if (typeof body.show_feedback === "boolean" && body.enabled !== true) {
    const ok = await setBoardShowFeedback(id, body.show_feedback);
    if (!ok) {
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  // The order of the tabs: "feedback" and share ids. It only orders, so an
  // id that is not on the board is harmless and never becomes a tab.
  if ("tab_order" in body) {
    const order = body.tab_order;
    if (
      !Array.isArray(order) ||
      order.length > MAX_BOARD_TAB_ORDER ||
      !order.every((key) => typeof key === "string" && (key === FEEDBACK_TAB_KEY || isUuid(key))) ||
      new Set(order).size !== order.length
    ) {
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
    }
    const ok = await setBoardTabOrder(id, order as string[]);
    if (!ok) {
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  if (typeof body.show_categories === "boolean") {
    const ok = await setBoardShowCategories(id, body.show_categories);
    if (!ok) {
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  if (typeof body.allow_comments === "boolean") {
    const ok = await setBoardAllowComments(id, body.allow_comments);
    if (!ok) {
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  // Optional accent (MIN-59): each field is either a valid hex or null
  // (return to default). A non-null non-hex value is rejected.
  const accentPatch: { accent_light?: string | null; accent_dark?: string | null } = {};
  for (const field of ["accent_light", "accent_dark"] as const) {
    if (field in body) {
      const value = body[field];
      if (value !== null && !isAccentColor(value)) {
        return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
      }
      accentPatch[field] = value as string | null;
    }
  }
  if (Object.keys(accentPatch).length > 0) {
    const ok = await setBoardAccent(id, accentPatch);
    if (!ok) {
      return NextResponse.json({ error: t("databaseError") }, { status: 500 });
    }
  }
  if (
    typeof body.enabled !== "boolean" &&
    typeof body.show_feedback !== "boolean" &&
    !("tab_order" in body) &&
    typeof body.show_categories !== "boolean" &&
    typeof body.allow_comments !== "boolean" &&
    Object.keys(accentPatch).length === 0
  ) {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

  return NextResponse.json({ board: boardPayload(await getBoardForProject(id), true, true) });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const guard = await requireProjectMember(request, id);
  if (!guard.ok) return guard.response;
  const t = await getTranslations("ApiErrors");
  if (!guard.access.isOwner) {
    return NextResponse.json({ error: t("ownerOnly") }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  // `null` is valid JSON: reading body.action on it would do a 500.
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }

  const board = await getBoardForProject(id);
  if (!board) {
    return NextResponse.json({ error: t("feedbackNotFound") }, { status: 404 });
  }

  switch (body.action) {
    case "rotate_token": {
      const rotated = await rotateBoardToken(id);
      if (!rotated) {
        return NextResponse.json({ error: t("databaseError") }, { status: 500 });
      }
      return NextResponse.json({ board: boardPayload(rotated, true, true) });
    }
    case "rotate_sso": {
      const secret = await rotateSsoSecret(id);
      if (!secret) {
        return NextResponse.json({ error: t("databaseError") }, { status: 500 });
      }
      const fresh = await getBoardForProject(id);
      return NextResponse.json({ board: boardPayload(fresh, true, true) });
    }
    case "clear_sso": {
      const ok = await clearSsoSecret(id);
      if (!ok) {
        return NextResponse.json({ error: t("databaseError") }, { status: 500 });
      }
      const fresh = await getBoardForProject(id);
      return NextResponse.json({ board: boardPayload(fresh, true, true) });
    }
    default:
      return NextResponse.json({ error: t("invalidRequest") }, { status: 400 });
  }
}
