import { readIssueEvents } from "@/lib/server/issue-event-store";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { shareGuestOfRequest } from "@/lib/server/page-actor";
import { nameRowAuthors } from "@/lib/server/share-guests";

type RouteContext = { params: Promise<{ id: string; pageId: string }> };

/**
 * GET /api/projects/[id]/pages/[pageId]/events — page activity (MIN-278).
 *
 * The exact twin of a goal's activity route: same table
 * (`issue_events`, polymorphic), same hydration of MCP actors, same sorting
 * chronological. The guard is the RLS — `issue_events_select` has won its branch
 * “page of which project I am a member” in the migration — hence the client
 * SESSION and not the client service: the access control is already written once
 * times, as a base, for the other three parents.
 *
 * The BASKET page keeps its activity readable, just as it keeps its history
 * (MIN-277): the page policy only hides the line, and “it has disappeared, which
 * deleted it? » is precisely the question after the incident.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id, pageId } = await params;
  const shared = await shareGuestOfRequest(request, id, pageId);
  if (shared && "response" in shared) return shared.response;
  // Activity is the page's history, told gesture by gesture: like its
  // versions it belongs to the project. A guest reads the comments, which
  // their own route serves.
  if (shared) return NextResponse.json([]);
  // The RLS read overlaps the live session check, which still gates the response.
  const auth = await getAuthedUserWithRlsReads(request, ({ user, supabase }) =>
    readIssueEvents(supabase, { page_id: pageId }, { actorId: user.id }));
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  const { data, error } = await (auth.reads ?? readIssueEvents(auth.supabase, { page_id: pageId }, { actorId: auth.user.id }));

  if (error) {
    console.error("[api/pages/:id/events] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  const keyActors = await resolveApiKeyActors(
    (data ?? []).map((e) => e.api_key_id as string | null)
  );

  const named = await nameRowAuthors(id, (data ?? []) as unknown as Record<string, unknown>[], {
    accountColumn: "actor_id", actorId: auth.user.id,
  });
  return NextResponse.json(
    named.map((event) => ({
      ...event,
      api_key_name: keyActors.get(event.api_key_id as string)?.name ?? null,
      api_key_agent: keyActors.get(event.api_key_id as string)?.agent ?? null,
    }))
  );
}
