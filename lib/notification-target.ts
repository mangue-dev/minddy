// Where a notification leads (MIN-183). A notification is also read outside
// the app: the service worker opens this URL on click, so the inbox and the
// push payload share one rule instead of two that could diverge. What the
// notification says lives in lib/notification-line.ts.
//
// PURE module (no `server-only`, no React): the inbox and the push builder
// both read it.

import { feedbackPostHref, issueHref, objectiveHref, pagePath, projectPath, pullRequestHref, routineHref } from "./app-urls";
import type { NotificationType } from "./types";

/**
 * The notifications about a project as a whole: a backfill's assignments
 * (MIN-903) and the answer to an invitation (MIN-1105). Their pill is the
 * project, and they open it.
 */
export function isProjectWideNotification(type: NotificationType | undefined): boolean {
  return type === "smart_assign_batch" ||
    type === "invitation_accepted" ||
    type === "invitation_declined";
}

/** A notification about the instance's own server (MIN-1294). */
export function isInstanceAlertNotification(type: NotificationType | undefined): boolean {
  return type === "instance_alert" || type === "instance_alert_resolved";
}

/** The target of a notification, reduced to what decides its destination. */
export interface NotificationTarget {
  /** The instance-wide notification (MIN-847) and the ones that open the
      project as a whole are routed by their type. */
  type?: NotificationType;
  project_id: string | null;
  issue_id: string | null;
  objective_id?: string | null;
  feedback_post_id?: string | null;
  /** A ROUTINE (MIN-185): its executions are read in the routine, and
 nowhere else — hence its own destination. */
  routine_id?: string | null;
  /** A PULL REQUEST: its page is global, and it does not necessarily have a
 ticket. Inside the app it opens in the side panel. */
  pull_request_id?: string | null;
  /** A PAGE from the wiki (MIN-278). */
  page_id?: string | null;
  /** The BLOCK referred to in this page, when we know it: the mention
 has been placed there. This is the anchor of `blockLink` (components/pages/block-actions.ts),
 that the page follows when opened (page-view.tsx). */
  block_id?: string | null;
}

/**
 * The path opened by a notification, or `null` when it leads nowhere
 * (no project: a line whose project has been deleted).
 *
 * THE ORDER counts and is not arbitrary: a line only carries one target, but
 * nothing in the schema requires it, and the goal comes before the ticket because
 * a goal notification can carry a context `issue_id`.
 */
export function notificationTargetPath(n: NotificationTarget): string | null {
  // An instance variable changed: its history is in the admin dashboard's
  // Variables tab (MIN-1185).
  if (n.type === "instance_config_changed") return "/admin?tab=variables";
  if (isInstanceAlertNotification(n.type)) return "/admin?tab=instance";
  // The routine passes BEFORE the project test: without a project the link
  // goes through `/routines`, which finds the routine's project itself.
  if (n.routine_id) return routineHref(n.routine_id, n.project_id);
  // The pull request too: its page is global, and a PR without a ticket has nothing
  // else to open — this is even the normal case of a human RA.
  if (n.pull_request_id) return pullRequestHref(n.pull_request_id);
  if (!n.project_id) return null;
  if (n.objective_id) {
    return objectiveHref(n.project_id, n.objective_id);
  }
  if (n.feedback_post_id) {
    return feedbackPostHref(n.project_id, n.feedback_post_id);
  }
  // A PAGE (MIN-278): it has its own route, not a parameter on the board.
  // The block is added as a FRAGMENT — it does not go to the server, does not break anything
  // route, and this is already the form of block links (`blockLink`).
  if (n.page_id) {
    const path = pagePath(n.project_id, n.page_id);
    return n.block_id ? `${path}#${n.block_id}` : path;
  }
  if (n.issue_id) return issueHref(n.project_id, { id: n.issue_id });
  // A Numo note about the project as a whole (MIN-914) opens the project.
  if (n.type === "numo_message") return projectPath(n.project_id);
  // A backfill assigned several issues (MIN-903), an invitation was answered
  // (MIN-1105): the project holds them.
  if (isProjectWideNotification(n.type)) return projectPath(n.project_id);
  return null;
}

/**
 * The pull request a notification opens, or `null` when it opens something
 * else: inside the app it is read in the side panel (MIN-1358). Same order as
 * the path above, where the instance and the routine come first.
 */
export function notificationPullRequestId(n: NotificationTarget): string | null {
  if (n.type === "instance_config_changed" || n.routine_id) return null;
  return n.pull_request_id ?? null;
}

/**
 * Query parameters that IDENTIFY the target in the paths above,
 * as opposed to those that just decorate the screen.
 *
 * These are used to respond to "Is the page shown for this
 * notification?" », to close the pushed banner when we get there
 * (lib/push/dismiss.ts). The path alone is not enough: two routines live
 * on the same project's routines screen, two tickets on the same board.
 *
 * **One more target in `notificationTargetPath` = its parameter here**, otherwise
 * arriving at one would close the notifications of all the others. The test
 * from lib/push/dismiss.test.ts checks it target by target.
 *
 * A PAGE (MIN-278) does not need it, and it is the only one in this case: its id
 * is a path SEGMENT, not a parameter — no two pages share never
 * a URL. The block fragment is not included in the comparison: arriving
 * on the page closes the notification, whether we jumped to the correct block or not.
 */
export const NOTIFICATION_TARGET_PARAMS = [
  "open",
  "post",
  "issue",
  "routine",
  "pr",
  "session",
] as const;
