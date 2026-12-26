import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { getProjectAccess } from "@/lib/server/project-access";
import { MAX_IMPORT_ISSUES } from "@/lib/import/types";
import { importCsvIntoProject } from "@/lib/server/import-csv";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";

type RouteContext = { params: Promise<{ id: string }> };

// Bulk import: number reservation is one RPC per issue, so a 1000-issue file
// needs real headroom beyond the default.
export const maxDuration = 120;

/**
 * POST /api/projects/[id]/import — import issues from a CSV export
 * (Linear / Jira / Notion / generic). Body: `{ csv: string, mapping?: object }`.
 * The client already ran the same mapCsvToIssues for its preview; the server
 * re-runs it on the raw text because the payload can't be trusted. Owner-only:
 * a bad file creates hundreds of issues at once.
 *
 * `mapping` is the reading plan that the user SAW in the preview, after
 * the model proposal and its own corrections. It is replayed as is,
 * but cleaned first (`sanitizeMapping`, in `mapCsvToIssues`): it cannot
 * carry only known enumeration fields and values, on columns
 * of the file as the server has just reread it. Absent, detection by
 * headers regain control.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const rl = checkSessionRateLimit(auth.user.id, "project-import");
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests", retry_after: rl.retryAfter },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }
  const t = await getTranslations("ApiErrors");

  const access = await getProjectAccess(auth.user.id, id);
  if (!access) {
    return NextResponse.json({ error: t("projectNotFound") }, { status: 404 });
  }
  if (!access.isOwner) {
    return NextResponse.json({ error: t("importOwnerOnly") }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }

  const { csv, mapping } = (body ?? {}) as { csv?: unknown; mapping?: unknown };
  try {
    const result = await importCsvIntoProject({
      projectId: id, actorId: auth.user.id, csv: typeof csv === "string" ? csv : "", mapping,
    });
    if (!result.ok) {
      return NextResponse.json(
        { error: t(result.errorKey, { max: MAX_IMPORT_ISSUES }) },
        { status: result.status },
      );
    }
    return NextResponse.json(
      {
        source: result.source,
        created: result.outcome.created,
        categories_created: result.outcome.categoriesCreated,
        sub_issues_linked: result.outcome.subIssuesLinked,
        assigned: result.outcome.assigned,
        warnings: result.warnings,
      },
      { status: 201 },
    );
  } catch (error) {
    if (isPlanLimitError(error)) return planLimitResponse(error);
    throw error;
  }
}
