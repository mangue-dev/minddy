// Account preferences for notifications (MIN-82): which triggers actually
// produce one, in the Inbox and on the account's devices. Stored in the
// account's Supabase auth `user_metadata`, same mechanism as cycle-prefs: one
// key per knob, resolved with a default so an untouched account gets everything
// on. Server-safe: no React import — the insert-time filter in
// lib/server/notifications.ts uses the same resolver as the settings UI.

import type { NotificationType } from "./types";

export const NOTIF_ASSIGNED_META_KEY = "notif_assigned";
export const NOTIF_MENTION_META_KEY = "notif_mention";
export const NOTIF_COMMENT_META_KEY = "notif_comment";
export const NOTIF_AGENT_META_KEY = "notif_agent";
export const NOTIF_ROUTINE_META_KEY = "notif_routine";
/** The single pull request switch of before MIN-1341. Nothing writes it any
 * more; it still decides for each pull request switch never touched since. */
export const FORMER_PULL_REQUEST_SWITCH = "notif_pull_request";
export const NOTIF_PR_OPENED_META_KEY = "notif_pr_opened";
export const NOTIF_PR_REVIEW_REQUESTED_META_KEY = "notif_pr_review_requested";
export const NOTIF_PR_APPROVED_META_KEY = "notif_pr_approved";
export const NOTIF_PR_CHANGES_REQUESTED_META_KEY = "notif_pr_changes_requested";
export const NOTIF_PR_MERGED_META_KEY = "notif_pr_merged";
export const NOTIF_PR_CHECKS_FAILED_META_KEY = "notif_pr_checks_failed";
export const NOTIF_FEEDBACK_META_KEY = "notif_feedback";
export const NOTIF_PAGE_META_KEY = "notif_page";
export const NOTIF_NUMO_META_KEY = "notif_numo";
export const NOTIF_CODE_AGENT_META_KEY = "notif_code_agent";

/**
 * The switches, under the group the settings show them in (MIN-1341): what
 * people do in the projects, what happens to pull requests, what agents have
 * to say. One per trigger family, except pull requests: each event has its
 * own, since who wants red CI does not always want every opening.
 *
 * `codeAgent` is the one family without Inbox lines: a coding agent that hands
 * its conversation back shows a banner or a push only, because the
 * conversation carries its own unread mark. `agent` is Numo's questions; the
 * name of its key predates the coding agents.
 */
export const NOTIFICATION_GROUPS = [
  { id: "projects", categories: ["assigned", "mention", "comment", "page", "feedback"] },
  {
    id: "pullRequests",
    categories: ["prOpened", "prReviewRequested", "prApproved",
      "prChangesRequested", "prMerged", "prChecksFailed"],
  },
  { id: "agents", categories: ["codeAgent", "agent", "numo", "routine"] },
] as const;

export type NotificationGroupId = (typeof NOTIFICATION_GROUPS)[number]["id"];
export type NotificationCategory = (typeof NOTIFICATION_GROUPS)[number]["categories"][number];

export const NOTIFICATION_CATEGORIES: readonly NotificationCategory[] =
  NOTIFICATION_GROUPS.flatMap((group): readonly NotificationCategory[] => group.categories);

export type NotificationPrefs = Record<NotificationCategory, boolean>;

export const NOTIFICATION_CATEGORY_META_KEYS: Record<NotificationCategory, string> = {
  assigned: NOTIF_ASSIGNED_META_KEY,
  mention: NOTIF_MENTION_META_KEY,
  comment: NOTIF_COMMENT_META_KEY,
  agent: NOTIF_AGENT_META_KEY,
  routine: NOTIF_ROUTINE_META_KEY,
  prOpened: NOTIF_PR_OPENED_META_KEY,
  prReviewRequested: NOTIF_PR_REVIEW_REQUESTED_META_KEY,
  prApproved: NOTIF_PR_APPROVED_META_KEY,
  prChangesRequested: NOTIF_PR_CHANGES_REQUESTED_META_KEY,
  prMerged: NOTIF_PR_MERGED_META_KEY,
  prChecksFailed: NOTIF_PR_CHECKS_FAILED_META_KEY,
  feedback: NOTIF_FEEDBACK_META_KEY,
  page: NOTIF_PAGE_META_KEY,
  numo: NOTIF_NUMO_META_KEY,
  codeAgent: NOTIF_CODE_AGENT_META_KEY,
};

const PULL_REQUEST_CATEGORIES: readonly NotificationCategory[] =
  NOTIFICATION_GROUPS.find((group) => group.id === "pullRequests")!.categories;

/** Read the notification preferences from a user's auth user_metadata; only an
 *  explicit `false` disables a category. */
export function resolveNotificationPrefs(
  meta: Record<string, unknown> | null | undefined
): NotificationPrefs {
  const on = (category: NotificationCategory): boolean => {
    const own = meta?.[NOTIFICATION_CATEGORY_META_KEYS[category]];
    if (own == null && PULL_REQUEST_CATEGORIES.includes(category)) {
      return meta?.[FORMER_PULL_REQUEST_SWITCH] !== false;
    }
    return own !== false;
  };
  return Object.fromEntries(
    NOTIFICATION_CATEGORIES.map((category) => [category, on(category)]),
  ) as NotificationPrefs;
}

/** The pref toggle governing a stored notification type. */
export function categoryOfNotificationType(
  type: NotificationType
): NotificationCategory | null {
  switch (type) {
    case "assigned":
    // Several assignments told in one line (MIN-903) are still assignments.
    case "smart_assign_batch":
      return "assigned";
    case "mention":
      return "mention";
    case "comment":
      return "comment";
    case "agent_question":
    case "agent_failed":
      return "agent";
    case "pr_opened":
      return "prOpened";
    case "pr_review_requested":
      return "prReviewRequested";
    case "pr_approved":
      return "prApproved";
    case "pr_changes_requested":
      return "prChangesRequested";
    case "pr_merged":
      return "prMerged";
    case "pr_checks_failed":
      return "prChecksFailed";
    case "feedback_new":
      return "feedback";
    // The wiki signals share one switch (MIN-278, MIN-282): a mention in a
    // page and a page thread are both “what moves in the pages”, which the
    // ticket switches (Mentions, Comments) do not decide.
    case "page_mention":
    case "page_comment":
      return "page";
    // A change of the instance configuration (MIN-847) is a security notice:
    // no switch can mute it.
    case "instance_config_changed":
      return null;
    // The server's health (MIN-1294) has one switch for every administrator,
    // in Administration → Instance.
    case "instance_alert":
    case "instance_alert_resolved":
      return null;
    // The answer to an invitation the user sent (MIN-1105): rare, and the
    // reply to their own gesture, so no switch hides it.
    case "invitation_accepted":
    case "invitation_declined":
      return null;
    // A note Numo chose to write (MIN-914) is not a run report: it has its
    // own switch, whatever it links to.
    case "numo_message":
      return "numo";
  }
}

/**
 * The toggle that governs a notification — type IS NOT ENOUGH.
 *
 * A routine reports a failed or waiting run with the agent's types
 * (`agent_failed`, `agent_question`): only `routine_id` tells its run from
 * one launched by hand, so cutting “Routines” also cuts those.
 */
export function categoryOfNotification(n: {
  type: NotificationType;
  routine_id?: string | null;
}): NotificationCategory | null {
  // A Numo note may link to a routine without being that routine's run report.
  if (n.type === "numo_message") return "numo";
  if (n.routine_id) return "routine";
  return categoryOfNotificationType(n.type);
}
