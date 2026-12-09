import { loadProjectIssues } from "@/lib/server/project-working-set-readers";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser, getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { getProjectAccess } from "@/lib/server/project-access";
import { measureAllStartupPhase, withRequestTiming, type AllStartupTiming } from "@/lib/server/all-startup-timing";
import { createIssueForProject } from "@/lib/server/create-issue";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/server/update-issue";
import { takeRichDocumentInput } from "@/lib/server/rich-documents";
import { seedDescriptionDocument } from "@/lib/server/description-collaboration";
import { viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { listGuestIssues } from "@/lib/server/view-share-board";

type RouteContext = { params: Promise<{ id: string }> };

// Enough to cover the two automations of creation: Smart-fill, which
// runs IN the request and therefore delays the response (a model call, limited to
// 20 s — this is the price of a line that is complete, cf. lib/server/smart-fill.ts),
// and the call to Smart Assign, which returns to `after()` once the response is given.
export const maxDuration = 60;

/** GET /api/projects/[id]/issues — all issues of an accessible project. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060) reads the issues the view shows.
  const shared = await viewShareGuestOfRequest(request, id);
  if (shared) {
    if ("response" in shared) return shared.response;
    return NextResponse.json(await listGuestIssues(shared.guest), { headers: { "Cache-Control": "no-store" } });
  }
  return withRequestTiming(request, async (timing) => {
    // The RLS reads overlap the live session check. Their responses, and so
    // every decryption and the response body, still wait for it.
    const auth = await measureAllStartupPhase(timing, "auth", () =>
      getAuthedUserWithRlsReads(request, ({ user, supabase }) => loadProjectIssues({ supabase, user }, id, timing)));
    if (!auth.ok) return auth.response;
    const [t, result] = await Promise.all([getTranslations("ApiErrors"), auth.reads ?? loadProjectIssues(auth, id, timing)]);
    if (!result.ok) return NextResponse.json({ error: t(result.errorKey) }, { status: result.status });
    const serialize = () => NextResponse.json(result.data);
    return timing ? timing.sync("json", serialize) : serialize();
  });
}

/** POST /api/projects/[id]/issues — create an issue (assigns KEY-number atomically). */
export function POST(request: NextRequest, context: RouteContext) {
  return withRequestTiming(request, (timing) => createIssue(request, context, timing));
}

async function createIssue(request: NextRequest, { params }: RouteContext, timing: AllStartupTiming | undefined) {
  const { id } = await params;
  const auth = await measureAllStartupPhase(timing, "auth", () => getAuthedUser(request));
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

  const payload = { ...((body ?? {}) as Record<string, unknown>) };
  // The creation dialog sends its editor document (MIN-728): the description
  // is derived from it here.
  const document = await takeRichDocumentInput(payload, {
    document: "description_doc", markdown: "description", maxLength: MAX_DESCRIPTION_LENGTH,
  });
  if (!document.ok) {
    return NextResponse.json({ error: t(document.errorKey) }, { status: 400 });
  }
  const result = await measureAllStartupPhase(timing, "write", () => createIssueForProject({
    projectId: id,
    projectName: access.project.name,
    actorId: auth.user.id,
    input: payload,
    // The id that the optimistic card already carries on the browser side: the line is born
    // with, otherwise the direct reports a creation that the client does not recognize
    // like his and the map appears in duplicate (lib/optimistic-issue.ts).
    // Validated as UUID by the core, which otherwise ignores it.
    rowId: typeof payload.id === "string" ? payload.id : null,
  }));
  if (!result.ok) {
    const message =
      result.rawMessage ?? t(result.errorKey ?? "databaseError", result.params);
    return NextResponse.json({ error: message }, { status: result.status });
  }
  await seedDescriptionDocument(
    { kind: "issue", id: result.issue.id as string, projectId: id },
    document.content,
    typeof payload.description === "string" ? payload.description : ""
  );
  return NextResponse.json(result.issue, { status: 201 });
}
