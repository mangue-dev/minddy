import "server-only";

import { getServiceClient } from "@/lib/supabase-service";

/**
 * Which share links sit on a project's collaboration board (MIN-1060).
 *
 * The link itself says so (`view_shares.on_board`), and this module is the
 * only writer of that column. A link off the board is reachable by its URL
 * only; a link on it has a tab there, whatever its level: a protected link
 * shows its name and asks for its password when opened.
 *
 * `view_shares` is RLS deny-all, so every caller has already checked that the
 * actor may write in the project.
 */

export type BoardFamily = "view" | "page";

interface BoardShareRow {
  id: string;
  on_board: boolean;
  view_id: string | null;
  page_id: string | null;
  /** The owner of a personal view, null for a team view or a page. */
  owner: string | null;
}

/** Every link of the project, with its target and its place on the board. */
async function projectShareRows(projectId: string): Promise<BoardShareRow[]> {
  const service = getServiceClient();
  const [views, pages] = await Promise.all([
    service.from("view_shares")
      .select("id, on_board, view_id, views!inner (project_id, user_id)")
      .eq("views.project_id", projectId),
    service.from("view_shares")
      .select("id, on_board, page_id, pages!inner (project_id, deleted_at)")
      .eq("pages.project_id", projectId)
      .is("pages.deleted_at", null),
  ]);
  if (views.error || pages.error) throw new Error("Unable to read the project's links");
  return [
    ...(views.data ?? []).map((row) => ({
      id: row.id as string, on_board: row.on_board === true,
      view_id: row.view_id as string, page_id: null,
      owner: ((row.views as unknown as { user_id?: string | null } | null)?.user_id) ?? null,
    })),
    ...(pages.data ?? []).map((row) => ({
      id: row.id as string, on_board: row.on_board === true,
      view_id: null, page_id: row.page_id as string, owner: null,
    })),
  ];
}

async function writeOnBoard(ids: string[], onBoard: boolean): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await getServiceClient().from("view_shares")
    .update({ on_board: onBoard }).in("id", ids);
  if (error) throw new Error("Unable to update the board");
}

/**
 * Put one link on the board, or take it off. False when the project has no
 * such link for this actor: a personal view's link belongs to its owner.
 */
export async function setShareOnBoard(input: {
  projectId: string;
  shareId: string;
  actorId: string;
  onBoard: boolean;
}): Promise<boolean> {
  const row = (await projectShareRows(input.projectId)).find(({ id }) => id === input.shareId);
  if (!row || (row.owner && row.owner !== input.actorId)) return false;
  if (row.on_board !== input.onBoard) await writeOnBoard([row.id], input.onBoard);
  return true;
}

/** The views and pages that have a link on the board. */
export async function boardTargets(
  projectId: string
): Promise<{ viewIds: string[]; pageIds: string[] }> {
  const rows = (await projectShareRows(projectId)).filter((row) => row.on_board);
  return {
    viewIds: rows.flatMap((row) => (row.view_id ? [row.view_id] : [])),
    pageIds: rows.flatMap((row) => (row.page_id ? [row.page_id] : [])),
  };
}

/**
 * Replace one family's place on the board: the links of `targetIds` go on it,
 * the family's other links come off. Ids without a link are ignored, and so
 * are other people's personal views: their links belong to their owners, as
 * in `setShareOnBoard` (MIN-1106).
 */
export async function setBoardFamily(
  projectId: string,
  family: BoardFamily,
  targetIds: string[],
  actorId: string,
): Promise<void> {
  const wanted = new Set(targetIds);
  const rows = (await projectShareRows(projectId)).filter((row) =>
    (family === "view" ? row.view_id !== null : row.page_id !== null) &&
    (!row.owner || row.owner === actorId));
  const target = (row: BoardShareRow) => (family === "view" ? row.view_id : row.page_id) as string;
  await writeOnBoard(
    rows.filter((row) => !row.on_board && wanted.has(target(row))).map((row) => row.id), true);
  await writeOnBoard(
    rows.filter((row) => row.on_board && !wanted.has(target(row))).map((row) => row.id), false);
}
