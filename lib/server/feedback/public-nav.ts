import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import { getPublicBoardForProject } from "@/lib/server/feedback/boards";
import { decodeView } from "@/lib/server/view-content";
import { decodePageProjection } from "@/lib/server/page-content";
import { hasProjectAccess } from "@/lib/server/project-access";
import { decodeShareToken } from "@/lib/server/encryption/share-token-content";
import { FEEDBACK_TAB_KEY, sortByTabOrder } from "@/lib/feedback/board-state";
import type { PublicSiteTab } from "@/lib/feedback/types";
import { shareLinkPath } from "@/lib/share-link-path";

/**
 * The tabs of a project's collaboration board (MIN-37, MIN-1060): "Feedback"
 * when the board carries it, then one tab per share link placed on the
 * board, views first, then pages and databases, unless the owner ordered
 * them (`feedback_boards.tab_order`). Used by /f/[token], /share/[token] and /p/[token], so the
 * three surfaces carry the same navigation.
 *
 * A link is on the board because it says so (`view_shares.on_board`), and for
 * no other reason. A password-protected link on the board shows its name and
 * a lock: placing it there is the owner's choice to announce it, and opening
 * it still asks for the password. A link off the board is tied to nothing:
 * it gets no tab, and its own page shows no navigation. Neither does the
 * link of a personal view whose owner can no longer publish: it is closed.
 */

interface TabParams {
  projectId: string;
  /** Label of the board tab (i18n on the calling side). */
  feedbackLabel: string;
  /** Fallback label for a shared page without a title (i18n too). */
  untitledLabel: string;
  /** Current page: the board, a shared view or a shared page. */
  current:
    | { kind: "feedback" }
    | { kind: "view"; shareToken: string }
    | { kind: "page"; shareToken: string };
}

export async function getPublicSiteTabs(params: TabParams): Promise<PublicSiteTab[]> {
  const tabs = await boardTabs(params);
  // A link off the board shows no navigation, and a board with one tab has
  // none to show.
  if (tabs.length < 2 || !tabs.some((tab) => tab.active)) return [];
  return tabs;
}

/**
 * Where the board's own address leads when it does not carry "Feedback": the
 * first link placed on it. Null when nothing is on the board.
 */
export async function boardLandingPath(projectId: string): Promise<string | null> {
  const tabs = await boardTabs({
    projectId, feedbackLabel: "", untitledLabel: "", current: { kind: "feedback" },
  });
  return tabs[0]?.href ?? null;
}

/** Those of `userIds` who may still publish a personal view in the project. */
async function personalViewPublishers(
  projectId: string,
  userIds: readonly string[],
): Promise<Set<string>> {
  const ids = [...new Set(userIds)];
  const access = await Promise.all(ids.map((id) => hasProjectAccess(id, projectId)));
  return new Set(ids.filter((_, index) => access[index]?.canWrite));
}

/** Every tab of the board, in order, whatever the current page. */
async function boardTabs(params: TabParams): Promise<PublicSiteTab[]> {
  const service = getServiceClient();

  const board = await getPublicBoardForProject(params.projectId);
  if (!board?.enabled) return [];

  // A disabled link is not a destination.
  const [sharesRes, pageSharesRes] = await Promise.all([
    service
      .from("view_shares")
      .select("id, token, level, views!inner (*)")
      .eq("views.project_id", params.projectId)
      .eq("on_board", true)
      .is("disabled_at", null)
      .order("created_at", { ascending: true }),
    service
      .from("view_shares")
      .select("id, token, level, pages!inner (id, title, icon, page_is_database, project_id, encrypted_content, encryption_version)")
      .eq("pages.project_id", params.projectId)
      .is("pages.deleted_at", null)
      .eq("on_board", true)
      .is("disabled_at", null)
      .order("created_at", { ascending: true }),
  ]);

  // Each tab with its key in the board's `tab_order`.
  const tabs: { key: string; tab: PublicSiteTab }[] = board.show_feedback ? [{
    key: FEEDBACK_TAB_KEY,
    tab: {
      kind: "feedback",
      label: params.feedbackLabel,
      href: `/f/${board.token}`,
      active: params.current.kind === "feedback",
    },
  }] : [];
  const viewOwner = (row: { views: unknown }) => {
    const owner = (row.views as { user_id?: unknown } | null)?.user_id;
    return typeof owner === "string" ? owner : null;
  };
  const publishers = await personalViewPublishers(params.projectId,
    (sharesRes.data ?? []).map(viewOwner).filter((id): id is string => id !== null));
  for (const row of sharesRes.data ?? []) {
    const stored = row.views as unknown as Record<string, unknown> | null;
    if (!stored) continue;
    const owner = viewOwner(row);
    if (owner && !publishers.has(owner)) continue;
    const view = await decodeView(stored);
    const shareToken = await decodeShareToken(row.id as string,
      row.token as string);
    tabs.push({ key: row.id as string, tab: {
      kind: "view",
      label: view.name as string,
      href: shareLinkPath("view", shareToken),
      active: params.current.kind === "view" && params.current.shareToken === shareToken,
      protected: row.level === "password",
    } });
  }
  for (const row of pageSharesRes.data ?? []) {
    const storedPage = row.pages as unknown as {
      id: string;
      title: string;
      icon?: string | null;
      page_is_database?: boolean;
      project_id: string;
      encrypted_content?: string | null;
      encryption_version?: number;
    } | null;
    if (!storedPage) continue;
    const page = await decodePageProjection(storedPage);
    const pageToken = await decodeShareToken(row.id as string,
      row.token as string);
    tabs.push({ key: row.id as string, tab: {
      kind: page.page_is_database ? "database" : "page",
      icon: page.icon ?? null,
      label: page.title || params.untitledLabel,
      href: shareLinkPath("page", pageToken),
      active:
        params.current.kind === "page" &&
        params.current.shareToken === pageToken,
      protected: row.level === "password",
    } });
  }

  return sortByTabOrder(tabs, (entry) => entry.key, board.tab_order).map((entry) => entry.tab);
}
