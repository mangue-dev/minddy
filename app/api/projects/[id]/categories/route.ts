import { categoryStore } from "@/lib/server/category-store";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser, getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { createCategory } from "@/lib/server/categories";
import { viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { listGuestCategories } from "@/lib/server/view-share-board";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/projects/[id]/categories — the project's categories, in display order. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060): the categories its issues carry.
  const shared = await viewShareGuestOfRequest(request, id);
  if (shared) {
    if ("response" in shared) return shared.response;
    return NextResponse.json(await listGuestCategories(shared.guest), { headers: { "Cache-Control": "no-store" } });
  }
  // The RLS read overlaps the live session check, which still gates the response.
  const auth = await getAuthedUserWithRlsReads(request, async ({ user, supabase }) =>
    categoryStore(supabase, user.id).select("*").eq("project_id", id).order("position", { ascending: true }));
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const { data, error } = await (auth.reads ?? categoryStore(auth.supabase, auth.user.id)
    .select("*")
    .eq("project_id", id)
    .order("position", { ascending: true }));

  if (error) {
    console.error("[api/categories] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  return NextResponse.json(data);
}

/** POST /api/projects/[id]/categories — create a category (any member). */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const result = await createCategory({
    projectId: id,
    actorId: auth.user.id,
    input: (body ?? {}) as Record<string, unknown>,
  });
  if (!result.ok) {
    const message = result.rawMessage ?? t(result.errorKey ?? "databaseError");
    return NextResponse.json({ error: message }, { status: result.status });
  }
  return NextResponse.json(result.category, { status: 201 });
}
