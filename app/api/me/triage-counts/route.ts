import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthedUserWithRlsReads } from "@/lib/server/api-auth";
import { getServiceClient } from "@/lib/supabase-service";
import { parseCountMap } from "@/lib/server/project-issue-response";
import type { ProjectTriageCount, TriageCountsResponse } from "@/lib/types";

/**
 * GET /api/me/triage-counts — what's waiting to be sorted in each of my
 * projects: tickets in triage status, and returns still open or planned.
 *
 * A separate route, based on the model of /api/me/smart-assign-warnings: the sidebar
 * carries these figures on ALL non-project pages, while
 * /api/me/summary — which reconciles the cycles timeline before reading —
 * is far too expensive to be mounted everywhere. Here, two grouped counts.
 *
 * The two halves are also the Triage and Feedback badges of the project's
 * own navigation (components/project-nav-model.tsx), so a project row's number
 * is exactly the sum of the two badges read on entering it.
 */
export async function GET(request: NextRequest) {
  // Both RLS reads start together and overlap the live session check, which
  // still gates the response. The service-role feedback read below depends on
  // the project ids and therefore waits for both.
  const readScope = (supabase: SupabaseClient) => Promise.all([
    // Tickets go through the user's client: RLS limits reading to my
    // projects. This list ALSO serves as a scope: it excludes trashed
    // projects, and the feedback read must exclude them with it.
    supabase.from("projects").select("id").is("deleted_at", null),
    // Counted per project in SQL (MIN-910): one entry per project instead of
    // one row per ticket, never cut by the row cap. The function joins the
    // project to drop trashed ones: throwing away a project does not affect
    // its tickets (they come back with it) and RLS does not look at the
    // project's `deleted_at`, so without the join they fell in `counts` under
    // the id of a project the sidebar no longer lists.
    supabase.rpc("triage_issue_counts"),
  ]);
  const auth = await getAuthedUserWithRlsReads(request, ({ supabase }) => readScope(supabase));
  if (!auth.ok) return auth.response;

  const [{ data: projectRows, error: projectsError }, triageRes] = await (auth.reads ?? readScope(auth.supabase));
  if (projectsError) {
    console.error("[api/me/triage-counts] projects load failed:", projectsError.message);
    return NextResponse.json({ counts: {} } satisfies TriageCountsResponse);
  }
  const projectIds = ((projectRows ?? []) as { id: string }[]).map((p) => p.id);
  if (projectIds.length === 0) {
    return NextResponse.json({ counts: {} } satisfies TriageCountsResponse);
  }

  // The `feedback_*` tables are RLS deny-all (see
  // supabase/migrations/…_feedback.sql), hence a service-role count limited
  // to the ids read under RLS above. It cannot be expressed without them.
  const feedbackRes = await getServiceClient()
    .rpc("open_feedback_counts", { p_project_ids: projectIds });

  // A reading failure is not a 500 error: these numbers decorate a
  // sidebar mounted on all pages, and a 500 per navigation would
  // more noise than the badge provides service. We journal, and half
  // who responded is displayed alone.
  const triage = triageRes.error ? null : parseCountMap(triageRes.data);
  if (!triage) {
    console.error("[api/me/triage-counts] triage load failed:", triageRes.error?.message ?? "invalid counts");
  }
  const feedback = feedbackRes.error ? null : parseCountMap(feedbackRes.data);
  if (!feedback) {
    console.error("[api/me/triage-counts] feedback load failed:", feedbackRes.error?.message ?? "invalid counts");
  }

  // Only projects listed above: a count for any other id is dropped.
  const listed = new Set(projectIds);
  const counts: Record<string, ProjectTriageCount> = {};
  const add = (half: keyof ProjectTriageCount, tally: Map<string, number> | null) => {
    for (const [projectId, n] of tally ?? []) {
      if (!listed.has(projectId) || n === 0) continue;
      (counts[projectId] ??= { triage: 0, feedback: 0 })[half] = n;
    }
  };
  add("triage", triage);
  add("feedback", feedback);

  return NextResponse.json({ counts } satisfies TriageCountsResponse);
}
