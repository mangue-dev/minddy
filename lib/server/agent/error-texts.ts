import "server-only";

import type { DeleteCommentResult } from "@/lib/server/delete-comment";
import type { RoutineErrorKey } from "@/lib/server/routines";
import type { TrashResult } from "@/lib/server/trash";
import type { PrLinkRefusal, PrResolveFailure } from "@/lib/server/agent/pr-link";

/**
 * The sentence an agent reads for each error key of a shared core, one per
 * key for every surface (MIN-1114). Numo and the MCP add their own error
 * envelope (a bare `error` string, a stable code); the text never differs and
 * never names a tool of one surface. Numo stores these sentences in its
 * conversations, so a reworded key changes what a new tool result says.
 */

/** What a Reader is told when a write is refused (MIN-693). */
export const READ_ONLY_PROJECT_MESSAGE =
  "The user is a Reader in this project: it is read-only for them, so this " +
  "action is not available. Tell the user plainly; do not retry and do not " +
  "look for a workaround. The project owner can change their role.";

export const COMMENT_NOT_ALLOWED_MESSAGE =
  "The user is a Reader in this project and is not allowed to comment. Tell " +
  "the user plainly; do not retry. The project owner can allow comments.";

/** Role refusals of the shared cores, which both surfaces relay. */
export const ROLE_ERROR_TEXTS: Record<"readOnlyProject" | "commentNotAllowed", string> = {
  readOnlyProject: READ_ONLY_PROJECT_MESSAGE,
  commentNotAllowed: COMMENT_NOT_ALLOWED_MESSAGE,
};

export const ROUTINE_ERROR_TEXTS: Record<RoutineErrorKey, string> = {
  ownerOnly:
    "Only the project's OWNER can create or change a routine — it is their usage budget that runs every time. Tell the user plainly; there is no way around it, do not retry and do not offer one.",
  projectNotFound: "Project not found or not accessible.",
  routineNotFound: "No routine with that id in this project. List the routines to find the right id.",
  promptRequired:
    "prompt is required: it IS the instruction the agent gets at every run.",
  unknownTimezone:
    "That timezone is not a valid IANA name. Pass the user's timezone exactly as it appears in your context (e.g. 'Europe/Paris'), never a guess and never an abbreviation.",
  invalidSchedule:
    "The cadence does not hold together: 'weekly' needs at least one weekday in `weekdays` (0=Sunday…6=Saturday) and no days_of_month; 'monthly' needs at least one day in `days_of_month` (1–31) and no weekdays; hour is 0–23 and minute 0–59.",
  noFieldsToUpdate: "Nothing to change — pass at least one field.",
  invalidTrigger:
    "The trigger is not valid: check its type, its event or database, its conditions and its delay. Retrying the same call will fail.",
  invalidCode: "The settings of the code agent are not valid. They are set in minddy's Routines page only.",
  codeScheduleOnly:
    "This routine runs a code agent on its owner's computer, which starts on a schedule only: it takes no event or database trigger.",
  invalidWorkflow: "The workflow is not one of minddy's nor of this project, or only a code routine follows one.",
  codeInstructionLocked:
    "This routine runs a code agent with full access to its owner's computer: only the owner changes its instruction or its trigger, in minddy's Routines page. Give them the text to paste there. You can still pause it, resume it, move its cadence or delete it.",
  schedulerUnavailable:
    "capability_unavailable: this instance has no scheduler, so routines cannot run here. Tell the user the instance administrator has to set one up; do not retry.",
  databaseError: "Could not save the routine.",
};

export const DELETE_COMMENT_ERROR_TEXTS: Record<
  Extract<DeleteCommentResult, { ok: false }>["error"],
  string
> = {
  notFound: "No comment with this id on this issue: it may already be deleted.",
  notIssueComment: "This comment is not on an issue; only issue comments can be deleted here.",
  notAuthor: "Only the comment's author can delete it, and this one was written by someone else.",
  notAllowed: COMMENT_NOT_ALLOWED_MESSAGE,
  databaseError: "The comment could not be deleted. Try again.",
};

export const PR_LINK_REFUSAL_TEXTS: Record<PrLinkRefusal, string> = {
  pr_already_linked: "The pull request could not be linked. Refresh it and try again.",
  issue_outside_repo:
    "This issue belongs to a project that does not link the repository of that pull request.",
};

/** Why a number or a URL names no pull request of the project (MIN-1337). */
export const PR_RESOLVE_FAILURE_TEXTS: Record<PrResolveFailure, string> = {
  invalid_ref: "pull_request must be a pull request number (42, '#42', '!42') or its URL on the forge.",
  no_repository: "This project has no linked repository.",
  not_found: "No pull request with that number in the repositories linked to this project.",
  ambiguous:
    "Several repositories linked to this project have a pull request with that number: pass its URL.",
  outside_repo: "This pull request belongs to a repository this project does not link.",
};

export const TRASH_ERROR_TEXTS: Record<Extract<TrashResult, { ok: false }>["errorKey"], string> = {
  issueNotFound: "Issue not found, or not in a project you can access.",
  objectiveNotFound: "Objective not found, or not in a project you can access.",
  feedbackNotFound: "Feedback post not found, or not in a project you can access.",
  routineNotFound: "Routine not found, or not in a project you can access.",
  workflowNotFound: "Workflow not found, or not in a project you can access.",
  projectNotFound: "Project not found, or not accessible.",
  ownerOnly: "Only the project's owner can trash or restore a project or a routine.",
  readOnlyProject: READ_ONLY_PROJECT_MESSAGE,
  projectKeyAlreadyUsed:
    "Its key is now used by another project — restoring it would collide. Rename that other project's key first.",
  projectLimitReached:
    "Restoring it would exceed the projects the user's plan allows. Tell the user; they can upgrade or trash another project.",
  issueLimitReached:
    "Restoring it would exceed the issues this project's plan allows. Tell the user; the owner can upgrade.",
  pageNotFound: "Page not found, or not in a project you can access.",
  pageDatabaseRestoreParent: "Restore the parent database before restoring this entry.",
  pageStale: "The page changed since you read it. Read it again, then retry.",
  databaseError: "A database error occurred.",
};

/** An issue that cannot leave a cycle because it is not in the user's current one. */
export const NOT_IN_CURRENT_CYCLE_TEXT = "Not in the user's current cycle.";
