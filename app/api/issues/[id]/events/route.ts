import { issueStore } from "@/lib/server/issue-store";
import { readIssueEvents } from "@/lib/server/issue-event-store";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { getProjectAccess } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";
import { viewGuestNotFound, viewShareGuestOfRequest } from "@/lib/server/view-share-actor";
import { guestSeesIssue, toGuestEvent } from "@/lib/server/view-share-board";
import type { IssueEvent } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/issues/[id]/events — the issue's activity log (RLS: project access). */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  // The guest of a shared view (MIN-1060) reads the changes of what they see
  // on the issue, with who made them; the rest of the log stays the team's.
  const shared = await viewShareGuestOfRequest(request, null);
  if (shared) {
    if ("response" in shared) return shared.response;
    if (!(await guestSeesIssue(shared.guest, id))) return viewGuestNotFound();
    const log = await readIssueEvents(getServiceClient(), { issue_id: id },
      { actorId: null, projectId: shared.guest.projectId, integrations: true });
    if (log.error) return viewGuestNotFound();
    const keys = await resolveApiKeyActors((log.data ?? []).map((e) => e.api_key_id as string | null));
    const events = (log.data ?? []).flatMap(({ integration, ...event }) => {
      const guestEvent = toGuestEvent({
        ...event,
        integration_name: (integration as { name: string } | null)?.name ?? null,
        api_key_name: keys.get(event.api_key_id as string)?.name ?? null,
        api_key_agent: keys.get(event.api_key_id as string)?.agent ?? null,
      } as unknown as IssueEvent);
      return guestEvent ? [guestEvent] : [];
    });
    return NextResponse.json(events, { headers: { "Cache-Control": "no-store" } });
  }
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  // `issue_events` is polymorphic and its RLS predicate follows the issue
  // relationship. Resolve the ticket and project membership explicitly before
  // using the service client, matching the internal feedback activity routes.
  const service = getServiceClient();
  const { data: issue, error: issueError } = await issueStore(service).select("project_id")
    .eq("id", id)
    .maybeSingle();

  if (issueError) {
    console.error("[api/events] issue lookup failed:", issueError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }
  if (!issue || !(await getProjectAccess(auth.user.id, issue.project_id as string))) {
    return NextResponse.json({ error: t("issueNotFound") }, { status: 404 });
  }

  const { data, error } = await readIssueEvents(service, { issue_id: id }, { actorId: auth.user.id, projectId: issue.project_id, integrations: true });

  if (error) {
    console.error("[api/events] list failed:", error.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  // MCP Actions: Resolve key (name + agent) via customer service — the
  // policy RLS of api_keys is owner-only, a project member would not see
  // the key name of another member by join.
  const keyActors = await resolveApiKeyActors(
    (data ?? []).map((e) => e.api_key_id as string | null)
  );

  // Flatten the embedded integration into integration_name for the timeline.
  return NextResponse.json(
    (data ?? []).map(({ integration, ...event }) => ({
      ...event,
      integration_name:
        (integration as { name: string } | null)?.name ?? null,
      api_key_name: keyActors.get(event.api_key_id as string)?.name ?? null,
      api_key_agent: keyActors.get(event.api_key_id as string)?.agent ?? null,
    }))
  );
}
