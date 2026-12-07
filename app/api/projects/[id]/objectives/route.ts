import { loadProjectObjectives } from "@/lib/server/project-working-set-readers";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser, getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { MAX_OBJECTIVE_DESCRIPTION_LENGTH, createObjective } from "@/lib/server/objectives";
import { takeRichDocumentInput } from "@/lib/server/rich-documents";
import { seedDescriptionDocument } from "@/lib/server/description-collaboration";
import { viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { listGuestObjectives } from "@/lib/server/view-share-board";
import { parseTimeZoneCookie, TIME_ZONE_COOKIE } from "@/lib/time-zone-cookie";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/projects/[id]/objectives — the project's objectives. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060): the objectives its issues belong to.
  const shared = await viewShareGuestOfRequest(request, id);
  if (shared) {
    if ("response" in shared) return shared.response;
    return NextResponse.json(await listGuestObjectives(shared.guest), { headers: { "Cache-Control": "no-store" } });
  }
  // The RLS read overlaps the live session check, which still gates the response.
  const auth = await getAuthedUserWithRlsReads(request, ({ user, supabase }) => loadProjectObjectives({ supabase, user }, id));
  if (!auth.ok) return auth.response;
  const [t, result] = await Promise.all([getTranslations("ApiErrors"), auth.reads ?? loadProjectObjectives(auth, id)]);
  if (!result.ok) return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
  return NextResponse.json(result.data);
}

/** POST /api/projects/[id]/objectives — create an objective (any member). */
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
  // The editor sends its document (MIN-728): the description is derived from
  // it here, never taken from the client.
  const input = { ...((body ?? {}) as Record<string, unknown>) };
  const document = await takeRichDocumentInput(input, {
    document: "description_doc", markdown: "description",
    maxLength: MAX_OBJECTIVE_DESCRIPTION_LENGTH,
  });
  if (!document.ok) {
    return NextResponse.json({ error: t(document.errorKey) }, { status: 400 });
  }
  // Smart Fill reads a written deadline in the author's time zone (MIN-919):
  // the form sends it, and the browser's cookie stands in when it does not.
  if (typeof input.time_zone !== "string") {
    const zone = parseTimeZoneCookie(request.cookies.get(TIME_ZONE_COOKIE)?.value);
    if (zone) input.time_zone = zone;
  }
  const result = await createObjective({
    projectId: id,
    actorId: auth.user.id,
    input,
  });
  if (!result.ok) {
    const message = result.rawMessage ?? t(result.errorKey ?? "databaseError");
    return NextResponse.json({ error: message }, { status: result.status });
  }
  await seedDescriptionDocument(
    { kind: "objective", id: result.objective.id as string, projectId: id },
    document.content,
    typeof input.description === "string" ? input.description : ""
  );
  return NextResponse.json(result.objective, { status: 201 });
}
