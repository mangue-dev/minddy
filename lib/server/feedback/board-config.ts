import "server-only";

import { SITE_URL } from "@/lib/site";
import { feedbackBoardUrl } from "@/lib/feedback/board-url";
import {
  boardReachability,
  type IntegrationReachabilityDoc,
} from "@/lib/feedback/integration-contract";
import { publicReachability } from "@/lib/server/capabilities";
import { boardServesFeedback } from "@/lib/feedback/board-state";
import {
  enableBoardForProject,
  getBoardForProject,
  getOrCreateSsoSecret,
  setBoardAllowComments,
  setBoardShowCategories,
  setBoardShowFeedback,
} from "@/lib/server/feedback/boards";
import { boardTargets, setBoardFamily } from "@/lib/server/share-board";

/**
 * The feedback board as an AGENT sees it (MIN-106).
 *
 * Numo (in chat) and the user's MCP agent (in their IDE) have the same
 * need: the public URL, activation state, SSO availability and display options.
 *
 * What never leaves here: the SSO secret. `sso_configured` says if it exists,
 * and only `configureFeedbackBoard` returns it — at the precise moment when someone asked it to write it to a `.env`.
 */

export interface FeedbackBoardConfig {
  /** false = no boards have ever been created for this project. */
  exists: boolean;
  /** false = the public page responds 404 (API collection continues). */
  enabled: boolean;
  token: string | null;
  /** The URL to give to the user / to hardcode into their app. */
  public_url: string | null;
  sso_configured: boolean;
  show_categories: boolean;
  /** True when a shared view has a tab on the board. */
  show_views: boolean;
  /** Public Comments on Returns (MIN-196). False = read only. */
  allow_comments: boolean;
  /** The views whose link has a tab on the board. */
  visible_view_ids: string[];
  /** True when a shared page or database has a tab on the board. */
  show_pages: boolean;
  /** The pages and databases whose link has a tab on the board. */
  visible_page_ids: string[];
  /**
   * Present only when the instance is not public (MIN-867): how far
   * public_url opens, for the agent to tell the user.
   */
  reachability?: IntegrationReachabilityDoc;
}

const NO_BOARD: FeedbackBoardConfig = {
  exists: false,
  enabled: false,
  token: null,
  public_url: null,
  sso_configured: false,
  show_categories: false,
  show_views: false,
  allow_comments: false,
  visible_view_ids: [],
  show_pages: false,
  visible_page_ids: [],
};

export async function getFeedbackBoardConfig(
  projectId: string,
  origin: string = SITE_URL
): Promise<FeedbackBoardConfig> {
  const board = await getBoardForProject(projectId);
  if (!board) return NO_BOARD;
  // The tabs are a property of the links (MIN-1060): the board holds no list.
  const { viewIds, pageIds } = await boardTargets(projectId);

  return {
    exists: true,
    enabled: boardServesFeedback(board),
    token: board.token,
    public_url: feedbackBoardUrl({ token: board.token, origin }),
    sso_configured: board.sso_secret !== null,
    show_categories: board.show_categories,
    show_views: viewIds.length > 0,
    allow_comments: board.allow_comments,
    visible_view_ids: viewIds,
    show_pages: pageIds.length > 0,
    visible_page_ids: pageIds,
    ...reachabilityField(),
  };
}

function reachabilityField(): { reachability?: IntegrationReachabilityDoc } {
  const reachability = boardReachability(publicReachability());
  return reachability ? { reachability } : {};
}

export type ConfigureBoardResult =
  | { ok: true; config: FeedbackBoardConfig; sso_secret: string | null }
  | { ok: false; errorKey: "databaseError" | "noFieldsToUpdate" | "boardNotFound" };

/**
 * Publication of the board and SSO secret, for a caller who has ALREADY verified that
 * the actor is the owner of the project (like the routes of `app/api/projects/[id]/feedback`).
 *
 * `generateSso` never burps a secret already in place: an integration SSO
 * live at the client would silently break, and an agent relaunching its
 * configuration twice in a row should not be a way to break the
 * production. It returns the existing one, or creates one if there is none. The
 * rotation remains an explicit gesture, in the settings.
 */
export async function configureFeedbackBoard(input: {
  projectId: string;
  /** Who configures: a personal view's link moves only for its owner. */
  actorId: string;
  enabled?: boolean;
  generateSso?: boolean;
  /** Public page display options — same toggles as the PATCH of
 * settings, so Numo can SET what get_feedback_board READS to it. */
  showCategories?: boolean;
  showViews?: boolean;
  allowComments?: boolean;
  visibleViewIds?: string[];
  showPages?: boolean;
  visiblePageIds?: string[];
  origin?: string;
}): Promise<ConfigureBoardResult> {
  const {
    projectId,
    enabled,
    generateSso,
    showCategories,
    showViews,
    allowComments,
    visibleViewIds,
    showPages,
    visiblePageIds,
  } = input;
  const touchesDisplay =
    showCategories !== undefined ||
    showViews !== undefined ||
    allowComments !== undefined ||
    visibleViewIds !== undefined ||
    showPages !== undefined ||
    visiblePageIds !== undefined;
  if (enabled === undefined && !generateSso && !touchesDisplay) {
    return { ok: false, errorKey: "noFieldsToUpdate" };
  }

  // For an agent the board is the feedback board: turning it on puts the
  // "Feedback" tab on the project's public address, turning it off takes the
  // tab away. The address and the share links placed on it stay as they are.
  if (enabled === true) {
    const board = await enableBoardForProject(projectId, true);
    if (!board) return { ok: false, errorKey: "databaseError" };
  } else if (enabled === false) {
    const done = await setBoardShowFeedback(projectId, false);
    if (!done) return { ok: false, errorKey: "databaseError" };
  }

  // The display options are written on an EXISTING board: without a board, it
  // there is no public page to adjust.
  if (touchesDisplay) {
    if (!(await getBoardForProject(projectId))) {
      return { ok: false, errorKey: "boardNotFound" };
    }
    if (showCategories !== undefined && !(await setBoardShowCategories(projectId, showCategories))) {
      return { ok: false, errorKey: "databaseError" };
    }
    if (
      allowComments !== undefined &&
      !(await setBoardAllowComments(projectId, allowComments))
    ) {
      return { ok: false, errorKey: "databaseError" };
    }
    // A family's tabs are its links' `on_board` flag. The list replaces the
    // family's selection; turning a family off takes all its links off the
    // board, and turning it on alone changes nothing: there is no family
    // switch any more, only links that are on the board or not.
    try {
      if (visibleViewIds !== undefined || showViews === false) {
        await setBoardFamily(projectId, "view",
          showViews === false ? [] : visibleViewIds ?? [], input.actorId);
      }
      if (visiblePageIds !== undefined || showPages === false) {
        await setBoardFamily(projectId, "page",
          showPages === false ? [] : visiblePageIds ?? [], input.actorId);
      }
    } catch {
      return { ok: false, errorKey: "databaseError" };
    }
  }

  let ssoSecret: string | null = null;
  if (generateSso) {
    // SSO only makes sense on an existing board. Without board AND without
    // `enabled: true` in the same call, we refuse rather than creating one
    // by the way: publishing the board of a project is a decision, not an effect
    // edge of a secrecy request.
    const board = await getBoardForProject(projectId);
    if (!board) return { ok: false, errorKey: "boardNotFound" };
    // The database row lock makes simultaneous setup calls converge on the
    // same stored secret instead of returning a value another call overwrote.
    ssoSecret = await getOrCreateSsoSecret(projectId);
    if (!ssoSecret) return { ok: false, errorKey: "databaseError" };
  }

  return {
    ok: true,
    config: await getFeedbackBoardConfig(projectId, input.origin),
    sso_secret: ssoSecret,
  };
}
