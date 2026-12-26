import { issueStore } from "@/lib/server/issue-store";
import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getServiceClient } from "@/lib/supabase-service";
import { decodePageProjection } from "@/lib/server/page-content";
import { ensureCycles, toCycleInfo, todayInTz } from "@/lib/server/cycles";
import { resolveCyclePrefs } from "@/lib/cycle-prefs";
import { OPEN_STATUSES } from "@/lib/issue-constants";
import { dueSoonUpperBound, isDueSoon } from "@/lib/due-soon";
import type {
  BoardCycles,
  HomeSummaryIssue,
  HomeSummaryPage,
  HomeSummaryResponse,
} from "@/lib/types";

/** How many cycles the date picker lists (aligned to /api/me/board). */
const PAST_CYCLES_SHOWN = 8;

/**
 * Dashboard ticket columns: what the sections display or
 * sort, nothing more.
 *
 * `projects!inner(deleted_at)` is not a displayed column, it is the FILTER
 * from the trash: putting a project in the trash does not affect its tickets
 * (DELETE /api/projects/[id]: “its tickets, objectives and feedback do not move
 * not"), and `can_access_project` does not look at `deleted_at` — the tickets of a
 * Project thrown away therefore continue to pass RLS. The overall board protects itself from it
 * client(`scopedIssues`, components/global-board.tsx); here it must be done in
 * SQL, so that a capped list never holds tickets the page would leave out.
 * Same join as the reconciliation of cycles (lib/server/cycles.ts).
 */
const SUMMARY_ISSUE_COLUMNS =
  "id, project_id, number, title, status, priority, effort, due_date, cycle_id, created_at, updated_at, issue_categories(category_id), projects!inner(deleted_at)";

/** The reader's tickets due soon, at most: Home shows a handful, so this only bounds a very late account. */
const DUE_SOON_LIMIT = 50;

/**
 * Open tickets assigned to the reader (MIN-1168), for Home's cards: the
 * page shows a handful, so the ceiling only keeps a crowded account from
 * reading its whole queue.
 */
const ASSIGNED_LIMIT = 30;

/**
 * The pages the reader edited last (MIN-1354), for Home's cards: it shows two
 * at most, so a few are read in case some belong to a hidden project.
 */
const RECENT_PAGES_LIMIT = 6;
const RECENT_PAGE_COLUMNS =
  "id, project_id, title, icon, encrypted_content, encryption_version, content_revision, updated_at, projects!inner(deleted_at)";

type SummaryRow = Omit<HomeSummaryIssue, "category_ids"> & {
  issue_categories?: { category_id: string }[] | null;
  /** Jointure de filtrage seulement — cf. SUMMARY_ISSUE_COLUMNS. */
  projects?: unknown;
};

/** The joining of categories happens in lines; the house wants ids. That of
 project only serves to filter the trash and does not go down to the client. */
function toSummaryIssue({
  issue_categories,
  projects: _projects,
  ...rest
}: SummaryRow): HomeSummaryIssue {
  return { ...rest, category_ids: (issue_categories ?? []).map((c) => c.category_id) };
}

/**
 * The reader's own recent pages, their titles decoded. A failure leaves Home
 * without its page cards rather than without anything.
 */
async function loadRecentPages(
  res: { data: unknown; error: { message: string } | null },
  userId: string,
): Promise<HomeSummaryPage[]> {
  if (res.error) {
    console.error("[api/me/summary] pages load failed:", res.error.message);
    return [];
  }
  try {
    return await Promise.all(((res.data ?? []) as Record<string, unknown>[]).map(async (row) => {
      const page = await decodePageProjection(row, userId) as unknown as HomeSummaryPage;
      return {
        id: page.id,
        project_id: page.project_id,
        title: page.title,
        icon: page.icon,
        updated_at: page.updated_at,
      };
    }));
  } catch {
    console.error("[api/me/summary] pages decode failed");
    return [];
  }
}

/**
 * GET /api/me/summary: what Home shows of minddy itself (MIN-89, MIN-1354).
 *
 * Apart from GET /api/me/board, which carries every ticket of every project in
 * full: here the created tickets are a SQL count, and only the reader's own
 * open tickets, those of the current cycle and the pages they edited last are
 * read, in reduced columns.
 *
 * Like the board, it first reconciles the cycle timeline (creation, closing,
 * rollover, auto-fill: lib/server/cycles.ts), which MOVES tickets. Everything
 * goes through the reader's client, so RLS limits it to their projects.
 */
export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");

  // The browser time zone serves two purposes: to reconcile the timeline of
  // cycles, and to count the days remaining before a deadline (MIN-96).
  const tz = request.nextUrl.searchParams.get("tz");
  const today = todayInTz(tz);

  // The total count reads no cycle-owned column, so it overlaps the cycle
  // reconciliation below instead of waiting for it.
  const totalRead = Promise.resolve(
    // All statuses combined: onboarding asks “have you already created a
    // ticket? ”, to which a completed ticket answers yes (lib/use-onboarding.ts).
    // Only the person's own: a project they joined already has tickets, and
    // those must not tick the step for them (MIN-1105).
    issueStore(auth.supabase).select("id, projects!inner(deleted_at)", { count: "exact", head: true })
      .is("projects.deleted_at", null)
      .is("deleted_at", null)
      .eq("created_by", auth.user.id)
  );
  // The deadline and assigned lists overlap the cycle reconciliation too. Their
  // rows carry `cycle_id`, so they are read again when it moved issues.
  // Close deadlines (MIN-96): SQL prefilter on the largest window
  // (XXL, 13 days) with no lower bound — an overdue ticket remains overdue —
  // then isDueSoon tightens the window clean to everyone's effort. Sorting
  // is already that of the section: the oldest deadline first.
  const readDueSoon = () => Promise.resolve(
    issueStore(auth.supabase).select(SUMMARY_ISSUE_COLUMNS)
      .is("projects.deleted_at", null)
      .is("deleted_at", null)
      .eq("assignee_id", auth.user.id)
      .not("due_date", "is", null)
      .in("status", [...OPEN_STATUSES])
      .lte("due_date", dueSoonUpperBound(today))
      .order("due_date", { ascending: true })
      .limit(DUE_SOON_LIMIT)
  );
  // Open tickets assigned to the reader (MIN-1168), the last moved first;
  // Home orders the few it shows by deadline and progress.
  const readAssigned = () => Promise.resolve(
    issueStore(auth.supabase).select(SUMMARY_ISSUE_COLUMNS)
      .is("projects.deleted_at", null)
      .is("deleted_at", null)
      .eq("assignee_id", auth.user.id)
      .in("status", [...OPEN_STATUSES])
      .order("updated_at", { ascending: false })
      .limit(ASSIGNED_LIMIT)
  );
  // Whether the reader's projects hold any ticket at all (MIN-1354): Home
  // greets an account without one as a new account.
  const anyIssueRead = Promise.resolve(
    issueStore(auth.supabase).select("id, projects!inner(deleted_at)")
      .is("projects.deleted_at", null)
      .is("deleted_at", null)
      .limit(1)
  );
  // The pages the reader wrote in last, themselves: an agent's edit in their
  // name is not work they left open. `pages_select` leaves the trash out.
  const recentPagesRead = Promise.resolve(
    auth.supabase.from("pages").select(RECENT_PAGE_COLUMNS)
      .is("projects.deleted_at", null)
      .eq("updated_by", auth.user.id)
      .eq("updated_kind", "human")
      .order("updated_at", { ascending: false })
      .limit(RECENT_PAGES_LIMIT)
  ).then((res) => loadRecentPages(res, auth.user.id));
  let dueSoonRead = readDueSoon();
  let assignedRead = readAssigned();
  // An early error response leaves these reads unawaited; they must not reject unhandled.
  dueSoonRead.catch(() => undefined);
  assignedRead.catch(() => undefined);
  anyIssueRead.catch(() => undefined);
  recentPagesRead.catch(() => undefined);

  const prefs = resolveCyclePrefs(
    (auth.user.user_metadata ?? null) as Record<string, unknown> | null
  );
  let cycles: BoardCycles = { enabled: false, current: null, upcoming: [], past: [] };
  if (prefs.enabled) {
    const ensured = await ensureCycles({
      service: getServiceClient(),
      userId: auth.user.id,
      prefs,
      today,
    });
    cycles = {
      enabled: true,
      current: ensured.current ? toCycleInfo(ensured.current) : null,
      upcoming: ensured.upcoming.map(toCycleInfo),
      past: ensured.past.slice(0, PAST_CYCLES_SHOWN).map(toCycleInfo),
    };
    if (ensured.issuesMoved) {
      dueSoonRead = readDueSoon();
      assignedRead = readAssigned();
    }
  }

  const currentCycleId = cycles.current?.id ?? null;

  const [totalRes, cycleIssuesRes, dueSoonRes, assignedRes, anyIssueRes, recentPages] =
    await Promise.all([
      totalRead,
      currentCycleId
        ? issueStore(auth.supabase).select(SUMMARY_ISSUE_COLUMNS)
            .is("projects.deleted_at", null)
            .is("deleted_at", null)
            .eq("cycle_id", currentCycleId)
        : Promise.resolve({ data: [], error: null }),
      dueSoonRead,
      assignedRead,
      anyIssueRead,
      recentPagesRead,
    ]);

  const firstError =
    totalRes.error ||
    cycleIssuesRes.error ||
    dueSoonRes.error ||
    assignedRes.error ||
    anyIssueRes.error;
  if (firstError) {
    console.error("[api/me/summary] load failed:", firstError.message);
    return NextResponse.json({ error: t("databaseError") }, { status: 500 });
  }

  const cycleIssues: HomeSummaryIssue[] = (
    (cycleIssuesRes.data ?? []) as SummaryRow[]
  ).map(toSummaryIssue);

  const assigned: HomeSummaryIssue[] = ((assignedRes.data ?? []) as SummaryRow[]).map(
    toSummaryIssue
  );

  const dueSoon: HomeSummaryIssue[] = ((dueSoonRes.data ?? []) as SummaryRow[])
    .map(toSummaryIssue)
    .filter((issue) => isDueSoon(issue, today, tz));

  const body: HomeSummaryResponse = {
    counts: { created: totalRes.count ?? 0 },
    cycles,
    cycleIssues,
    dueSoon,
    assigned,
    hasIssues: (anyIssueRes.data ?? []).length > 0,
    recentPages,
  };
  return NextResponse.json(body);
}
