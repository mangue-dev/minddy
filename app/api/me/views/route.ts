import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { createView, ensureBaselineViews } from "@/lib/server/views";
import { decodeView } from "@/lib/server/view-content";

/** GET /api/me/views — the caller's global (cross-project) view: the personal
 "My issues" system view, seeded first. The board has no other view since
 MIN-1154. */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const tBoard = await getTranslations("Board");
  await ensureBaselineViews({
    projectId: null,
    userId: auth.user.id,
    systemViewName: tBoard("myView"),
  });

  const { data, error } = await auth.supabase
    .from("views")
    .select("*")
    .is("project_id", null)
    .eq("kind", "my")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[api/me/views] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  return NextResponse.json(await Promise.all((data ?? []).map((row) =>
    decodeView(row, auth.user.id))));
}

/** POST /api/me/views — refused since MIN-1154 (`createView` answers
 globalViewRetired): kept so an older client gets a readable error. */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const result = await createView({
    projectId: null,
    actorId: auth.user.id,
    input: (body ?? {}) as Record<string, unknown>,
  });
  if (!result.ok) {
    const message = result.rawMessage ?? t(result.errorKey ?? "databaseError");
    return NextResponse.json({ error: message }, { status: result.status });
  }
  return NextResponse.json(result.view, { status: 201 });
}
