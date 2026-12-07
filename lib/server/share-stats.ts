import "server-only";

import { afterOrNow } from "@/lib/server/after-safe";
import { authenticationProof } from "@/lib/server/encryption/auth-proof";
import { decodeShareToken } from "@/lib/server/encryption/share-token-content";
import { listPages } from "@/lib/server/pages";
import { decodeView } from "@/lib/server/view-content";
import { getServiceClient } from "@/lib/supabase-service";
import type { ProjectShareSummary, ShareAccess, ShareDayStats } from "@/lib/types";

/**
 * What a project shares by link, and how much those links are used
 * (MIN-1065): the "Sharing" settings page.
 *
 * The counters are aggregated per share and per day. Nothing about a visitor
 * is kept: no address, no browser, no account. A visitor is told apart from
 * the next one, for one day and one share, by a keyed digest of their address
 * that cannot be linked to another day or another share, and that the
 * database drops after two days.
 */

const STATS_DAYS = 30;

/** Count one rendered view of a share. Best effort, after the response. */
export function recordShareVisit(shareId: string, ip: string): void {
  afterOrNow(async () => {
    const day = new Date().toISOString().slice(0, 10);
    const visitor = authenticationProof("share_visit", [shareId, day, ip]).slice(0, 40);
    const { error } = await getServiceClient().rpc("record_share_visit", {
      p_share: shareId, p_visitor_hash: visitor,
    });
    if (error) console.error("[share-stats] visit count failed");
  });
}

function utcDay(offset: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

/** The last thirty days, oldest first, with the days nobody came. */
function fillDays(rows: ShareDayStats[]): ShareDayStats[] {
  const byDay = new Map(rows.map((row) => [row.day, row]));
  const days: ShareDayStats[] = [];
  for (let offset = STATS_DAYS - 1; offset >= 0; offset--) {
    const day = utcDay(offset);
    days.push(byDay.get(day) ??
      { day, views: 0, visitors: 0, guests_active: 0, comments: 0, edits: 0 });
  }
  return days;
}

type ShareListRow = {
  id: string; token: string; level: "password" | "public"; access: string | null;
  include_children: boolean; disabled_at: string | null; created_by: string | null;
  created_at: string; generation: number | null; page_id: string | null; view_id: string | null;
  on_board: boolean | null;
};

const SHARE_COLUMNS =
  "id, token, level, access, include_children, disabled_at, created_by, created_at, generation, page_id, view_id, on_board";

/**
 * Every share of a project: its pages, its databases and its views, disabled
 * links included (their statistics are the reason the row is kept).
 *
 * The caller has checked that `actorId` may WRITE in the project: this
 * returns the links' tokens. A personal view's share is listed for its owner
 * only, like the view itself.
 */
export async function listProjectShares(
  projectId: string,
  actorId: string
): Promise<ProjectShareSummary[]> {
  const service = getServiceClient();
  const [pageShares, viewShares, pages] = await Promise.all([
    service.from("view_shares").select(`${SHARE_COLUMNS}, pages!inner(project_id, deleted_at)`)
      .eq("pages.project_id", projectId).is("pages.deleted_at", null),
    service.from("view_shares").select(`${SHARE_COLUMNS}, views!inner(*)`)
      .eq("views.project_id", projectId),
    listPages(projectId, actorId),
  ]);
  if (pageShares.error || viewShares.error || !pages.ok) {
    throw new Error("Unable to list the project's shares");
  }
  const pageById = new Map(pages.pages.map((page) => [page.id, page]));

  type Target = Pick<ProjectShareSummary, "kind" | "target_id" | "title" | "icon">;
  const listed: { row: ShareListRow; target: Target }[] = [];
  for (const row of (pageShares.data ?? []) as unknown as ShareListRow[]) {
    const page = row.page_id ? pageById.get(row.page_id) : undefined;
    if (!page) continue;
    listed.push({ row, target: {
      kind: page.database_schema ? "database" : "page",
      target_id: page.id, title: page.title, icon: page.icon ?? null,
    } });
  }
  for (const raw of (viewShares.data ?? []) as unknown as (ShareListRow & {
    views: Record<string, unknown>;
  })[]) {
    const view = await decodeView(raw.views, actorId);
    if (view.user_id && view.user_id !== actorId) continue;
    listed.push({ row: raw, target: {
      kind: "view", target_id: view.id as string, title: String(view.name ?? ""), icon: null,
    } });
  }
  if (listed.length === 0) return [];

  const ids = listed.map(({ row }) => row.id);
  const [stats, guests] = await Promise.all([
    service.from("share_daily_stats")
      .select("share_id, day, views, visitors, guests_active, comments, edits, last_visit_at")
      .in("share_id", ids).gte("day", utcDay(STATS_DAYS - 1)),
    service.from("share_guests").select("share_id, generation")
      .in("share_id", ids).is("revoked_at", null),
  ]);
  if (stats.error || guests.error) throw new Error("Unable to read share statistics");

  const days = new Map<string, ShareDayStats[]>();
  const lastVisit = new Map<string, string>();
  for (const row of stats.data ?? []) {
    const shareId = row.share_id as string;
    const list = days.get(shareId) ?? [];
    list.push({
      day: row.day as string, views: Number(row.views), visitors: Number(row.visitors),
      guests_active: Number(row.guests_active), comments: Number(row.comments),
      edits: Number(row.edits),
    });
    days.set(shareId, list);
    const visit = row.last_visit_at as string | null;
    if (visit && visit > (lastVisit.get(shareId) ?? "")) lastVisit.set(shareId, visit);
  }
  const generations = new Map(listed.map(({ row }) => [row.id, Number(row.generation ?? 1) || 1]));
  const guestCount = new Map<string, number>();
  for (const row of guests.data ?? []) {
    const shareId = row.share_id as string;
    // A guest who joined under earlier settings has no session any more.
    if (Number(row.generation) !== generations.get(shareId)) continue;
    guestCount.set(shareId, (guestCount.get(shareId) ?? 0) + 1);
  }

  const summaries = await Promise.all(listed.map(async ({ row, target }) => ({
    id: row.id,
    ...target,
    level: row.level,
    access: (row.access === "comment" || row.access === "edit" ? row.access : "read") as ShareAccess,
    include_children: row.include_children,
    disabled: !!row.disabled_at,
    on_board: row.on_board === true,
    token: await decodeShareToken(row.id, row.token),
    created_by: row.created_by,
    created_at: row.created_at,
    last_visit_at: lastVisit.get(row.id) ?? null,
    guests_active: row.disabled_at ? 0 : guestCount.get(row.id) ?? 0,
    days: fillDays(days.get(row.id) ?? []),
  })));
  return summaries.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
