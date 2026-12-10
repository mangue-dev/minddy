import { getToolResultCharLimit } from "./tool-result-serialization";
import { readProjectStats } from "@/lib/server/project-stats";
import { updateFeedbackPostFields } from "@/lib/server/feedback/posts";
import { materializePendingDescription } from "@/lib/server/description-collaboration";
import { listFeedbackForObjective } from "@/lib/server/feedback/team-queries";
import { getObjectiveForecast } from "@/lib/server/objective-forecast";
import { DOCUMENTATION_HELP_ORIGIN } from "@/lib/documentation-help-links";
import { issueStore } from "@/lib/server/issue-store";
import { abortableReadClient } from "./abortable-read-client";
import { categoryStore } from "@/lib/server/category-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { readObjective } from "@/lib/server/objective-read";
import { commentStore } from "@/lib/server/comment-store";
import "server-only";

import { randomUUID } from "node:crypto";
import {
  ADMIN_TOOL_NAMES,
  executeAdminTool,
  type AdminGrant,
} from "./admin-tools";
import { decodeView } from "@/lib/server/view-content";
import { decodePageProjection } from "@/lib/server/page-content";
import { decodeProjectName } from "@/lib/server/project-content";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";


import { executeMcpTool, mcpToolIsReadOnly } from "@/lib/server/mcp-client";
import { executeMcpSetupTool } from "@/lib/server/mcp-setup";

import { resolveApplicationLocale } from "@/lib/locale-language";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  accessAllows,
  getProjectAccess,
  writableProjectIds,
  type ProjectAccess,
} from "@/lib/server/project-access";
import { resolveProjectRole } from "@/lib/project-roles";
import { guardProactiveTool } from "./proactive-guard";
import { COMMENT_NOT_ALLOWED_MESSAGE, READ_ONLY_PROJECT_MESSAGE } from "./tool-capabilities";
import {
  REMINDER_TOOLS,
  REMINDER_WRITE_TOOLS,
  ROUTINE_EXCLUDED_TOOLS,
  WAITS_FOR_USER_TOOLS,
  numoToolCapability,
  numoToolPolicy,
  type ProjectScopedToolName,
  type SensitiveCategory,
  type UserScopedToolName,
} from "./tool-policy";
import { createIssueForProject } from "@/lib/server/create-issue";
import {
  MAX_DESCRIPTION_LENGTH,
  updateIssueFields,
} from "@/lib/server/update-issue";
import {
  editIssueText,
  type IssueTextTools,
  type TextPassageEdit,
} from "@/lib/server/text-edit";
import {
  appendToPageForAgent,
  createPageForAgent,
  editPageTextForAgent,
  listPagesForAgent,
  addPageCommentForAgent,
  resolvePageThreadForAgent,
  readPageForAgent,
  searchPagesForAgent,
  updatePageForAgent,
  updateDatabaseForAgent,
  type PageToolResult,
} from "@/lib/server/page-tools";
import { createPageDatabase } from "./create-page-database";
import {
  listDatabaseViewsForAgent,
  updateDatabaseViewsForAgent,
} from "@/lib/server/database-view-tools";

/** Numo's own tool names, so that a refused edit points to tools that exist in the chat (see IssueTextTools). */
const NUMO_TEXT_TOOLS: IssueTextTools = {
  read: "get_issue",
  appendToPlan: "append_to_plan",
  replaceWhole: {
    plan: "update_issues { fields: { plan } }",
    description: "update_issues { fields: { description } }",
  },
};
import {
  addCommentToFeedbackPost,
  addCommentToIssue,
  addCommentToObjective,
} from "@/lib/server/add-comment";
import { deleteIssueComment, type DeleteCommentResult } from "@/lib/server/delete-comment";
import { setIssueCategories } from "@/lib/server/set-issue-categories";
import { getServiceClient } from "@/lib/supabase-service";
import { attachmentOffset, attachmentReadLimit, listConversationAttachments, readConversationAttachment,
  copyConversationAttachment, createGeneratedFile, embedConversationImage,
  viewDocumentImage } from "./conversation-attachments";
import { inlineImageFromResource } from "@/lib/server/inline-images";
import { GeneratedFileError } from "./generated-files";
import { insertAttachments } from "@/lib/server/attachments";
import { imagesIn } from "@/lib/server/document-images";
import { readResultForReader } from "@/lib/server/mention-access";
import { withoutMentionLabels } from "@/lib/mention-link";
import {
  BULK_WRITE_CONCURRENCY,
  mapWithConcurrency,
} from "@/lib/map-with-concurrency";
import { FaviconError } from "@/lib/server/favicon";
import { resolveLinkResource } from "@/lib/server/link-resource";
import {
  addIssueRelation,
  findIssueRelation,
  removeIssueRelation,
} from "@/lib/server/issue-relations";
import {
  RELATION_TYPE_VALUES,
  isRelationType,
} from "@/lib/relation-validation";
import { createView, updateView } from "@/lib/server/views";
import {
  createObjective,
  patchObjectiveDescription,
  updateObjective,
} from "@/lib/server/objectives";
import { createCategory, reorderCategories, updateCategory } from "@/lib/server/categories";
import { updateProjectSettings } from "@/lib/server/update-project";
import {
  createRoutine,
  getRoutineForUser,
  listRoutinesForUser,
  updateRoutine,
  type RoutineErrorKey,
} from "@/lib/server/routines";
import {
  routineOccurrenceDetail,
  routineRunSummaries,
} from "@/lib/server/routine-runs";
import type { NumoRoutineOccurrence } from "@/lib/server/routine-occurrences";
import {
  routineForAssistantTool,
  routinesForAssistantTool,
} from "@/lib/server/assistant/routine-tool-result";
import {
  cancelInvitation,
  inviteMember,
  listPendingInvitations,
  removeMember,
  updateInvitationRole,
  updateMemberRole,
} from "@/lib/server/members";
import {
  createIntegration,
  revokeIntegration,
  updateIntegrationWebhook,
  updateIntegrationObjective,
} from "@/lib/server/integrations";
import { decodeIntegrationField } from "@/lib/server/integration-content";
import { normalizeWebhookStatus } from "@/lib/server/webhooks";
import {
  integrationUsage,
  integrationWebhookDoc,
  isIntegrationKind,
} from "@/lib/feedback/integration-contract";
import { SITE_URL } from "@/lib/site";
import {
  configureFeedbackBoard,
  getFeedbackBoardConfig,
} from "@/lib/server/feedback/board-config";
import {
  getAccountSettings,
  updateAccountSettings,
} from "@/lib/server/account-settings";
import {
  ensureCycles,
  fillCycleForUser,
  getCycleOverview,
  getCyclePrefsForUser,
  todayInTz,
  toCycleInfo,
} from "@/lib/server/cycles";
import { moveIssuesBetweenCycles } from "@/lib/server/cycle-issues";
import type { FillWeights } from "@/lib/cycle";
import {
  getScratchpad,
  editScratchpadText,
  mutateScratchpad,
  setScratchpad,
} from "@/lib/server/scratchpad";
import {
  appendScratchpadTasks,
  splitScratchpadSections,
  MAX_SCRATCHPAD_LENGTH,
  type NewTask,
} from "@/lib/scratchpad";
import {
  appendToPlan,
  isPlanTaskState,
  parsePlan,
  setTaskState,
  MAX_PLAN_LENGTH,
  type ParsedPlan,
  type PlanTaskState,
} from "@/lib/plan";
import {
  assertIssueInProject,
  assertObjectiveInProject,
  getIssue,
  listIssues,
  listMembers,
  resolveIssueRef,
  resolveObjectiveRef,
  searchIssues,
  type ReadContext,
} from "@/lib/server/issue-reads";
import { resourceSummary } from "@/lib/server/resource-select";
import {
  TRASH_RETENTION_DAYS,
  TRASH_TYPES,
  isTrashType,
  listTrashForUser,
  restoreItem,
  softDeleteItem,
} from "@/lib/server/trash";
import { getProjectFeedbackPost } from "@/lib/server/feedback/team-guard";
import {
  listTeamFeedback,
  getTeamFeedbackDetail,
} from "@/lib/server/feedback/team-queries";
import { isFeedbackPostStatus } from "@/lib/feedback/types";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { displayName } from "@/lib/display-name";
import {
  linkFeedbackIssue,
  promoteFeedbackPost,
  unlinkFeedbackIssue,
} from "@/lib/server/feedback/promote";
import { issueIdentifier } from "@/lib/issue-constants";
import { isStatus, type IssueStatusValue } from "@/lib/issue-validation";
import type { RelationEndpointType } from "@/lib/types";
import {
  linkPullRequestToIssue,
  resolveProjectPullRequest,
  type PrLinkRefusal,
} from "@/lib/server/agent/pr-link";
import { linkCommitToIssue, unlinkCommitFromIssue } from "@/lib/server/git/commit-link";
import { COMMIT_REFUSAL_MESSAGES } from "@/lib/server/git/commit-link-copy";
import {
  executePullRequestWriteTool,
  resolvePullRequest,
  type PullRequestWriteToolName,
} from "@/lib/server/assistant/pull-request-writes";
import { listProjectPullRequests } from "@/lib/server/assistant/pull-request-list";
import {
  pullRequestFileView,
  pullRequestState,
  readPullRequestFromForge,
  reviewThreadView,
} from "@/lib/server/agent/pull-request-read";
import {
  runWebSearchTool,
  MAX_WEB_SEARCHES_PER_TURN,
  WEB_SEARCH_SEQ_BASE,
} from "@/lib/server/web-search";
import { proposeBacklogFromBrief } from "@/lib/server/brief-to-issues";
import { MIN_BRIEF_CHARS } from "@/lib/seed/types";
import { getKnowledgeArticle, getKnowledgeTopicList } from "./knowledge";
import { readInboxNotifications } from "@/lib/server/inbox";
import { hiddenProjectIdSet } from "@/lib/server/hidden-projects";
import { parseNumoNoteLink, sendNumoNote } from "@/lib/server/numo-notes";
import {
  NumoMemoryError,
  createNumoMemory,
  deleteNumoMemory,
  updateNumoMemory,
} from "@/lib/server/numo/memory-content";
import { NUMO_MEMORY_LIMIT } from "@/lib/numo-memory";
import {
  ConversationSearchError,
  readNumoConversation,
  searchNumoConversations,
} from "@/lib/server/numo/conversation-search";
import {
  NUMO_JOURNAL_OPEN_LIMIT,
  NumoJournalError,
  closeJournalEntry,
  writeJournalEntry,
  type JournalScope,
  type NumoJournalSource,
} from "@/lib/server/numo/journal-content";
import {
  NumoWatchError,
  cancelNumoWatch,
  createNumoWatch,
  listOpenNumoWatches,
  pauseNumoWatch,
  restoreNumoWatch,
  resumeNumoWatch,
  updateNumoWatch,
  validateNumoWatchInput,
} from "@/lib/server/numo/watches";
import {
  NUMO_RECURRING_WATCH_LIMIT,
  NUMO_WATCH_CADENCES,
  NUMO_WATCH_LIMIT,
  NUMO_WATCH_WHEN,
  isNumoWatchIssueStatus,
  isNumoWatchObjectiveStatus,
  isValidTimeZone,
  parseNumoWatchDate,
  numoWatchGrantsNeedConfirmation,
  parseNumoWatchGrants,
  parseNumoWatchRecurrence,
  type NumoWatchItem,
  type NumoWatchRecurrence,
  type NumoWatchTarget,
} from "@/lib/numo-watches";
import {
  buildInboxToolResult,
  type InboxReadCategory,
  type InboxReadState,
} from "@/lib/inbox-tool";
import { resolveAssistantProjectTarget, withIssueProject } from "./project-scope";
import { ISSUE_TARGETED_TOOLS } from "./tools";
import { MAX_BULK_ISSUES } from "@/lib/server/mcp/surface-limits";
import { smartAssignFromStatusOf } from "@/lib/smart-assign-config";
import { readPlanUsageTool, readUserStatsTool } from "./stats-tools";

// ── Tool execution ─────────────────────────────────────────────────────
// Reads go through the user's RLS client (tenant isolation for free); writes
// go through the Phase-1 lib/server/* mutation cores (service client) with
// actorId = the requesting user, AFTER an explicit getProjectAccess check —
// every event/notification stays attributed to the human who asked.

export interface ToolContext {
  /** The public documentation surface can only read the help corpus. */
  documentationHelp?: boolean;
  /** Cancels the database transport of project and issue listing tools. */
  readAbortSignal?: AbortSignal;
  /**
   * The project the turn was opened from. Context only: every project tool
   * names its own target in `project_id`.
   */
  projectId: string | null;
  /**
   * Set when the turn may read this project only (MIN-1106): every call must
   * be a project read that targets it.
   */
  pinnedProjectId?: string | null;
  userId: string;
  /** Model of the current generation — Numo's PR comments carry it in their signature. */
  model?: string;
  /** The feedback post a @Numo feedback comment is on — the feedback tools
      default to it when the model omits feedback_post_id. Null otherwise. */
  feedbackPostId?: string | null;
  /** RLS client bound to the user's session (reads). */
  supabase: SupabaseClient;
  /** Service client (auth admin lookups). */
  service: SupabaseClient;
  locale: string;
  /** User or routine IANA timezone used for calendar-bound cycle resolution. */
  timezone?: string;
  /** Landing status for issues Numo creates without an explicit status —
      the user's Account → Preferences choice. Defaults to 'triage'. */
  numoDefaultStatus?: IssueStatusValue;
  /**
   * Web search for this turn: the ledger run its `web_search` lines attach
   * to, and the counter (mutated) that caps the searches of the turn.
   * Absent where the surface offers no web search.
   */
  webSearch?: WebSearchTurn;
  /** Conversation for the turn (ledger drill-down). Null outside chat. */
  conversationId?: string | null;
  /** Durable parent turn and current call correlation for delegated workers. */
  turnId?: string;
  toolCallId?: string;
  /** Shared ceiling and routine identity of the durable Numo operation. */
  operationBudgetUsd?: number | null;
  operationBudgetPercent?: number | null;
  routineId?: string | null;
  /**
   * The administrator session this turn was admitted from (MIN-829), or the
   * background grant of an admin account's background turn (MIN-944). Every
   * admin tool re-verifies it before running.
   */
  adminGrant?: AdminGrant | null;
  /**
   * Numo may write the user's memory in this turn (MIN-915): only in a
   * conversation the user holds with Numo, with the memory switched on. A
   * routine or an @Numo mention reads the memory but never writes it.
   */
  memoryWritable?: boolean;
  /**
   * The kind of turn that may write the user's journal (MIN-927): a
   * conversation, an @Numo mention, a routine occurrence or a background
   * wake. Absent where Numo has no journal (public help).
   */
  journalSource?: NumoJournalSource | null;
  /**
   * Set on a shared surface (a mention, a routine): the journal entries this
   * turn may close, those of its project and those about no project.
   */
  journalScope?: JournalScope | null;
  /**
   * Called after a journal entry was written or closed in this turn: the
   * turn then rewrites Numo's word on the home page once it ends (MIN-930).
   */
  onJournalChange?: () => void;
  /**
   * A background turn (MIN-929): nobody is watching, so every call first
   * goes through `guardProactiveTool` (sensitive actions and scope).
   */
  proactive?: boolean;
  /**
   * The turn of a reminder that fired (MIN-923): unattended, so it refuses
   * what waits for an answer, the reminder tools and the sensitive actions.
   */
  reminder?: boolean;
  /**
   * An occurrence of a recurring reminder (MIN-953): the categories the user
   * granted it. The turn is `proactive` too, and the background guard reads
   * these grants in place of the user's memories.
   */
  reminderGrants?: readonly SensitiveCategory[] | null;
}

/**
 * Who may use the reminder tools (MIN-923). Setting or cancelling one is the
 * user's own request in a conversation with Numo; a routine or a mention
 * runs on other people's words, and a mention replies on a shared thread,
 * so neither sees the reminders at all.
 */
function watchToolRefusal(toolName: string, ctx: ToolContext): string | null {
  if (!REMINDER_TOOLS.has(toolName)) return null;
  if (ctx.journalSource === "routine" || ctx.journalSource === "mention") {
    return `${toolName} is not available here: reminders are set, listed and cancelled only in a conversation with the user. Do not retry.`;
  }
  if (REMINDER_WRITE_TOOLS.has(toolName) && (ctx.reminder || ctx.journalSource !== "conversation")) {
    return `${toolName} is not available in this turn: reminders are set and cancelled only when the user asks in a conversation. Do not retry.`;
  }
  return null;
}

/** What a reminder's unattended turn refuses, with the reason the model reads. */
function reminderRefusal(toolName: string): string | null {
  if (WAITS_FOR_USER_TOOLS.has(toolName)) {
    return `${toolName} is not available: this reminder turn runs unattended and nobody can answer. Decide, or leave it to the user in your reply.`;
  }
  if (numoToolPolicy(toolName)?.sensitive) {
    return `${toolName} is refused in a reminder turn: it needs the user. Say in your reply what you would do and leave it to them.`;
  }
  return null;
}

/** Web search in one turn (one Numo answer, one @Numo reply). */
interface WebSearchTurn {
  runId: string;
  /** Searches already made this turn: the cap's count and the ledger `seq`. */
  used: number;
}

/**
 * Whether a call whose job stopped before its result was recorded may run
 * again (MIN-1011). Reads the ledger replays on its own never get here, so
 * this answers for the calls it reconciles: an external MCP tool that
 * declares `readOnlyHint` runs again; anything else is treated as a write.
 */
export async function toolCallSafeToReplay(
  toolName: string,
  args: Record<string, unknown>,
  ctx: Pick<ToolContext, "userId">,
): Promise<boolean> {
  if (toolName === "call_mcp_tool") return mcpToolIsReadOnly(ctx.userId, args);
  return false;
}

export interface ToolExecution {
  result: unknown;
  success: boolean;
  /**
   * What the MODEL reads back, when it is not what the screen shows. A seed
   * proposal (MIN-173) holds forty titles with their descriptions: the thread
   * displays them, while the model has just written them and has nothing
   * more to do with them. `result` goes to the browser and the message
   * metadata, `modelResult` to the conversation history.
   */
  modelResult?: unknown;
  /**
   * The live secrets `result` carries, such as a board's SSO secret
   * (MIN-343). They reach the browser with the live result and nowhere else:
   * the loop replaces them before writing `assistant_messages` and before
   * handing back to the model. A secret left in the history would be sent to
   * the provider on every turn, readable in the database and repeated in the
   * account export, for a value used once under its owner's eyes. The model
   * never sees the value, so it cannot copy it into its answer: the screen
   * shows it (`SecretCallout`), and the prompt says so.
   */
  secrets?: string[];
  /**
   * The turn ends here and hands over to the user, as `ask_user` does:
   * nothing the loop could chain is useful until they answer what this
   * result shows them.
   */
  pause?: boolean;
}

/** Why a routine run cannot use an administrative or outward tool (MIN-1106). */
const ROUTINE_EXCLUDED_REFUSAL =
  "A routine cannot do this: it runs unattended, so it does not administer the project or the account, act on pull requests, reply publicly or call outside services. Leave it to the owner with notify_me.";

/** Why a routine run cannot use a tool that waits for the user. */
const UNATTENDED_REFUSAL =
  "This routine runs unattended: nobody can answer or review. Make the reasonable choice and state it in your result, or leave the decision to the owner with notify_me.";

function toolError(message: string): ToolExecution {
  return { result: { error: message }, success: false };
}

/** Role refusals from the shared cores (MIN-693), in words Numo can relay. */
const ROLE_ERROR_MESSAGES: Record<string, string> = {
  readOnlyProject: READ_ONLY_PROJECT_MESSAGE,
  commentNotAllowed: COMMENT_NOT_ALLOWED_MESSAGE,
};

/** Why a comment delete failed (MIN-1049), in words Numo can relay. */
const DELETE_COMMENT_ERRORS: Record<
  Extract<DeleteCommentResult, { ok: false }>["error"],
  string
> = {
  notFound: "No comment with this id on this issue: it may already be deleted.",
  notIssueComment: "This comment is not on an issue; only issue comments can be deleted here.",
  notAuthor: "Only the comment's author can delete it, and this one was written by someone else.",
  notAllowed: COMMENT_NOT_ALLOWED_MESSAGE,
  databaseError: "The comment could not be deleted. Try again.",
};

function libError(r: {
  errorKey?: string;
  rawMessage?: string;
}): ToolExecution {
  return toolError(
    r.rawMessage ??
      (r.errorKey ? ROLE_ERROR_MESSAGES[r.errorKey] ?? r.errorKey : undefined) ??
      "Request failed",
  );
}

/** The refusal for a tool whose capability the user lacks in the project. */
function capabilityDenied(toolName: string, capability: string): ToolExecution {
  // Inviting is a write since MIN-1105: a reader is told why, not that the
  // project is read-only.
  if (toolName === "invite_member" || toolName === "cancel_invitation") {
    return settingsError("readerCannotInvite");
  }
  if (capability === "comment") return toolError(COMMENT_NOT_ALLOWED_MESSAGE);
  if (capability === "write") return toolError(READ_ONLY_PROJECT_MESSAGE);
  if (toolName === "create_routine" || toolName === "update_routine") {
    return toolError(routineErrorMessage({ errorKey: "ownerOnly" }));
  }
  if (toolName === "propose_backlog") {
    return toolError("Only the project owner can seed the backlog of this project.");
  }
  return settingsError("ownerOnly");
}

/** Why a pull request could not be linked, for Numo to relay rather than invent a reason. */
const PR_LINK_REFUSALS: Record<PrLinkRefusal, string> = {
  pr_already_linked:
    "The pull request could not be linked. Refresh it and try again.",
  issue_already_linked:
    "This issue already carries a live (draft or open) pull request. Only ONE live pull request per issue.",
  issue_outside_repo:
    "This issue belongs to a project that does not link the repository of that pull request.",
};

/**
 * Why a routine write failed (MIN-185), for Numo to relay rather than invent
 * a reason or look for a workaround: `ownerOnly` is a rule, not an obstacle.
 */
function routineErrorMessage(r: { errorKey: RoutineErrorKey }): string {
  switch (r.errorKey) {
    case "ownerOnly":
      return "Only the project's OWNER can create or change a routine — it is their usage budget that runs every time. Tell the user plainly; there is no way around it, do not retry and do not offer one.";
    case "projectNotFound":
      return "Project not found or not accessible.";
    case "routineNotFound":
      return "No routine with that id. Call list_routines.";
    case "promptRequired":
      return "prompt is required: it IS the instruction the agent gets at every run.";
    case "unknownTimezone":
      return "That timezone is not a valid IANA name. Pass the user's timezone exactly as it appears in your context (e.g. 'Europe/Paris'), never a guess and never an abbreviation.";
    case "invalidSchedule":
      return "The cadence does not hold together: 'weekly' needs at least one weekday in `weekdays` (0=Sunday…6=Saturday) and no days_of_month; 'monthly' needs at least one day in `days_of_month` (1–31) and no weekdays; hour is 0–23 and minute 0–59.";
    case "noFieldsToUpdate":
      return "Nothing to change — pass at least one field.";
    default:
      return "Could not save the routine.";
  }
}

/** The days of a cadence, such as a model sends them (often in bulk). */
function numberList(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v),
      )
    : [];
}

/** Readable messages for the settings cores' errorKeys — the assistant does not
    run these through i18n, so it needs plain sentences to relay to the user. */
const SETTINGS_ERROR_MESSAGES: Record<string, string> = {
  ownerOnly: "Only the project owner can change this.",
  readerCannotInvite: "Readers cannot invite people or manage invitations. The owner and members can.",
  projectNotFound: "Project not found or not accessible.",
  nameRequired: "A name is required.",
  invalidProjectKey: "The project key must be 2 to 5 letters (A–Z).",
  projectKeyAlreadyUsed:
    "That project key is already used by another of your projects.",
  noFieldsToUpdate: "No fields to update.",
  invalidAiLanguage:
    "Unknown working language: pass one of en, fr, es, de, it, pt, nl, pl, tr, ru, ar, ja, ko, zh, or null.",
  invalidEmail: "That email address is invalid.",
  alreadyOwner: "That person is the project owner.",
  alreadyMember: "That person is already a member of the project.",
  invitationAlreadyPending:
    "There is already a pending invitation for that email.",
  invitationDailyLimit:
    "This account has sent its invitations for today. Relay this meaning in the user's language: try again tomorrow.",
  memberLimitReached:
    "This project has reached the number of guests the owner's plan allows (members plus pending invitations). Relay this meaning in the user's language.",
  cannotRemoveOwner: "The project owner cannot be removed.",
  cannotChangeOwner: "The project owner's role cannot change.",
  invalidRole: "The role must be 'member' or 'reader'.",
  memberNotFound: "That person is not a member of this project.",
  invitationNotFound: "That invitation is not pending in this project.",
  invalidColor: "That color is invalid (use a hex color like #7c5cff).",
  categoryNotFound: "Category not found in this project.",
  integrationNameRequired: "An integration name is required.",
  integrationNotFound: "Integration not found.",
  boardNotFound:
    "This project has no feedback board yet — pass enabled: true to create it.",
  webhookInvalidUrl:
    "The webhook URL is invalid: it must be an http(s) URL, and it must point " +
    "at a publicly reachable host (localhost and private addresses are refused).",
  webhookHumanOnly:
    "Choosing where a webhook delivers is the owner's own gesture: it is done " +
    "in Settings → Integrations, not by an assistant. Relay this meaning in the user's language. You " +
    "can still turn the webhook off, or change the events and scope of the " +
    "destination already in place.",
  webhookInvalidConfig: "The webhook events or scope are invalid.",
  projectAutomationsRetired: "Project automations were replaced by routines. Configure a routine instead.",
  smartAssignNotAllowed:
    "Smart Assign is not included in the owner's plan, so it cannot be turned on. Relay this meaning in the user's language.",
  webhookIssuesOnly:
    "That is a 'feedback' key: it creates no issue, so it has no webhook. Only an 'issues' key can have one.",
  databaseError: "A database error occurred.",
};

function settingsError(errorKey: string): ToolExecution {
  return toolError(SETTINGS_ERROR_MESSAGES[errorKey] ?? errorKey);
}

/** Read context for the shared lib/server/issue-reads.ts helpers — Numo reads
    through the user's RLS client (tenant isolation for free). */
function readCtx(
  ctx: ToolContext,
  projectId: string,
  access: ProjectAccess,
): ReadContext {
  return {
    db: ctx.supabase,
    service: ctx.service,
    actorId: ctx.userId,
    projectId,
    projectKey: access.project.key,
  };
}

// ── Issue text (append_to_plan / update_plan_tasks / edit_issue_text) ──
// All three are surgical by construction: they read the text that is stored
// RIGHT NOW and give back that same markdown with something added, one marker
// flipped, or one passage rewritten. Nothing the model didn't touch can be lost
// on the way — which a full `update_issues { plan }` rewrite cannot promise.

/** Task labels are elided here: the list exists to give the model an INDEX to
 *  address, and the plan markdown right beside it already carries the full text
 *  — spending the get_issue result budget on it twice would truncate the reply
 *  mid-array (see getToolResultCharLimit). */
const PLAN_TASK_TEXT_MAX = 120;

const planTaskList = (parsed: ParsedPlan) =>
  parsed.tasks.map((t) => ({
    task_index: t.index,
    state: t.state,
    text:
      t.text.length > PLAN_TASK_TEXT_MAX
        ? `${t.text.slice(0, PLAN_TASK_TEXT_MAX)}…`
        : t.text,
    ...(t.question ? { question: true } : {}),
  }));

/**
 * get_issue's task index within the room its result leaves: the plan above it
 * already carries every task's text, so a plan of a thousand short tasks must
 * not push the result past its ceiling and get the whole read reported as cut
 * (MIN-974). Tasks that do not fit are named by where the list stops; their
 * index still follows the checkbox order of the plan.
 */
export function planTaskIndex(parsed: ParsedPlan, room: number): {
  plan_tasks: ReturnType<typeof planTaskList>;
  plan_progress: ParsedPlan["progress"];
  plan_tasks_note?: string;
} {
  const all = planTaskList(parsed);
  // Room for the keys, the progress and the note itself.
  let budget = room - 600;
  let shown = 0;
  for (const task of all) {
    budget -= JSON.stringify(task).length + 1;
    if (budget < 0) break;
    shown += 1;
  }
  if (shown === all.length) {
    return { plan_tasks: all, plan_progress: parsed.progress };
  }
  return {
    plan_tasks: all.slice(0, shown),
    plan_progress: parsed.progress,
    plan_tasks_note:
      `The plan has ${all.length} tasks; this index lists the first ${shown}. ` +
      `The others are in the plan above: task_index counts its checkboxes in order from 0, ` +
      `so the next one is ${shown}.`,
  };
}

/** Fields of an issue that get_issue lists beside the one it reads (its
 *  sub-issues, its duplicate target): enough to name and triage it, without
 *  its text. */
const LINKED_ISSUE_FIELDS = [
  "id",
  "identifier",
  "number",
  "title",
  "status",
  "priority",
  "effort",
  "assignee_id",
  "due_date",
  "objective_id",
  "completed_at",
] as const;

export function linkedIssueSummary(
  issue: Record<string, unknown>,
): Record<string, unknown> {
  const summary: Record<string, unknown> = {};
  for (const field of LINKED_ISSUE_FIELDS) {
    if (field in issue) summary[field] = issue[field];
  }
  const plan = parsePlan(typeof issue.plan === "string" ? issue.plan : null);
  if (plan.tasks.length > 0) summary.plan_progress = plan.progress;
  return summary;
}

/** The issue's plan and description as stored ("" when it has none). */
async function readIssueText(
  ctx: ToolContext,
  issueId: string,
): Promise<
  { plan: string; description: string; updatedAt: string } | { error: string }
> {
  const { data, error } = await issueStore(ctx.supabase).select("plan, description, updated_at, project_id")
    .is("deleted_at", null)
    .eq("id", issueId)
    .maybeSingle();
  if (error) return { error: error.message };
  // Typing a person left pending is written first (MIN-728): Numo edits the
  // text people see. Read again only when something was pending.
  if (data && typeof data.project_id === "string") {
    const [description, plan] = await Promise.all([
      materializePendingDescription("issue", issueId, data.project_id),
      materializePendingDescription("plan", issueId, data.project_id),
    ]);
    if (description === "materialized" || plan === "materialized") {
      const fresh = await issueStore(ctx.supabase).select("plan, description, updated_at")
        .is("deleted_at", null).eq("id", issueId).maybeSingle();
      if (fresh.error) return { error: fresh.error.message };
      if (!fresh.data) return { error: "Issue not found." };
      return {
        plan: typeof fresh.data.plan === "string" ? fresh.data.plan : "",
        description: typeof fresh.data.description === "string" ? fresh.data.description : "",
        updatedAt: typeof fresh.data.updated_at === "string" ? fresh.data.updated_at : "",
      };
    }
  }
  if (!data) return { error: "Issue not found." };
  return {
    plan: typeof data?.plan === "string" ? data.plan : "",
    description: typeof data?.description === "string" ? data.description : "",
    updatedAt: typeof data.updated_at === "string" ? data.updated_at : "",
  };
}

/** Save a rewritten plan and report back its refreshed tasks. */
async function writePlan(
  ctx: ToolContext,
  issueId: string,
  plan: string,
  updated?: number,
  expectedUpdatedAt?: string,
): Promise<ToolExecution> {
  const result = await updateIssueFields({
    issueId,
    actorId: ctx.userId,
    input: { plan },
    viaAssistant: true,
    expectedUpdatedAt,
  });
  if (!result.ok) return libError(result);
  const parsed = parsePlan((result.issue.plan as string) ?? "");
  return {
    result: {
      ...(updated === undefined ? {} : { updated }),
      plan_tasks: planTaskList(parsed),
      plan_progress: parsed.progress,
    },
    success: true,
  };
}

/** create_view / update_view on a project's views, or on the user's personal
    cross-project views when `projectId` is null. */
async function executeViewTool(
  toolName: "create_view" | "update_view",
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string | null,
): Promise<ToolExecution> {
  const shape = (r: {
    view: Record<string, unknown>;
    invalid: string[];
  }): ToolExecution => ({
    result: {
      view: {
        id: r.view.id,
        name: r.view.name,
        kind: r.view.kind,
      },
      // Anything sanitizeViewConfig dropped — lets the model self-correct.
      ...(r.invalid.length > 0 ? { invalid: r.invalid } : {}),
    },
    success: true,
  });

  if (toolName === "create_view") {
    const result = await createView({
      projectId,
      actorId: ctx.userId,
      input: args,
    });
    return result.ok ? shape(result) : libError(result);
  }
  const viewId = typeof args.view_id === "string" ? args.view_id : "";
  if (!viewId) return toolError("view_id is required.");
  if (projectId) {
    const { data, error } = await ctx.supabase
      .from("views")
      .select("id")
      .eq("id", viewId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (error) return toolError(error.message);
    if (!data) return toolError("View not found in the targeted project.");
  }
  const result = await updateView({ viewId, actorId: ctx.userId, input: args });
  return result.ok ? shape(result) : libError(result);
}

/** list_views: a project's views, or the user's personal cross-project views
    when `projectId` is null. RLS scopes both: a cross-project view is only
    ever visible to its owner. */
async function listViews(
  ctx: ToolContext,
  projectId: string | null,
): Promise<ToolExecution> {
  // Durable automation has no browser session, so its read client is the
  // service client. Keep the ownership rule in this query as well as in RLS:
  // global views are personal, while project views are shared or the actor's.
  const base = ctx.service
    .from("views")
    .select("*");
  const { data, error } = await (
    projectId
      ? base.eq("project_id", projectId).or(`user_id.is.null,user_id.eq.${ctx.userId}`)
      : base.is("project_id", null).eq("user_id", ctx.userId)
  ).order("position", { ascending: true });
  if (error) return toolError(error.message);
  const plain = await Promise.all((data ?? []).map((row) =>
    decodeView(row, ctx.userId)));
  const views = plain.map((v) => ({
    id: v.id,
    name: v.name,
    kind: v.kind,
    shared: v.user_id === null,
    filters: v.filters,
    sort: v.sort,
    display: v.display,
  }));
  return { result: { views }, success: true };
}

/** Projects the user hid from their own lists (MIN-692). Numo leaves them out
    of its default reads (MIN-1016); a failed read is an error, never "none". */
async function readHiddenProjects(ctx: ToolContext): Promise<
  { hidden: Set<string>; error: null } | { hidden: null; error: string }
> {
  try {
    return { hidden: await hiddenProjectIdSet(ctx.service, ctx.userId), error: null };
  } catch {
    return { hidden: null, error: "Unable to read the user's hidden projects." };
  }
}

/** Service-safe projection of projects the current actor can still access.
    Hidden projects are left out unless `includeHidden`, and flagged then. */
async function accessibleProjects(ctx: ToolContext, options: { includeHidden?: boolean } = {}): Promise<{
  projects: Array<{
    id: string;
    name: string;
    key: string;
    owner_id: string;
    role: ReturnType<typeof resolveProjectRole>;
    hidden: boolean;
  }>;
  error: string | null;
}> {
  const hiddenRead = await readHiddenProjects(ctx);
  if (hiddenRead.error !== null) return { projects: [], error: hiddenRead.error };
  const hidden = hiddenRead.hidden;
  const [{ data: owned, error: ownedError }, { data: memberships, error: membershipError }] =
    await Promise.all([
      ctx.service
        .from("projects")
        .select("id")
        .eq("owner_id", ctx.userId)
        .is("deleted_at", null),
      ctx.service
        .from("project_members")
        .select("project_id, role")
        .eq("user_id", ctx.userId),
    ]);
  if (ownedError || membershipError) {
    return { projects: [], error: ownedError?.message ?? membershipError?.message ?? "" };
  }
  const ids = new Set<string>([
    ...((owned ?? []) as Array<{ id: string }>).map((project) => project.id),
    ...((memberships ?? []) as Array<{ project_id: string }>).map((membership) => membership.project_id),
  ]);
  if (!options.includeHidden) for (const id of hidden) ids.delete(id);
  if (ids.size === 0) return { projects: [], error: null };
  const memberRoles = new Map(
    ((memberships ?? []) as Array<{ project_id: string; role: unknown }>)
      .map((membership) => [membership.project_id, membership.role]),
  );
  const { data: projects, error } = await ctx.service
    .from("projects")
    .select("id, name, key, owner_id, encrypted_content, encryption_version")
    .in("id", [...ids])
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  return {
    projects: await Promise.all((projects ?? []).map(async (project) => ({
      id: project.id, name: await decodeProjectName(project, ctx.userId),
      key: project.key, owner_id: project.owner_id,
      role: resolveProjectRole(ctx.userId, project.owner_id, memberRoles.get(project.id)),
      hidden: hidden.has(project.id),
    }))),
    error: error?.message ?? null,
  };
}

/** Cross-project category/objective/integration options for global-mode view
    filters — grouped by name so the same label across projects collapses into
    one entry carrying every matching id. */
async function listGlobalFilterOptions(
  ctx: ToolContext,
): Promise<ToolExecution> {
  const visible = await accessibleProjects(ctx);
  if (visible.error) return toolError(visible.error);
  const projectIds = visible.projects.map((project) => project.id);
  if (projectIds.length === 0) {
    return { result: { categories: [], objectives: [], integrations: [] }, success: true };
  }

  const [catsRes, objsRes] = await Promise.all([
    categoryStore(ctx.service).select("id, name").in("project_id", projectIds).order("position"),
    objectiveStore(ctx.service).select("id, name").in("project_id", projectIds).is("deleted_at", null),
  ]);
  if (catsRes.error) return toolError(catsRes.error.message);
  if (objsRes.error) return toolError(objsRes.error.message);

  // Integrations aren't readable under the user's RLS — service client, scoped
  // to the projects the user can access (mirrors GET /api/me/board).
  const { data: intRows } = projectIds.length
      ? await ctx.service
        .from("integrations")
        .select("id, project_id, name")
        .in("project_id", projectIds)
    : { data: [] as { id: string; project_id: string; name: string }[] };

  const group = (rows: { id: string; name: string }[]) => {
    const byName = new Map<string, string[]>();
    for (const r of rows) {
      const ids = byName.get(r.name);
      if (ids) ids.push(r.id);
      else byName.set(r.name, [r.id]);
    }
    return [...byName.entries()].map(([name, ids]) => ({ name, ids }));
  };

  return {
    result: {
      categories: group((catsRes.data ?? []) as { id: string; name: string }[]),
      objectives: group((objsRes.data ?? []) as { id: string; name: string }[]),
      integrations: group(await Promise.all((intRows ?? []).map(async (row) => ({
        id:row.id,name:(await decodeIntegrationField(row,"name",row.name))!,
      })))),
    },
    success: true,
  };
}

/**
 * Web search (excluding minddy) — a billed OpenRouter subcall, hence the
 * ceiling per turn: beyond that, we refuse and invite the model to respond with this
 * that it has rather than searching in a loop. The ledger line `web_search`
 * is written by runWebSearchTool, on the tour run.
 */
async function executeWebSearch(
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const query = typeof args.query === "string" ? args.query.trim() : "";
  if (!query) return toolError("query is required");

  const turn = ctx.webSearch;
  if (!turn) {
    return toolError("Web search is not available here.");
  }
  if (turn.used >= MAX_WEB_SEARCHES_PER_TURN) {
    return toolError(
      `Web search limit reached for this turn (${MAX_WEB_SEARCHES_PER_TURN} searches). Answer with what you already found.`,
    );
  }

  const seq = WEB_SEARCH_SEQ_BASE + turn.used;
  turn.used++;
  return await runWebSearchTool({
    query,
    userId: ctx.userId,
    surface: "assistant",
    runId: turn.runId,
    seq,
    billTo: { userId: ctx.userId },
    projectId: ctx.projectId,
    conversationId: ctx.conversationId ?? null,
    numoTurnId: ctx.turnId ?? null,
    routineId: ctx.routineId ?? null,
  });
}

const PINNED_PROJECT_REFUSAL =
  "This review can only read the project it was asked in. Answer with what that project holds; do not retry.";

/** The call's arguments, aimed at the pinned project, or null to refuse. */
async function pinnedProjectArgs(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<Record<string, unknown> | null> {
  const policy = numoToolPolicy(toolName);
  if (policy?.scope !== "project" || numoToolCapability(toolName) !== "read") return null;
  if (args.project_id === undefined || args.project_id === null || args.project_id === "") {
    return { ...args, project_id: projectId };
  }
  const target = await resolveAssistantProjectTarget(ctx, args.project_id);
  return target.projectId === projectId ? { ...args, project_id: projectId } : null;
}

export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  // A background turn acts while the user is away: the server decides what
  // it may do on its own, before any tool runs (MIN-929).
  const watchRefusal = watchToolRefusal(toolName, ctx);
  if (watchRefusal) return toolError(watchRefusal);
  // An occurrence of a recurring reminder is checked by the guard below,
  // against its grants.
  if (ctx.reminder && !ctx.reminderGrants) {
    const refusal = reminderRefusal(toolName);
    if (refusal) return toolError(refusal);
  }
  // An issue names its project: a call that gives only the issue runs, and
  // is guarded, in that project (MIN-952).
  if (ISSUE_TARGETED_TOOLS.has(toolName)) args = await withIssueProject(ctx, args);
  if (ctx.pinnedProjectId !== undefined && ctx.pinnedProjectId !== null) {
    const pinned = await pinnedProjectArgs(toolName, args, ctx, ctx.pinnedProjectId);
    if (!pinned) return toolError(PINNED_PROJECT_REFUSAL);
    args = pinned;
  }
  if (ctx.proactive) {
    const guard = await guardProactiveTool(toolName, args, ctx);
    if (!guard.ok) return toolError(guard.error);
    args = guard.args;
  }
  // What Numo writes stores its mentions without a label (MIN-872).
  const raw = await executeToolUnlisted(toolName, withoutMentionLabels(args), ctx);
  // Typed mentions in what Numo reads carry the target's current label, or a
  // neutral one when the user may not see it (MIN-734).
  const execution = raw.success ? await mentionsForNumo(raw, ctx.userId) : raw;
  if (!execution.success || !numoToolPolicy(toolName)?.readsDocument) return execution;
  const result = execution.result;
  if (!result || typeof result !== "object" || Array.isArray(result)) return execution;
  const images = imagesIn(result);
  if (images.length === 0) return execution;
  // The images the text shows, to open with view_image: their src is a route
  // the model cannot fetch itself.
  return { ...execution, result: { ...result, images, read_images_with: "view_image" } };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A UUID argument, trimmed and lowercased, or null. */
function uuidArg(value: unknown): string | null {
  return typeof value === "string" && UUID_PATTERN.test(value.trim())
    ? value.trim().toLowerCase()
    : null;
}

async function executeMemoryTool(
  toolName: "remember" | "forget",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (!ctx.memoryWritable) {
    return toolError("Memory is not available here: it is switched off, or this is a routine or a comment mention. Do not retry.");
  }
  try {
    if (toolName === "forget") {
      const memoryId = uuidArg(args.id);
      if (!memoryId || !(await deleteNumoMemory(ctx.service, ctx.userId, memoryId))) {
        return toolError("No memory with this id. Take ids from your memory list.");
      }
      return { result: { forgotten: memoryId }, success: true };
    }
    let projectId: string | null = null;
    if (args.project_id !== null && args.project_id !== undefined && args.project_id !== "") {
      projectId = uuidArg(args.project_id);
      if (!projectId || !(await getProjectAccess(ctx.userId, projectId))) {
        return toolError("project_id must be the id of a project the user can open (use list_projects), or null.");
      }
    }
    const replaces = args.replaces === null || args.replaces === undefined || args.replaces === ""
      ? null
      : uuidArg(args.replaces);
    if (args.replaces && !replaces) {
      return toolError("replaces must be the id of an existing memory, or null.");
    }
    const memory = replaces
      ? await updateNumoMemory(ctx.service, ctx.userId, replaces,
          { content: args.content, projectId })
      : await createNumoMemory(ctx.service, ctx.userId, {
          content: args.content, projectId,
          sourceConversationId: ctx.conversationId ?? null,
        });
    return {
      result: { remembered: { id: memory.id, content: memory.content, project_id: memory.project_id } },
      success: true,
    };
  } catch (error) {
    if (!(error instanceof NumoMemoryError)) throw error;
    if (error.code === "limit_reached") {
      return toolError(`The user already keeps ${NUMO_MEMORY_LIMIT} memories, the maximum. Ask them which memory to replace (pass its id in replaces) or forget; do not drop one on your own.`);
    }
    if (error.code === "not_found") {
      return toolError("No memory with this id. Take ids from your memory list, or pass replaces: null.");
    }
    if (error.code === "invalid_content") return toolError(error.message);
    throw error;
  }
}

async function executeConversationSearchTool(
  toolName: "search_conversations" | "read_conversation",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  // The same gate as the memory: the user's history is searched only in a
  // conversation they hold with Numo, with the memory switched on.
  if (!ctx.memoryWritable) {
    return toolError("The conversation history is not available here: Numo's memory is switched off, or this is a routine or a comment mention. Do not retry.");
  }
  try {
    if (toolName === "search_conversations") {
      return {
        result: await searchNumoConversations(ctx.service, ctx.userId, {
          query: args.query, after: args.after, before: args.before, limit: args.limit,
          excludeConversationId: ctx.conversationId ?? null,
        }),
        success: true,
      };
    }
    const conversationId = uuidArg(args.conversation_id);
    if (!conversationId) return toolError("conversation_id must be an id from search_conversations.");
    if (conversationId === ctx.conversationId) {
      return toolError("This is the current conversation: it is already in your context.");
    }
    return {
      result: await readNumoConversation(ctx.service, ctx.userId, { conversationId, offset: args.offset }),
      success: true,
    };
  } catch (error) {
    if (error instanceof ConversationSearchError) return toolError(error.message);
    throw error;
  }
}

async function executeJournalTool(
  toolName: "journal_write" | "journal_close",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (!ctx.journalSource) {
    return toolError("The journal is not available here. Do not retry.");
  }
  try {
    if (toolName === "journal_close") {
      const entryId = uuidArg(args.entry_id);
      if (!entryId) return toolError("No open journal entry with this id. Take ids from your journal list.");
      const entry = await closeJournalEntry(ctx.service, ctx.userId, entryId, args.reason,
        { scope: ctx.journalScope ?? undefined });
      ctx.onJournalChange?.();
      return { result: { closed: { id: entry.id, reason: entry.closed_reason } }, success: true };
    }
    let projectId: string | null = null;
    if (args.project_id !== null && args.project_id !== undefined && args.project_id !== "") {
      projectId = uuidArg(args.project_id);
      if (!projectId || !(await getProjectAccess(ctx.userId, projectId))) {
        return toolError("project_id must be the id of a project the user can open (use list_projects), or null.");
      }
    }
    const entry = await writeJournalEntry(ctx.service, ctx.userId, {
      content: args.content, projectId, source: ctx.journalSource,
      sourceConversationId: ctx.conversationId ?? null,
    });
    ctx.onJournalChange?.();
    // Numo just wrote the sentence: the result carries only its id.
    return { result: { journaled: { id: entry.id, project_id: entry.project_id } }, success: true };
  } catch (error) {
    if (!(error instanceof NumoJournalError)) throw error;
    if (error.code === "limit_reached") {
      return toolError(`The journal already holds ${NUMO_JOURNAL_OPEN_LIMIT} open entries, the maximum. Close the entries that no longer apply with journal_close, then write this one.`);
    }
    if (error.code === "not_found") {
      return toolError("No open journal entry with this id: it is closed already, or the id is not from your journal list.");
    }
    if (error.code === "invalid_content" || error.code === "invalid_reason") return toolError(error.message);
    throw error;
  }
}

/** How a cadence reads in Numo's tool results: the arguments `create_watch` takes. */
function recurrenceForModel(recurrence: NumoWatchRecurrence) {
  return {
    repeat: recurrence.kind,
    time: recurrence.time,
    ...(recurrence.kind === "weekly" ? { weekday: recurrence.weekday } : {}),
    ...(recurrence.kind === "monthly" ? { day_of_month: recurrence.day } : {}),
  };
}

/** How a reminder reads in Numo's tool results. */
function watchForModel(watch: NumoWatchItem) {
  return {
    id: watch.id,
    project_id: watch.project_id,
    when: watch.target_type === "date"
      ? "date"
      : watch.condition.kind === "comment" ? "issue_comment" : `${watch.target_type}_status`,
    ...(watch.target_type === "issue" ? { issue_id: watch.target_id } : {}),
    ...(watch.target_type === "objective" ? { objective_id: watch.target_id } : {}),
    ...(watch.condition.kind === "status" ? { status: watch.condition.status } : {}),
    action: watch.action,
    instruction: watch.instruction,
    ...(watch.recurrence
      ? {
          ...recurrenceForModel(watch.recurrence),
          time_zone: watch.timezone,
          grants: watch.grants,
          paused: watch.status === "paused",
          ...(watch.status === "active" && watch.fire_at ? { next_at: watch.fire_at } : {}),
          ...(watch.fired_at ? { last_run: { at: watch.fired_at, outcome: watch.outcome ?? "running" } } : {}),
        }
      : {
          ...(watch.fire_at ? { at: watch.fire_at } : {}),
          expires_at: watch.expires_at,
        }),
  };
}

const WATCH_LIMIT_REFUSAL =
  `The user already keeps ${NUMO_WATCH_LIMIT} active reminders, the maximum. Ask them which one to cancel or replace; do not drop one on your own.`;
const RECURRING_WATCH_LIMIT_REFUSAL =
  `The user already keeps ${NUMO_RECURRING_WATCH_LIMIT} active recurring reminders, the maximum. Ask them which one to cancel, pause or replace; do not drop one on your own.`;

/**
 * The cadence in a tool call: `repeat` with `time` and its day. `null` when
 * the call asks for none; an error when it asks for one that is not valid.
 */
function recurrenceFromArgs(args: Record<string, unknown>): NumoWatchRecurrence | null | { error: string } {
  const repeat = args.repeat === undefined || args.repeat === "" ? null : args.repeat;
  if (repeat === null) return null;
  if (!(NUMO_WATCH_CADENCES as readonly unknown[]).includes(repeat)) {
    return { error: "repeat must be daily, weekdays, weekly, monthly or null." };
  }
  const recurrence = parseNumoWatchRecurrence({
    kind: repeat, time: args.time, weekday: args.weekday, day: args.day_of_month,
  });
  return recurrence ?? {
    error: "With repeat, time is HH:MM in 24 hours (19:00); weekly also takes weekday (1 Monday to 7 Sunday) and monthly day_of_month (1 to 31).",
  };
}

/** list_watches, cancel_watch and update_watch: the user's own reminders, in every project and the personal ones. */
async function executeWatchListTool(
  toolName: "list_watches" | "cancel_watch" | "update_watch",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const id = uuidArg(args.id);
  try {
    if (toolName === "cancel_watch") {
      if (!id || !(await cancelNumoWatch(ctx.service, ctx.userId, id))) {
        return toolError("No reminder with this id. Take ids from list_watches.");
      }
      return { result: { canceled: id }, success: true };
    }
    if (toolName === "update_watch") {
      const current = id
        ? (await listOpenNumoWatches(ctx.service, ctx.userId)).find((watch) => watch.id === id)
        : null;
      if (!current) return toolError("No reminder with this id. Take ids from list_watches.");
      if (!current.recurrence) {
        return toolError("Only a recurring reminder is changed here. For a one-off reminder, call create_watch with its id in replaces.");
      }
      const recurrence = recurrenceFromArgs(args);
      if (recurrence && "error" in recurrence) return toolError(recurrence.error);
      const instruction = typeof args.instruction === "string" && args.instruction.trim() ? args.instruction : null;
      const paused = typeof args.paused === "boolean" ? args.paused : null;
      if (!recurrence && !instruction && paused === null) {
        return toolError("Nothing to change: pass paused, instruction or repeat.");
      }
      if ((recurrence || instruction) && numoWatchGrantsNeedConfirmation(current.grants)) {
        // The user confirmed these permissions for the reminder as it is.
        return toolError("This reminder holds permissions the user confirmed for it as it is. To change its instruction or cadence, call create_watch with its id in replaces and the same grants: the user confirms again on a card.");
      }
      let watch: NumoWatchItem | null = current;
      if (recurrence || instruction) {
        watch = await updateNumoWatch(ctx.service, ctx.userId, current.id, {
          ...(instruction ? { instruction } : {}),
          ...(recurrence ? { recurrence } : {}),
        });
      }
      if (watch && paused === true && watch.status === "active") {
        await pauseNumoWatch(ctx.service, ctx.userId, watch.id);
      } else if (watch && paused === false && watch.status === "paused") {
        await resumeNumoWatch(ctx.service, ctx.userId, watch.id);
      }
      const saved = (await listOpenNumoWatches(ctx.service, ctx.userId)).find((item) => item.id === current.id);
      if (!saved) return toolError("No reminder with this id. Take ids from list_watches.");
      return { result: { watch: watchForModel(saved) }, success: true };
    }
    const watches = await listOpenNumoWatches(ctx.service, ctx.userId);
    return {
      result: {
        watches: watches.map(watchForModel),
        limit: NUMO_WATCH_LIMIT,
        recurring_limit: NUMO_RECURRING_WATCH_LIMIT,
      },
      success: true,
    };
  } catch (error) {
    if (!(error instanceof NumoWatchError)) throw error;
    if (error.code === "limit_reached") return toolError(WATCH_LIMIT_REFUSAL);
    if (error.code === "recurring_limit_reached") return toolError(RECURRING_WATCH_LIMIT_REFUSAL);
    if (error.code === "invalid_instruction" || error.code === "invalid_recurrence") return toolError(error.message);
    return toolError("Reminders are unavailable right now.");
  }
}

/**
 * create_watch, once the project and the user's read access are resolved.
 * A personal reminder (MIN-982) has neither: `projectId` and `access` are
 * null, and only a date reminder can be personal.
 */
async function executeCreateWatch(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string | null,
  access: ProjectAccess | null,
): Promise<ToolExecution> {
  const when = typeof args.when === "string" && (NUMO_WATCH_WHEN as readonly string[]).includes(args.when)
    ? args.when as (typeof NUMO_WATCH_WHEN)[number]
    : null;
  if (!when) return toolError("when must be issue_status, issue_comment, objective_status or date.");
  if (when !== "date" && (!projectId || !access)) {
    return toolError("A reminder on an issue or an objective needs its project: pass project_id. Only a date reminder can be personal (project_id null).");
  }
  if (args.action !== "notify" && args.action !== "act") return toolError("action must be notify or act.");
  const recurrence = recurrenceFromArgs(args);
  if (recurrence && "error" in recurrence) return toolError(recurrence.error);
  const grants = parseNumoWatchGrants(args.grants);
  if (!grants) return toolError("grants names a permission that does not exist.");
  if (recurrence && (when !== "date" || args.action !== "act")) {
    return toolError("A recurring reminder takes when 'date' and action 'act'. For a note that comes back, make the issue itself recurring.");
  }
  if (grants.length > 0 && !recurrence) return toolError("Only a recurring reminder can carry grants.");
  if (recurrence && !isValidTimeZone(ctx.timezone)) {
    return toolError("The user's time zone is unknown here, so a recurring reminder cannot be set. Tell them to try again from the app.");
  }
  const status = args.status === null || args.status === undefined || args.status === "" ? "done" : args.status;
  let target: NumoWatchTarget;
  if (when === "issue_status" || when === "issue_comment") {
    const resolved = await resolveIssueRef(ctx.supabase,
      { projectId: projectId as string, projectKey: (access as ProjectAccess).project.key }, args.issue);
    if ("error" in resolved) return toolError(resolved.error);
    if (when === "issue_comment") {
      target = { type: "issue", id: resolved.issue.id, condition: { kind: "comment" } };
    } else {
      if (!isNumoWatchIssueStatus(status)) return toolError("status is not an issue status.");
      const { data } = await issueStore(ctx.supabase).select("status").eq("id", resolved.issue.id).maybeSingle();
      if (data?.status === status) {
        return toolError(`${resolved.issue.identifier} is already ${status}: there is nothing to wait for. Tell the user, and do it now if they want.`);
      }
      target = { type: "issue", id: resolved.issue.id, condition: { kind: "status", status } };
    }
  } else if (when === "objective_status") {
    const resolved = await resolveObjectiveRef(ctx.supabase, { projectId: projectId as string }, args.objective_id);
    if ("error" in resolved) return toolError(resolved.error);
    if (!isNumoWatchObjectiveStatus(status)) return toolError("status is not an objective status.");
    if (resolved.objective.status === status) {
      return toolError(`This objective is already ${status}: there is nothing to wait for. Tell the user, and do it now if they want.`);
    }
    target = { type: "objective", id: resolved.objective.id, condition: { kind: "status", status } };
  } else if (recurrence) {
    // The first occurrence comes from the cadence, not from `at`.
    target = { type: "date", id: null, condition: { kind: "date" }, fireAt: "" };
  } else {
    const at = parseNumoWatchDate(args.at);
    if (!at) {
      return toolError("at must be an ISO 8601 date-time with its offset, such as 2026-11-13T09:00:00+01:00.");
    }
    target = { type: "date", id: null, condition: { kind: "date" }, fireAt: at.toISOString() };
  }
  const replaces = args.replaces === null || args.replaces === undefined || args.replaces === ""
    ? null
    : uuidArg(args.replaces) ?? "invalid";
  if (replaces === "invalid") return toolError("replaces must be the id of a reminder the user keeps, or null.");
  let canceled: string | null = null;
  try {
    // Checked before the replaced reminder is cancelled, so a refused
    // replacement keeps it.
    const valid = validateNumoWatchInput({
      target, action: args.action, instruction: args.instruction,
      recurrence, grants, timezone: ctx.timezone || null,
    });
    if (valid.recurrence && numoWatchGrantsNeedConfirmation(valid.grants)) {
      // Permissions are the user's to give: nothing is written here. The
      // conversation shows this proposal as a card, and the user's own
      // confirmation writes the reminder (`confirmNumoWatchProposal`).
      // `notification` alone needs no card (MIN-982): it only reaches the user.
      if (replaces && !(await listOpenNumoWatches(ctx.service, ctx.userId)).some((watch) => watch.id === replaces)) {
        return toolError("No reminder with the id in replaces. Take ids from list_watches.");
      }
      return {
        result: {
          confirmation_required: true,
          proposal: {
            id: randomUUID(),
            project_id: projectId,
            instruction: valid.instruction,
            recurrence: valid.recurrence,
            grants: valid.grants,
            timezone: ctx.timezone,
            next_at: valid.fireAt,
            replaces,
          },
          note: "Nothing is saved yet. The user sees a card that lists these permissions and confirms there. Tell them so in one line. Do not call create_watch again for this reminder.",
        },
        success: true,
      };
    }
    if (replaces) {
      if (!(await cancelNumoWatch(ctx.service, ctx.userId, replaces))) {
        return toolError("No reminder with the id in replaces. Take ids from list_watches.");
      }
      canceled = replaces;
    }
    const watch = await createNumoWatch(ctx.service, ctx.userId, {
      projectId,
      target,
      action: args.action as "notify" | "act",
      instruction: args.instruction,
      recurrence,
      // Only grants that need no card reach this point (`notification`).
      grants: valid.grants,
      // Only a conversation the user holds with Numo reaches this point
      // (watchToolRefusal): a one-off reminder's turn runs there later. Each
      // occurrence of a recurring one opens a conversation of its own.
      conversationId: recurrence ? null : ctx.conversationId ?? null,
      timezone: ctx.timezone || null,
    });
    return { result: { watch: watchForModel(watch) }, success: true };
  } catch (error) {
    if (canceled) await restoreNumoWatch(ctx.service, ctx.userId, canceled);
    if (!(error instanceof NumoWatchError)) throw error;
    if (error.code === "limit_reached") return toolError(WATCH_LIMIT_REFUSAL);
    if (error.code === "recurring_limit_reached") return toolError(RECURRING_WATCH_LIMIT_REFUSAL);
    if (error.code === "invalid_instruction" || error.code === "invalid_date" ||
        error.code === "invalid_recurrence" || error.code === "invalid_grants") {
      return toolError(error.message);
    }
    return toolError("Reminders are unavailable right now.");
  }
}

/** notify_me: a note in the user's inbox, about a project, or personal when `projectId` is null. */
async function executeNotifyMe(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string | null,
): Promise<ToolExecution> {
  const link = parseNumoNoteLink(args.link);
  if (link === "invalid") {
    return toolError(
      "link must be { type: issue | objective | page | pull_request | routine, id }.",
    );
  }
  const result = await sendNumoNote({
    service: ctx.service,
    userId: ctx.userId,
    projectId,
    title: args.title,
    body: args.body,
    link,
    turnId: ctx.turnId ?? null,
    // Set only by the background guard, once it accepted the urgency.
    urgent: ctx.proactive === true && args.urgent === true,
  });
  if (!result.ok) return toolError(result.error);
  return {
    result: result.delivered
      ? { delivered: true }
      : { delivered: false, reason: result.reason },
    success: true,
  };
}

async function mentionsForNumo(execution: ToolExecution, userId: string): Promise<ToolExecution> {
  const mentions = (value: unknown) => {
    const text = JSON.stringify(value ?? null);
    return text.includes("](mention:") || text.includes("[@");
  };
  if (!mentions(execution.result) && !mentions(execution.modelResult)) return execution;
  return {
    ...execution,
    result: await readResultForReader(userId, execution.result),
    ...(execution.modelResult !== undefined
      ? { modelResult: await readResultForReader(userId, execution.modelResult) }
      : {}),
  };
}

async function executeToolUnlisted(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (ctx.documentationHelp && toolName !== "get_help") {
    return toolError("Only public documentation help is available in this conversation.");
  }
  if (ctx.readAbortSignal && numoToolPolicy(toolName)?.cancellableRead) {
    ctx = { ...ctx,
      service: abortableReadClient(ctx.service, ctx.readAbortSignal),
      supabase: abortableReadClient(ctx.supabase, ctx.readAbortSignal) };
  }
  // The one error boundary of every handler: a failure is a tool result the
  // model reads, never a failed turn. Only the error's class is logged, never
  // its message, which may quote the user's content.
  try {
    return await dispatchTool(toolName, args, ctx);
  } catch (error) {
    console.error("[assistant] tool_execution_failed", { tool: toolName, error: errorClass(error) });
    return toolError("Tool execution failed");
  }
}

function errorClass(error: unknown): string {
  if (error instanceof Error) return error.constructor?.name || error.name;
  return typeof error;
}

/** Runs a tool where its policy's scope says: before or after resolving a project. */
async function dispatchTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (ADMIN_TOOL_NAMES.has(toolName)) {
    return executeAdminTool(toolName, args, ctx);
  }
  const policy = numoToolPolicy(toolName);
  if (!policy) return toolError(`Unknown tool: ${toolName}`);
  if (policy.waitsForUser && (ctx.routineId || ctx.proactive)) {
    return toolError(UNATTENDED_REFUSAL);
  }
  if (ctx.routineId && ROUTINE_EXCLUDED_TOOLS.has(toolName)) {
    return toolError(ROUTINE_EXCLUDED_REFUSAL);
  }
  // A personal reminder or note (MIN-982) names no project.
  if (policy.scope !== "project" &&
      !(policy.scope === "project_or_personal" && args.project_id !== null)) {
    return executeUserTool(toolName as UserScopedToolName, args, ctx);
  }

  const { projectId } = await resolveAssistantProjectTarget(ctx, args.project_id);
  if (!projectId) {
    return toolError(
      "No explicit project target. Pass project_id (use list_projects to discover projects), or the issue_id of an issue the user can open.",
    );
  }
  const access = await getProjectAccess(ctx.userId, projectId);
  if (!access) {
    return toolError(
      "Project not found or not accessible. Pass the project's id (resolve it with list_projects) or its exact key or name.",
    );
  }
  // One capability gate for every project tool (MIN-693): the live role
  // decides, so a role change applies to the next tool call.
  if (!accessAllows(access, policy.capability)) {
    return capabilityDenied(toolName, policy.capability);
  }
  return executeProjectTool(toolName as ProjectScopedToolName, args, ctx, projectId, access);
}

/** The tools that run without a project: the user's own data, the web, per-item writes, views. */
async function executeUserTool(
  toolName: UserScopedToolName,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  switch (toolName) {
    case "list_mcp_tools":
    case "call_mcp_tool":
      return executeMcpTool(ctx.userId, toolName, args);
    case "list_mcp_presets":
    case "configure_mcp_connection":
      return executeMcpSetupTool(ctx.userId, toolName, args);
    // The loop pauses on ask_user before any tool runs: reaching here means
    // nobody is there to answer.
    case "ask_user":
      return toolError(UNATTENDED_REFUSAL);
    case "create_watch":
      return executeCreateWatch(args, ctx, null, null);
    case "notify_me":
      return executeNotifyMe(args, ctx, null);
    case "get_help": {
      const topic = typeof args.topic === "string" ? args.topic : "";
      const article = getKnowledgeArticle(topic, resolveApplicationLocale(ctx.locale));
      return article
        ? { result: ctx.documentationHelp && article.sourceUrl
            ? { ...article, sourceUrl: new URL(article.sourceUrl, DOCUMENTATION_HELP_ORIGIN).href }
            : article, success: true }
        : {
            result: {
              error: `No knowledge article found for "${topic}".`,
              topics: getKnowledgeTopicList(resolveApplicationLocale(ctx.locale)),
            },
            success: false,
          };
    }
    // ── Project discovery and global-only filter options ───────────────
    case "list_projects": {
      // Hidden projects stay out unless the user asked about one (MIN-1016).
      const includeHidden = args.include_hidden === true;
      const visible = await accessibleProjects(ctx, { includeHidden });
      if (visible.error) return toolError(visible.error);
      return {
        result: {
          projects: visible.projects.map((project) => ({
            id: project.id,
            name: project.name,
            key: project.key,
            role: project.role,
            ...(includeHidden ? { hidden: project.hidden } : {}),
          })),
        },
        success: true,
      };
    }
    case "list_global_filter_options": {
      return listGlobalFilterOptions(ctx);
    }

    // ── Web (outside minddy) ────────────────────────────────────────────
    case "web_search": {
      return executeWebSearch(args, ctx);
    }

    // ── Views: a project's, or the user's cross-project ones (null) ─────
    case "list_views":
    case "create_view":
    case "update_view": {
      if (args.project_id !== null &&
          (typeof args.project_id !== "string" || !args.project_id.trim())) {
        return toolError("Specify project_id, or null for a personal cross-project view.");
      }
      const projectId = typeof args.project_id === "string" ? args.project_id.trim() : null;
      const viewAccess = projectId
        ? await getProjectAccess(ctx.userId, projectId)
        : null;
      if (projectId && !viewAccess) {
        return toolError("Project not found or not accessible.");
      }
      if (toolName === "list_views") return listViews(ctx, projectId);
      // A personal view is the user's own bookkeeping; a shared view changes
      // the project (MIN-693). The view core enforces the same rule on update.
      if (
        toolName === "create_view" &&
        viewAccess &&
        !viewAccess.canWrite &&
        args.personal !== true
      ) {
        return toolError(READ_ONLY_PROJECT_MESSAGE);
      }
      return executeViewTool(toolName, args, ctx, projectId);
    }

    // ── Account tools (the requesting user's own account — no project) ──
    case "get_account_settings": {
      const r = await getAccountSettings({ userId: ctx.userId, supabase: ctx.supabase });
      return r.ok
        ? { result: { settings: r.settings }, success: true }
        : toolError(r.error);
    }
    case "update_account_settings": {
      const r = await updateAccountSettings({
        userId: ctx.userId,
        input: args,
        supabase: ctx.supabase,
      });
      return r.ok
        ? { result: { settings: r.settings }, success: true }
        : toolError(r.error);
    }

    // ── User statistics (MIN-501 — read-only, like the Statistics page) ──
    case "get_user_stats": {
      const r = await readUserStatsTool({
        userId: ctx.userId,
        supabase: ctx.supabase,
        timezone: ctx.timezone,
      });
      return r.ok
        ? { result: { stats: r.stats }, success: true }
        : toolError(r.error);
    }
    case "get_plan_usage": {
      const r = await readPlanUsageTool({ userId: ctx.userId });
      return r.ok
        ? { result: { usage: r.usage }, success: true }
        : toolError(r.error);
    }

    case "list_inbox": {
      const state: InboxReadState =
        args.state === "all" || args.state === "read" || args.state === "unread"
          ? args.state
          : "unread";
      const category: InboxReadCategory =
        args.category === "mentions" ? "mentions" : "all";
      const limit =
        typeof args.limit === "number" && Number.isFinite(args.limit)
          ? args.limit
          : 50;
      const result = await readInboxNotifications({
        client: ctx.supabase,
        service: ctx.service,
        userId: ctx.userId,
      });
      if (result.error) return toolError(result.error);
      // Notifications of hidden projects stay out unless the user asked
      // about them (MIN-1016); the count says how many were left out.
      let notifications = result.notifications;
      let hiddenSkipped = 0;
      if (args.include_hidden !== true) {
        const hiddenRead = await readHiddenProjects(ctx);
        if (hiddenRead.error !== null) return toolError(hiddenRead.error);
        notifications = notifications.filter((notification) =>
          !notification.project_id || !hiddenRead.hidden.has(notification.project_id));
        hiddenSkipped = result.notifications.length - notifications.length;
      }
      return {
        result: {
          ...buildInboxToolResult(notifications, {
            state,
            category,
            query: typeof args.query === "string" ? args.query : undefined,
            limit,
          }),
          ...(hiddenSkipped > 0 ? { hidden_project_notifications_skipped: hiddenSkipped } : {}),
        },
        success: true,
      };
    }

    // ── Trash (MIN-133 — personal and inter-project) ──────────────
    case "list_trash":
    case "move_to_trash":
    case "restore_from_trash": {
      return executeTrashTool(toolName, args, ctx);
    }

    // ── Cycle tools (the user's personal cross-project cycle — MIN-32) ──
    case "get_cycle":
    case "fill_cycle":
    case "add_issues_to_cycle":
    case "move_issues":
    case "remove_issues_from_cycle": {
      return executeCycleTool(toolName, args, ctx);
    }

    // ── Scratchpad tools (the user's personal task notebook) ────────────
    case "get_scratchpad":
    case "add_scratchpad_tasks":
    case "update_scratchpad_tasks":
    case "edit_scratchpad_text":
    case "set_scratchpad": {
      return executeScratchpadTool(toolName, args, ctx);
    }

    // ── Numo's memory (MIN-915 — the user's own, never a project's) ────
    case "remember":
    case "forget": {
      return executeMemoryTool(toolName, args, ctx);
    }

    // ── Earlier conversations (MIN-956 — the user's own Numo history) ───
    case "search_conversations":
    case "read_conversation": {
      return executeConversationSearchTool(toolName, args, ctx);
    }

    // ── Numo's journal (MIN-927 — the user's own, never a project's) ────
    case "journal_write":
    case "journal_close": {
      return executeJournalTool(toolName, args, ctx);
    }

    // ── Numo's reminders (MIN-923 — the user's own, across projects) ────
    case "list_watches":
    case "cancel_watch":
    case "update_watch": {
      return executeWatchListTool(toolName, args, ctx);
    }

    case "list_conversation_attachments": {
      return { result: await listConversationAttachments(ctx, attachmentOffset(args.offset)), success: true };
    }
    case "read_conversation_attachment": {
      return { result: await readConversationAttachment(ctx, args.attachment_id, attachmentOffset(args.offset), attachmentReadLimit(args.limit)), success: true };
    }
    case "create_file": {
      try {
        const result = await createGeneratedFile(ctx, args);
        // The thread needs the object to serve it; the model, like for the
        // user's own files, only its reference.
        const { storage_path: _path, ...modelResult } = result;
        return { result, modelResult, success: true };
      } catch (error) {
        if (error instanceof GeneratedFileError) return toolError(error.message);
        throw error;
      }
    }
    case "view_image": {
      return { result: await viewDocumentImage(ctx, args.src), success: true };
    }

    default: {
      const unhandled: never = toolName;
      return toolError(`Unknown tool: ${unhandled}`);
    }
  }
}

/** The tools that run inside a resolved, capability-gated project. */
async function executeProjectTool(
  toolName: ProjectScopedToolName,
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
  access: ProjectAccess,
): Promise<ToolExecution> {
  switch (toolName) {
    // ── Read tools (shared with the MCP server — issue-reads.ts) ──────
    case "list_issues": {
      const r = await listIssues(readCtx(ctx, projectId, access), args);
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    }
    case "search_issues": {
      const r = await searchIssues(readCtx(ctx, projectId, access), args);
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    }
    case "get_issue": {
      const r = await getIssue(readCtx(ctx, projectId, access), args);
      if ("error" in r) return toolError(r.error);
      // Plan tasks come out parsed, with the indices append_to_plan's sibling
      // update_plan_tasks addresses — without them the only way to tick a
      // task off would be to resend a whole rewritten plan.
      const parsed = parsePlan(
        typeof r.issue.plan === "string" ? r.issue.plan : null,
      );
      const base = {
        ...r,
        // Each sub-issue (and the duplicate) as a summary: their own
        // descriptions and plans crowded the issue's plan out of the
        // result (MIN-974). get_issue on one of them reads it in full.
        sub_issues: r.sub_issues.map(linkedIssueSummary),
        ...(r.duplicate_of
          ? { duplicate_of: linkedIssueSummary(r.duplicate_of) }
          : {}),
        plan_rev:
          typeof r.issue.updated_at === "string" ? r.issue.updated_at : "",
      };
      if (parsed.tasks.length === 0) return { result: base, success: true };
      return {
        result: {
          ...base,
          ...planTaskIndex(
            parsed,
            getToolResultCharLimit("get_issue") - JSON.stringify(base).length,
          ),
        },
        success: true,
      };
    }
    case "list_members": {
      const r = await listMembers(
        readCtx(ctx, projectId, access),
        access.project.owner_id,
      );
      if ("error" in r) return toolError(r.error);
      // Pending invitations, for cancel_invitation: every one for the owner,
      // the ones they sent for a member (MIN-1105), none for a reader.
      const pending_invitations = access.isOwner
        ? await listPendingInvitations(projectId, ctx.userId)
        : access.canWrite
          ? await listPendingInvitations(projectId, ctx.userId, { invitedBy: ctx.userId })
          : [];
      return {
        result: { ...r, pending_invitations },
        success: true,
      };
    }
    // ── Project statistics (MIN-878 — the General settings' numbers) ──
    case "get_project_stats": {
      const r = await readProjectStats(readCtx(ctx, projectId, access), {
        ownerId: access.project.owner_id,
        timeZone: ctx.timezone,
      });
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    }
    case "get_objective": {
      const objectiveId = typeof args.objective_id === "string" ? args.objective_id.trim() : "";
      if (!UUID_PATTERN.test(objectiveId)) {
        return toolError("objective_id must be an objective UUID from list_objectives.");
      }
      const read = await readObjective(
        ctx.supabase,
        ctx.service,
        {
          projectId,
          projectKey: access.project.key,
          objectiveId,
          actorId: ctx.userId,
          columns: "id, name, description, status, lead_user_id, target_date",
        },
        // The Momentum panel's estimated finish date (MIN-977), from the
        // same server forecast and in the user's zone, so both agree. It is a
        // best-effort extra: a failure leaves the rest of the read.
        (objective) => getObjectiveForecast(ctx.userId, objective.id as string, { timeZone: ctx.timezone || "UTC" })
          .then((value) => value?.forecastDate
            ? {
                estimated_finish_date: value.forecastDate,
                estimated_days: value.forecastDays,
                basis: value.basis,
              }
            : null)
          .catch((error: unknown) => {
            console.error("[numo] objective forecast failed:", (error as Error).message);
            return null;
          }),
      );
      if (!read.ok) {
        return toolError(read.reason === "database_error"
          ? read.message
          : read.reason === "not_found"
            ? "Objective not found in this project."
            : "Unable to read objective comments.");
      }
      return {
        result: {
          objective: read.objective,
          forecast: read.extras,
          comments: read.comments,
          linked_feedback: await listFeedbackForObjective(projectId, objectiveId),
          relations: read.relations,
        },
        success: true,
      };
    }
    case "list_objectives": {
      // RESOURCES come with it, and that's what the tool description says
      // has always promised — she promised it without anything happening
      // send (MIN-275). A lens that carries the page of its spec said so
      // so in the app and nowhere for Numo, who went back to glue a
      // markdown link in a description.
      //
      // Read to the SESSION client, therefore under `pages_select`: a page
      // basket goes back down `page: null`, and the pill remains inert without
      // that we have to take care of the trash (lib/server/resource-select.ts).
      const [{ data, error }, { data: attachmentRows }] = await Promise.all([
        objectiveStore(ctx.supabase)
          .select("id, name, status, lead_user_id, target_date")
          .is("deleted_at", null)
          .eq("project_id", projectId)
          .order("created_at", { ascending: true }),
        ctx.supabase
          .from("attachments")
          .select(
            "id, objective_id, kind, url, page_id, file_name, mime_type, size_bytes, page:pages(id, project_id, title, encrypted_content, encryption_version)",
          )
          .eq("project_id", projectId)
          .not("objective_id", "is", null)
          // An objective resource can be recognized by its null `comment_id`: the
          // thread has some too, and they don't belong to
          // the objective, but to the message.
          .is("comment_id", null)
          .order("created_at", { ascending: true }),
      ]);
      if (error) return toolError(error.message);

      const resourcesByObjective = new Map<
        string,
        Record<string, unknown>[]
      >();
      for (const stored of attachmentRows ?? []) {
        const row = await decodeAttachmentRow("attachments", stored,
          ctx.userId, projectId);
        const id = row.objective_id as string;
        const list = resourcesByObjective.get(id) ?? [];
        list.push(resourceSummary(row));
        resourcesByObjective.set(id, list);
      }

      return {
        result: {
          objectives: (data ?? []).map((objective) => {
            const resources = resourcesByObjective.get(
              objective.id as string,
            );
            return resources ? { ...objective, resources } : objective;
          }),
        },
        success: true,
      };
    }
    case "list_categories": {
      const { data, error } = await categoryStore(ctx.supabase)
        .select("id, name, color")
        .eq("project_id", projectId)
        .order("position", { ascending: true });
      if (error) return toolError(error.message);
      return { result: { categories: data ?? [] }, success: true };
    }
    case "list_integrations": {
      const { data, error } = await ctx.supabase
        .from("integrations")
        // A single literal string: `select` types its columns as READ
        // this text, and a concatenation makes the result opaque.
        .select(
          "id, project_id, name, kind, objective_id, revoked_at, webhook_url, webhook_events, webhook_scope, webhook_last_status, webhook_last_at",
        )
        .eq("project_id", projectId)
        .order("id", { ascending: true });
      if (error) return toolError(error.message);
      return {
        result: {
          integrations: await Promise.all((data ?? []).map(async (row) => ({
            id: row.id,
            name: await decodeIntegrationField(row,"name",row.name),
            kind: row.kind,
            objective_id: row.objective_id,
            revoked_at: row.revoked_at,
            // Without URL there is no webhook: `null` rather than an object to
            // half filled, which would make it look like a webhook is turned off but set.
            webhook: row.webhook_url
              ? {
                  url: await decodeIntegrationField(row,"webhook_url",row.webhook_url),
                  events: row.webhook_events,
                  scope: row.webhook_scope,
                  last_status: normalizeWebhookStatus(
                    row.webhook_last_status,
                  ),
                  last_at: row.webhook_last_at,
                }
              : null,
          }))),
        },
        success: true,
      };
    }

    // ── Write tools ───────────────────────────────────────────────────
    case "create_issue": {
      // Without an explicit status the issue lands in the user's configured
      // Numo default (triage unless changed in Account → Preferences) — the
      // human validation gate for assistant-created issues.
      const status = isStatus(args.status)
        ? args.status
        : (ctx.numoDefaultStatus ?? "triage");
      const result = await createIssueForProject({
        projectId,
        projectName: access.project.name,
        actorId: ctx.userId,
        input: { ...args, status },
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return {
        result: {
          issue: {
            ...result.issue,
            identifier: issueIdentifier(
              access.project.key,
              result.issue.number as number,
            ),
          },
        },
        success: true,
      };
    }

    // Starting a project through conversation (MIN-173): the pasted-brief
    // pass (MIN-172), fed with what Numo framed with the user. It writes
    // nothing: what gets written is what the thread's preview validates,
    // through `/api/projects/[id]/brief/apply`, as from the board.
    case "propose_backlog": {
      // Owner only, like the modal: the owner pays for the call, and it is a
      // batch of issues at once in their project.
      if (!access.isOwner) {
        return toolError(
          "Only the project owner can seed the backlog of this project.",
        );
      }
      const brief = typeof args.brief === "string" ? args.brief.trim() : "";
      if (brief.length < MIN_BRIEF_CHARS) {
        return toolError(
          "The brief is too short to cut up. Frame the project with the user first, then send back everything the conversation established.",
        );
      }
      const proposal = await proposeBacklogFromBrief({
        brief,
        projectName: access.project.name,
        userId: ctx.userId,
        projectId,
      });
      if (!proposal) {
        return toolError(
          "The pass returned nothing usable. Tell the user, and offer to try again.",
        );
      }
      const counts = {
        objectives: proposal.objectives.length,
        issues: proposal.issues.length,
      };
      return {
        // `proposal` is only used on the screen: it is the thread card
        // show, uncheck and send to write.
        result: {
          status: "awaiting_user_review",
          project_id: projectId,
          ...counts,
          proposal,
        },
        modelResult: {
          status: "awaiting_user_review",
          ...counts,
          note: "The proposal is now on the user's screen, where they uncheck, rename and create the issues themselves — your turn ended on this call. NOTHING exists yet: do not create, edit or comment on any of these issues, and do not list them back. Wait for the user to tell you what they created. What they create lands in the BACKLOG (not in triage): the whole point of the on-screen review is that it replaces the triage gate.",
        },
        success: true,
        pause: true,
      };
    }

    case "update_issues":
      return executeUpdateIssues(args, ctx, projectId);

    // ── Pages: the project wiki (MIN-273) ─────────────────────────
    //
    // The same kernel as the MCP and the code agent (lib/server/page-tools.ts):
    // this block only translates Numo's arguments and renders his refusals.
    case "create_page":
      return executeCreatePage(args, ctx, projectId);
    case "create_page_database": {
      const result = await createPageDatabase(args, { projectId, actorId: ctx.userId });
      return result.ok
        ? { result: result.data, success: result.success }
        : toolError(result.message);
    }
    case "list_pages":
    case "search_pages":
    case "get_page":
    case "update_page_database":
    case "list_page_database_views":
    case "update_page_database_views":
    case "update_page":
    case "append_to_page":
    case "edit_page_text":
    case "add_page_comment":
    case "resolve_page_thread":
      return executePageTool(toolName, args, ctx, projectId);

    case "append_to_plan": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);
      const markdown = typeof args.markdown === "string" ? args.markdown : "";
      if (!markdown.trim()) {
        return toolError(
          "markdown must contain the block to add to the plan.",
        );
      }
      const section =
        typeof args.section === "string" && args.section.trim()
          ? args.section.trim()
          : null;
      const field = args.field === "description" ? "description" : "plan";
      const current = await readIssueText(ctx, issueId);
      if ("error" in current) return toolError(current.error);
      const next = appendToPlan(current[field], markdown, section, {
        beforeQuestions: field === "plan",
      });
      if (next === null) {
        return toolError(
          `This ${field} has no "${section}" heading. Read it with get_issue to see its headings, or omit "section" to append at the end.`,
        );
      }
      const cap = field === "plan" ? MAX_PLAN_LENGTH : MAX_DESCRIPTION_LENGTH;
      if (next.length > cap) {
        return toolError(`The ${field} is capped at ${cap} characters.`);
      }
      if (field === "description") {
        const result = await updateIssueFields({
          issueId,
          actorId: ctx.userId,
          input: { description: next },
          viaAssistant: true,
          expectedUpdatedAt: current.updatedAt || undefined,
        });
        if (!result.ok) return libError(result);
        return { result: { field, length: next.length }, success: true };
      }
      return writePlan(
        ctx,
        issueId,
        next,
        undefined,
        current.updatedAt || undefined,
      );
    }

    case "update_plan_tasks": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);
      const raw = Array.isArray(args.tasks) ? args.tasks : null;
      if (!raw || raw.length === 0 || raw.length > 50) {
        return toolError(
          "tasks must be a list of 1 to 50 task-state changes.",
        );
      }
      const changes: { index: number; state: PlanTaskState }[] = [];
      for (const item of raw) {
        const row = item as Record<string, unknown>;
        const index = row.task_index;
        if (
          typeof index !== "number" ||
          !Number.isInteger(index) ||
          index < 0
        ) {
          return toolError("task_index must be a non-negative integer.");
        }
        if (!isPlanTaskState(row.state)) {
          return toolError(
            `Invalid task state "${String(row.state)}" — use pending, in_progress, completed or cancelled.`,
          );
        }
        changes.push({ index, state: row.state });
      }
      const current = await readIssueText(ctx, issueId);
      if ("error" in current) return toolError(current.error);
      const expectedRev =
        typeof args.expected_rev === "string" ? args.expected_rev : "";
      if (!expectedRev || expectedRev !== current.updatedAt) {
        return toolError(
          "The plan changed since get_issue. Read the issue again for fresh plan_tasks and plan_rev, then retry.",
        );
      }
      const parsed = parsePlan(current.plan);
      // All or nothing: a stale index points at another task, so refuse the
      // whole call rather than flip the wrong checkbox.
      const invalid = changes
        .map((c) => c.index)
        .filter((i) => !parsed.tasks[i]);
      if (invalid.length > 0) {
        return toolError(
          `No plan task at index(es) ${[...new Set(invalid)].join(", ")} — this plan has ${parsed.tasks.length} task(s). Call get_issue again for fresh plan_tasks.`,
        );
      }
      let next = current.plan;
      for (const change of changes) {
        next = setTaskState(
          next,
          parsed.tasks[change.index].line,
          change.state,
        );
      }
      return writePlan(
        ctx,
        issueId,
        next,
        changes.length,
        current.updatedAt || undefined,
      );
    }

    case "edit_issue_text": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);
      const field = args.field === "description" ? "description" : "plan";
      if (args.field !== "plan" && args.field !== "description") {
        return toolError('field must be "plan" or "description".');
      }
      const current = await readIssueText(ctx, issueId);
      if ("error" in current) return toolError(current.error);

      const edit = editIssueText({
        field,
        current: current[field],
        edits: numoTextEdits(args),
        tools: NUMO_TEXT_TOOLS,
      });
      if (!edit.ok) return toolError(edit.message);

      // A patched plan starts again with writePlan: same writing, same tasks
      // rendered, so the indexes remain usable immediately afterwards.
      if (field === "plan") {
        if (edit.content.length > MAX_PLAN_LENGTH) {
          return toolError(
            `The plan is capped at ${MAX_PLAN_LENGTH} characters.`,
          );
        }
        return writePlan(
          ctx,
          issueId,
          edit.content,
          undefined,
          current.updatedAt || undefined,
        );
      }
      if (edit.content.length > MAX_DESCRIPTION_LENGTH) {
        return toolError(
          `The description is capped at ${MAX_DESCRIPTION_LENGTH} characters.`,
        );
      }
      const result = await updateIssueFields({
        issueId,
        actorId: ctx.userId,
        input: { description: edit.content },
        viaAssistant: true,
        expectedUpdatedAt: current.updatedAt || undefined,
      });
      if (!result.ok) return libError(result);
      return {
        result: {
          field,
          additions: edit.additions,
          deletions: edit.deletions,
          length: edit.content.length,
        },
        success: true,
      };
    }

    case "set_issue_categories": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);
      const categoryIds = Array.isArray(args.category_ids)
        ? args.category_ids.filter((v): v is string => typeof v === "string")
        : [];
      const result = await setIssueCategories({
        issueId,
        actorId: ctx.userId,
        categoryIds,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { category_ids: result.categoryIds }, success: true };
    }

    // Relationships between tickets — and now across tickets and objectives
    // (MIN-513) — same core as HTTP routes and the MCP tool. BOTH ends are
    // checked in the draft conversation: the heart controls access to the
    // project, not the fact that the target in itself (an inter-project
    // relationship does not exist).
    case "link_issues":
      return executeLinkIssues(args, ctx, projectId);

    case "add_comment": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);
      const body = typeof args.body === "string" ? args.body : "";
      const result = await addCommentToIssue({
        issueId,
        actorId: ctx.userId,
        body,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { comment: result.comment }, success: true };
    }

    case "delete_comment": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const commentId = typeof args.comment_id === "string" ? args.comment_id.trim() : "";
      const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
      if (!scoped.ok) return toolError(scoped.error);
      if (!commentId) return toolError("comment_id is required.");
      const result = await deleteIssueComment({
        commentId,
        actorId: ctx.userId,
        projectId,
        issueId,
      });
      if (!result.ok) return toolError(DELETE_COMMENT_ERRORS[result.error]);
      return {
        result: { deleted: true, comment_id: result.commentId, was_thread_root: result.isThreadRoot },
        success: true,
      };
    }

    case "create_watch":
      return executeCreateWatch(args, ctx, projectId, access);

    case "notify_me":
      return executeNotifyMe(args, ctx, projectId);

    case "add_objective_comment": {
      const objectiveId = typeof args.objective_id === "string" ? args.objective_id.trim() : "";
      const { data: objective } = await objectiveStore(ctx.supabase)
        .select("id")
        .is("deleted_at", null)
        .eq("id", objectiveId)
        .eq("project_id", projectId)
        .maybeSingle();
      if (!objective) return toolError("Objective not found in this project.");
      const result = await addCommentToObjective({
        objectiveId,
        actorId: ctx.userId,
        body: typeof args.body === "string" ? args.body : "",
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { comment: result.comment }, success: true };
    }

    case "embed_image": {
      const attachmentId = typeof args.attachment_id === "string" ? args.attachment_id.trim() : "";
      const resourceId = typeof args.resource_id === "string" ? args.resource_id.trim() : "";
      const alt = typeof args.alt === "string" ? args.alt : null;
      if (!!attachmentId === !!resourceId) {
        return toolError("Send exactly one of attachment_id or resource_id.");
      }
      let embedded;
      try {
        embedded = attachmentId
          ? await embedConversationImage(ctx, attachmentId, projectId, alt)
          : await inlineImageFromResource(ctx.service, { projectId, resourceId, alt });
      } catch (error) {
        return toolError((error as Error).message);
      }
      if (!embedded.ok) return toolError(embedded.message);
      return {
        result: {
          image: embedded.image,
          note: "Put `markdown` on its own line in the text you write next.",
        },
        success: true,
      };
    }

    case "add_resource": {
      const url = typeof args.url === "string" ? args.url.trim() : "";
      const pageId = typeof args.page_id === "string" ? args.page_id.trim() : "";
      const attachmentId = typeof args.attachment_id === "string" ? args.attachment_id.trim() : "";
      const commentId = typeof args.comment_id === "string" ? args.comment_id.trim() : "";
      if ([url, pageId, attachmentId].filter(Boolean).length !== 1) {
        return toolError("Send exactly one of url, page_id or attachment_id.");
      }
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const objectiveId =
        typeof args.objective_id === "string" ? args.objective_id : "";
      if (!!issueId === !!objectiveId) {
        return toolError(
          "Pass issue_id OR objective_id — a resource hangs from one parent.",
        );
      }

      if (issueId) {
        const scoped = await assertIssueInProject(
          ctx.supabase,
          issueId,
          projectId,
        );
        if (!scoped.ok) return toolError(scoped.error);
      } else {
        const { data: objective } = await objectiveStore(ctx.supabase)
          .select("id")
          .is("deleted_at", null)
          .eq("id", objectiveId)
          .eq("project_id", projectId)
          .maybeSingle();
        if (!objective) {
          return toolError("Objective not found in this project.");
        }
      }

      if (commentId) {
        const { data: comment, error } = await commentStore(ctx.supabase, "comments", ctx.userId)
          .select("id,issue_id,objective_id,author_id").eq("id", commentId).maybeSingle();
        if (error || !comment || comment.issue_id !== (issueId || null)
          || comment.objective_id !== (objectiveId || null) || comment.author_id !== ctx.userId) {
          return toolError("Comment not found on this parent or not authored by you.");
        }
      }
      if (attachmentId) {
        const row = await copyConversationAttachment(ctx, attachmentId, {
          projectId, issueId: issueId || null, objectiveId: objectiveId || null,
          commentId: commentId || null, createdBy: ctx.userId,
        });
        return { result: { resource: { id: row.id, kind: "file", file_name: row.file_name,
          mime_type: row.mime_type, size_bytes: row.size_bytes, comment_id: row.comment_id } }, success: true };
      }

      let resource;
      if (pageId) {
        // The title is reread here, not requested from the model: this is the only source
        // that cannot select the wrong page.
        const { data: page } = await ctx.supabase
          .from("pages")
          .select("id, project_id, title, encrypted_content, encryption_version")
          .eq("id", pageId)
          .eq("project_id", projectId)
          .is("deleted_at", null)
          .maybeSingle();
        if (!page) return toolError("Page not found in this project.");
        const clearPage = await decodePageProjection(page, ctx.userId);
        resource = {
          kind: "page" as const,
          page_id: pageId,
          file_name: ((clearPage.title as string) ?? "").trim() || "Page",
        };
      } else {
        try {
          resource = await resolveLinkResource(url);
        } catch (e) {
          if (e instanceof FaviconError) {
            return toolError(
              "That url can't be reached — it must be a public http(s) address.",
            );
          }
          return toolError((e as Error).message);
        }
      }

      try {
        const [row] = await insertAttachments(getServiceClient(), {
          projectId,
          issueId: issueId || null,
          objectiveId: objectiveId || null,
          commentId: commentId || null,
          createdBy: ctx.userId,
          resources: [resource],
        });
        return {
          result: {
            resource: pageId
              ? {
                  id: row.id,
                  kind: "page",
                  page_id: row.page_id,
                  title: row.file_name,
                }
              : {
                  id: row.id,
                  kind: "link",
                  url: row.url,
                  title: row.file_name,
                },
          },
          success: true,
        };
      } catch (e) {
        return toolError((e as Error).message);
      }
    }

    // ── Routines (MIN-185) ──────────────────────────────────────────
    case "create_routine": {
      const result = await createRoutine({
        projectId,
        actorId: ctx.userId,
        trigger: args.trigger,
  prompt: typeof args.prompt === "string" ? args.prompt : "",
        maxSpendPercent:
          typeof args.max_spend_percent === "number"
            ? args.max_spend_percent
            : null,
        frequency: typeof args.frequency === "string" ? args.frequency : undefined,
        hour: typeof args.hour === "number" ? args.hour : undefined,
        minute: typeof args.minute === "number" ? args.minute : undefined,
        weekdays: args.weekdays === undefined ? undefined : numberList(args.weekdays),
        daysOfMonth: args.days_of_month === undefined ? undefined : numberList(args.days_of_month),
        // The browser's time zone is in the context of Numo: if it does not
        // has not passed it, we refuse rather than leaving in UTC.
        timezone: typeof args.timezone === "string" ? args.timezone : "",
      });
      if (!result.ok) return toolError(routineErrorMessage(result));
      return {
        result: { routine: routineForAssistantTool(result.routine) },
        success: true,
      };
    }

    case "list_routines": {
      const rows = (await listRoutinesForUser(ctx.userId)).filter(
        (r) => r.project_id === projectId,
      );
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      const routines = routinesForAssistantTool(rows, routineId);
      if (!routines)
        return toolError("No routine with that id in this project.");
      return {
        result: { routines },
        success: true,
      };
    }

    case "update_routine": {
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      if (!routineId)
        return toolError("routine_id is required (see list_routines).");
      const result = await updateRoutine({
        trigger: args.trigger,          routineId,
        actorId: ctx.userId,
        ...(typeof args.prompt === "string" ? { prompt: args.prompt } : {}),
        ...(typeof args.enabled === "boolean"
          ? { enabled: args.enabled }
          : {}),
        ...(typeof args.max_spend_percent === "number"
          ? { maxSpendPercent: args.max_spend_percent }
          : {}),
        ...(typeof args.frequency === "string"
          ? { frequency: args.frequency }
          : {}),
        ...(typeof args.hour === "number" ? { hour: args.hour } : {}),
        ...(typeof args.minute === "number" ? { minute: args.minute } : {}),
        ...(Array.isArray(args.weekdays)
          ? { weekdays: numberList(args.weekdays) }
          : {}),
        ...(Array.isArray(args.days_of_month)
          ? { daysOfMonth: numberList(args.days_of_month) }
          : {}),
        ...(typeof args.timezone === "string"
          ? { timezone: args.timezone }
          : {}),
      });
      if (!result.ok) return toolError(routineErrorMessage(result));
      return {
        result: { routine: routineForAssistantTool(result.routine) },
        success: true,
      };
    }

    // ── Routine runs (MIN-589) : relire ce que les occurrences ont fait ──
    case "list_routine_runs": {
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      if (!routineId)
        return toolError("routine_id is required (see list_routines).");
      const found = await getRoutineForUser(routineId, ctx.userId);
      if (!found || found.routine.project_id !== projectId)
        return toolError("No routine with that id in this project.");
      const limit =
        typeof args.limit === "number" && Number.isFinite(args.limit)
          ? args.limit
          : 20;
      const runs = (await routineRunSummaries(found.routine, limit))
        // The owner's spend stays the owner's, as in the runs route (MIN-1106).
        .map((run) => (found.isOwner ? run : { ...run, cost_usd: null }));
      return {
        result: {
          routine_id: routineId,
          routine_title: found.routine.title,
          runs,
        },
        success: true,
      };
    }

    case "read_routine_occurrence": {
      const occurrenceId =
        typeof args.occurrence_id === "string" ? args.occurrence_id : "";
      if (!occurrenceId)
        return toolError(
          "occurrence_id is required (see list_routine_runs).",
        );
      // Resolution goes through the occurrence first: its routine id is
      // authoritative, so a single id is enough even when the conversation
      // does not carry the routine anymore.
      const { data: occurrenceRow, error: occurrenceError } = await ctx.service
        .from("numo_routine_occurrences")
        .select("*")
        .eq("id", occurrenceId)
        .maybeSingle();
      if (occurrenceError) return toolError(occurrenceError.message);
      if (!occurrenceRow)
        return toolError(
          "No occurrence with that id. Use list_routine_runs on the routine first.",
        );
      const occurrence = occurrenceRow as NumoRoutineOccurrence;
      const found = await getRoutineForUser(occurrence.routine_id, ctx.userId);
      if (!found || found.routine.project_id !== projectId)
        return toolError("No occurrence with that id in this project.");
      const detail = await routineOccurrenceDetail({
        routine: found.routine,
        occurrence,
        readClient: ctx.supabase,
        viewerId: ctx.userId,
      });
      return {
        result: {
          occurrence: detail.occurrence,
          transcript: detail.transcript,
          ...(detail.transcript_note
            ? { transcript_note: detail.transcript_note }
            : {}),
        },
        success: true,
      };
    }

    case "list_pull_requests": {
      // MIN-1004: finds a PR the user names from any page, attached or not.
      return await listProjectPullRequests(
        { projectId, userId: ctx.userId, supabase: ctx.supabase },
        args,
      );
    }

    case "read_pull_request": {
      // Resolution shared with the PR write tools (MIN-550): the row from
      // `pull_requests` (source of truth since MIN-143), then the project's
      // repo target.
      const resolved = await resolvePullRequest(
        {
          projectId,
          userId: ctx.userId,
          model: ctx.model ?? "",
          locale: ctx.locale,
          supabase: ctx.supabase,
        },
        args,
      );
      if ("error" in resolved) return toolError(resolved.error);
      const { forge, target, number: prNumber, row } = resolved;
      const read = await readPullRequestFromForge(forge, target, prNumber, { conversation: true });
      const pr = read.pullRequest;

      // Conversation comments: at most 30, of 2,000 characters each.
      const MAX_CONVERSATION_COMMENTS = 30;
      const MAX_COMMENT_BODY_CHARS = 2_000;
      return {
        result: {
          // minddy's id of the pull request: what its mention carries
          // (`[@#12](mention:pull_request/<id>)`, MIN-872).
          ...(row ? { id: row.id } : {}),
          number: pr.number,
          url: pr.url,
          state: pullRequestState(pr),
          title: pr.title,
          body: pr.body,
          head: pr.head,
          base: pr.base,
          draft: !!pr.draft,
          checks: read.checks
            ? {
                state: read.checks.state,
                passing: read.checks.passing,
                total: read.checks.total,
                failing: read.checks.checks
                  .filter((c) => c.state === "failure")
                  .map((c) => ({ name: c.name, url: c.url })),
              }
            : null,
          files: read.files.map(pullRequestFileView),
          files_truncated: read.filesTruncated,
          review_comments: read.threads.map((thread) => reviewThreadView(thread, { withUrl: false })),
          // The conversation thread, most recent last: the same slice the PR
          // page renders. `id` is what edit_own_pull_request_comment targets.
          conversation_comments: read.conversation
            .slice(-MAX_CONVERSATION_COMMENTS)
            .map((c) => ({
              id: c.id,
              author: c.user?.login ?? null,
              body:
                c.body && c.body.length > MAX_COMMENT_BODY_CHARS
                  ? c.body.slice(0, MAX_COMMENT_BODY_CHARS) +
                    "\n… (comment truncated)"
                  : c.body,
              created_at: c.created_at,
            })),
        },
        success: true,
      };
    }

    /**
     * Reattach to the hand an orphaned PR (MIN-163bis). The rule and
     * its refusals live in `linkPullRequestToIssue`, shared with the app and
     * the MCP; here, we only do gatekeeping and translation.
     */
    case "link_pull_request": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(
        ctx.supabase,
        issueId,
        projectId,
      );
      if (!scoped.ok) return toolError(scoped.error);

      const found = await resolveProjectPullRequest({
        projectId,
        ref: args.pull_request as string | number | undefined,
        userId: ctx.userId,
      });
      if ("error" in found) {
        return toolError(
          found.error === "invalid_ref"
            ? "pull_request must be a pull request number (42, '#42', '!42') or its URL on the forge."
            : found.error === "no_repository"
              ? "This project has no linked repository."
              : found.error === "outside_repo"
                ? "This pull request belongs to another repository than the one linked to this project."
                : "No pull request with that number in the repository linked to this project.",
        );
      }

      const result = await linkPullRequestToIssue({
        pr: found.pr,
        issue: { id: issueId, projectId },
        actorId: ctx.userId,
      });
      if (!result.ok) return toolError(PR_LINK_REFUSALS[result.code]);

      return {
        result: {
          linked: true,
          already: result.already,
          pull_request: {
            number: found.pr.number,
            url: found.pr.url,
            state: found.pr.state,
            title: found.pr.title,
          },
          issue_id: issueId,
          issue_status: result.status,
        },
        success: true,
      };
    }

    /**
     * Manual commit links (MIN-1069). The rule and its refusals live in
     * `commit-link.ts`, shared with the app and the MCP.
     */
    case "link_commit":
    case "unlink_commit": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
      if (!scoped.ok) return toolError(scoped.error);
      const issue = { id: issueId, projectId };
      const origin = { viaAssistant: true };
      const refusal = (code: keyof typeof COMMIT_REFUSAL_MESSAGES, pr?: { number: number }) =>
        toolError(pr && code === "commit_in_pull_request"
          ? `${COMMIT_REFUSAL_MESSAGES[code]} (pull request #${pr.number})`
          : COMMIT_REFUSAL_MESSAGES[code]);
      try {
        if (toolName === "unlink_commit") {
          const result = await unlinkCommitFromIssue({
            issue, ref: args.commit, actorId: ctx.userId, origin,
          });
          if (!result.ok) return refusal(result.code, result.pullRequest);
          return { result: { unlinked: true, sha: result.sha, issue_id: issueId }, success: true };
        }
        const result = await linkCommitToIssue({
          issue, ref: args.commit, closes: args.closes === true, actorId: ctx.userId, origin,
        });
        if (!result.ok) return refusal(result.code, result.pullRequest);
        return {
          result: {
            linked: true,
            already: result.already,
            commit: {
              sha: result.commit.sha,
              title: result.commit.title,
              url: result.commit.url,
              on_default_branch: result.commit.onDefaultBranch,
              closes: result.commit.closes,
            },
            issue_id: issueId,
            issue_status: result.status,
          },
          success: true,
        };
      } catch {
        return toolError("Could not reach the repository to read that commit. Try again later.");
      }
    }

    /**
     * PR management without touching the code (MIN-550): merge, rename /
     * re-describe, comment, edit a comment Numo posted itself, resolve
     * review conversations. The rules and the forge plumbing live in
     * `pull-request-writes.ts`, shared with `read_pull_request` above; here
     * we only gatekeep the identity of the call and relay.
     */
    case "merge_pull_request":
    case "update_pull_request":
    case "post_pull_request_comment":
    case "edit_own_pull_request_comment":
    case "resolve_pull_request_threads": {
      return await executePullRequestWriteTool(
        {
          projectId,
          userId: ctx.userId,
          model: ctx.model ?? "Numo",
          locale: ctx.locale,
          supabase: ctx.supabase,
        },
        toolName as PullRequestWriteToolName,
        args,
      );
    }

    case "create_objective": {
      const result = await createObjective({
        projectId,
        actorId: ctx.userId,
        input: args,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { objective: result.objective }, success: true };
    }

    case "update_objective": {
      const objectiveId =
        typeof args.objective_id === "string" ? args.objective_id : "";
      if (!objectiveId) return toolError("objective_id is required.");
      const {
        description_edits: rawEdits,
        description_append: rawAppend,
        ...input
      } = args;
      // An empty or null list is no edit at all, not a refused one.
      const descriptionEdits =
        Array.isArray(rawEdits) && rawEdits.length > 0 ? rawEdits : null;
      const descriptionAppend =
        typeof rawAppend === "string" && rawAppend.trim() ? rawAppend : undefined;
      const patches = Boolean(descriptionEdits || descriptionAppend);
      if (patches && args.description !== undefined) {
        return toolError(
          "Pass either description (the whole text) or description_edits / description_append, not both.",
        );
      }
      // Edits match the text people see: fold pending live typing in first.
      if (patches) {
        await materializePendingDescription("objective", objectiveId, projectId);
      }
      // Scope check: the objective must belong to the project in scope.
      // The description is only read (and decrypted) when it is patched.
      const { data: obj } = await objectiveStore(ctx.supabase)
        .select(patches ? "id, description, updated_at" : "id")
        .is("deleted_at", null)
        .eq("id", objectiveId)
        .eq("project_id", projectId)
        .maybeSingle();
      if (!obj) return toolError("Objective not found in this project.");
      if (patches) {
        const edit = patchObjectiveDescription(
          (obj.description as string | null) ?? "",
          { edits: numoTextEditList(descriptionEdits), append: descriptionAppend },
          { read: "get_objective", replaceWhole: "update_objective { description }" },
        );
        if (!edit.ok) return toolError(edit.message);
        input.description = edit.content;
      }
      const result = await updateObjective({
        objectiveId,
        actorId: ctx.userId,
        input,
        expectedUpdatedAt: patches ? (obj.updated_at as string) : null,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { objective: result.objective }, success: true };
    }

    case "create_category": {
      const result = await createCategory({
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok) return libError(result);
      return { result: { category: result.category }, success: true };
    }

    case "triage_decision": {
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      const decision = args.decision;
      if (
        decision !== "accept" &&
        decision !== "decline" &&
        decision !== "duplicate"
      ) {
        return toolError("decision must be accept, decline, or duplicate.");
      }
      const { data: issue } = await issueStore(ctx.supabase).select("id, status, updated_at")
        .is("deleted_at", null)
        .eq("id", issueId)
        .eq("project_id", projectId)
        .maybeSingle();
      if (!issue) return toolError("Issue not found in this project.");
      if (issue.status !== "triage") {
        return toolError(
          `This issue is not in triage (current status: ${issue.status}).`,
        );
      }
      if (
        decision === "duplicate" &&
        typeof args.duplicate_of_id !== "string"
      ) {
        return toolError(
          "duplicate_of_id is required for decision='duplicate'.",
        );
      }

      const input: Record<string, unknown> =
        decision === "accept"
          ? { status: "backlog" }
          : decision === "decline"
            ? { status: "canceled" }
            : { status: "duplicate", duplicate_of_id: args.duplicate_of_id };
      // The status check above is only a read: the write is a CAS on that
      // snapshot, so a member's concurrent triage decision is not overwritten.
      // It runs BEFORE the comment, so a lost decision posts no explanation.
      const result = await updateIssueFields({
        issueId,
        actorId: ctx.userId,
        input,
        viaAssistant: true,
        expectedUpdatedAt: issue.updated_at as string,
      });
      if (!result.ok) return libError(result);

      if (typeof args.comment === "string" && args.comment.trim()) {
        const commented = await addCommentToIssue({
          issueId,
          actorId: ctx.userId,
          body: args.comment,
          viaAssistant: true,
        });
        if (!commented.ok) {
          const failure = libError(commented).result as { error: string };
          return toolError(
            `The status changed to ${String(input.status)}, but the comment was not posted: ${failure.error}`,
          );
        }
      }
      return {
        result: { decision, issue_id: issueId, status: input.status },
        success: true,
      };
    }

    // ── Feedback board ────────────────────────────────────────────────
    // Feedback is RLS deny-all → reads/writes go through the service-client
    // cores. The post is always re-scoped to the project in scope; the
    // feedback comment mode's current post is the default target.

    // The board's SETUP (public URL, SSO), as opposed to the
    // posts on it — what Numo needs to hand the user a working "Feedback"
    // button for their own app. Absolute URLs: the code goes elsewhere.
    case "get_feedback_board": {
      const board = await getFeedbackBoardConfig(projectId, SITE_URL);
      // The board token is a capability link readers do not receive.
      return {
        result: {
          board: access.canWrite
            ? board
            : { ...board, token: null, public_url: null },
        },
        success: true,
      };
    }

    case "configure_feedback_board": {
      if (!access.isOwner) return settingsError("ownerOnly");
      const result = await configureFeedbackBoard({
        projectId,
        actorId: ctx.userId,
        enabled: typeof args.enabled === "boolean" ? args.enabled : undefined,
        generateSso: args.generate_sso_secret === true,
        showCategories:
          typeof args.show_categories === "boolean"
            ? args.show_categories
            : undefined,
        showViews:
          typeof args.show_views === "boolean" ? args.show_views : undefined,
        allowComments:
          typeof args.allow_comments === "boolean"
            ? args.allow_comments
            : undefined,
        visibleViewIds: Array.isArray(args.visible_view_ids)
          ? args.visible_view_ids.filter(
              (v): v is string => typeof v === "string",
            )
          : undefined,
        showPages:
          typeof args.show_pages === "boolean" ? args.show_pages : undefined,
        visiblePageIds: Array.isArray(args.visible_page_ids)
          ? args.visible_page_ids.filter(
              (v): v is string => typeof v === "string",
            )
          : undefined,
        origin: SITE_URL,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          board: result.config,
          // Only present when asked for. A credential: the SCREEN surfaces it
          // once (MIN-343) — it never enters the conversation history.
          ...(result.sso_secret ? { sso_secret: result.sso_secret } : {}),
        },
        secrets: result.sso_secret ? [result.sso_secret] : undefined,
        success: true,
      };
    }

    case "list_feedback": {
      // Filter on the query side, not on the window of 500 returned: this one
      // is ordered by votes, therefore a status which does not collect any (spam,
      // declined) falls outside the ceiling and the list wrongly returns empty.
      const statuses = Array.isArray(args.status)
        ? args.status.filter(isFeedbackPostStatus)
        : undefined;
      const posts = await listTeamFeedback(projectId, { statuses,
        objectiveId: typeof args.objective_id === "string" || args.objective_id === null ? args.objective_id : undefined });
      const limit =
        typeof args.limit === "number"
          ? Math.min(Math.max(1, args.limit), 200)
          : 50;
      const rows = posts.slice(0, limit).map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        vote_count: p.vote_count,
        is_public: p.is_public,
        source: p.source,
        objective_id: p.objective_id,
        linked_issue_id: p.issue_id,
      }));
      return { result: { feedback: rows }, success: true };
    }

    case "get_feedback": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const detail = await getTeamFeedbackDetail(projectId, postId);
      if (!detail)
        return toolError("Feedback post not found in this project.");
      const { data: comments, error: commentsError } = await commentStore(ctx.service, "comments", ctx.userId)
        .select(
          "author_id, via_assistant, body, created_at, visibility, feedback_users!feedback_user_id (id, name, email, pseudonym)",
        )
        .eq("feedback_post_id", postId)
        .order("created_at", { ascending: true });
      if (commentsError) return toolError("Unable to read feedback comments.");
      // Resolve author display names (never surface raw uuids to the model).
      const commentAuthorIds = [
        ...new Set(
          (comments ?? [])
            .map((c) => c.author_id as string | null)
            .filter((v): v is string => !!v),
        ),
      ];
      const commentUsers = await fetchAuthUsersById(
        ctx.service,
        commentAuthorIds,
      );
      return {
        result: {
          feedback: {
            id: detail.id,
            title: detail.title,
            body: detail.body,
            objective_id: detail.objective_id,
            submitted_title: detail.submitted_title,
            submitted_body: detail.submitted_body,
            status: detail.status,
            vote_count: detail.vote_count,
            is_public: detail.is_public,
            source: detail.source,
            author: detail.author
              ? { name: detail.author.name, email: detail.author.email }
              : null,
            linked_issue: detail.issue
              ? {
                  id: detail.issue.id,
                  identifier: issueIdentifier(
                    access.project.key,
                    detail.issue.number,
                  ),
                  status: detail.issue.status,
                }
              : null,
            comments: (comments ?? []).map((c) => {
              // A public comment written by a VISITOR of the board: Numo
              // works for the team, so he sees it named, like her.
              const visitor = c.feedback_users as unknown as {
                name: string | null;
                email: string | null;
                pseudonym: string;
              } | null;
              return {
                author: visitor
                  ? visitor.name?.trim() ||
                    visitor.email?.trim() ||
                    visitor.pseudonym
                  : c.via_assistant
                    ? "Numo"
                    : displayName(
                        toNamed(
                          c.author_id
                            ? commentUsers.get(c.author_id as string)
                            : null,
                        ),
                        "User",
                      ),
                visibility: (c.visibility as string) ?? "internal",
                body: c.body,
                created_at: c.created_at,
              };
            }),
          },
        },
        success: true,
      };
    }

    case "promote_feedback_to_issue": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await promoteFeedbackPost({
        postId,
        actorId: ctx.userId,
        projectName: access.project.name,
      });
      if (!result.ok) return libError(result);
      return {
        result: {
          issue: {
            ...result.issue,
            identifier: issueIdentifier(
              access.project.key,
              result.issue.number as number,
            ),
          },
        },
        success: true,
      };
    }

    case "link_feedback_to_objective": {
      const postId = typeof args.feedback_post_id === "string" ? args.feedback_post_id : ctx.feedbackPostId;
      if (!postId) return toolError("feedback_post_id is required.");
      if (!await getTeamFeedbackDetail(projectId, postId)) return toolError("Feedback post not found in this project.");
      const result = await updateFeedbackPostFields({ postId, actorId: ctx.userId,
        input: { objective_id: args.objective_id }, viaAssistant: true });
      if (!result.ok) return toolError(result.errorKey);
      return { result: { feedback_post_id: postId, objective_id: result.post.objective_id }, success: true };
    }
    case "update_integration_objective": {
      if (!access.isOwner) return settingsError("ownerOnly");
      if (typeof args.integration_id !== "string") return toolError("integration_id is required.");
      const result = await updateIntegrationObjective({ projectId, integrationId: args.integration_id, objectiveId: args.objective_id });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { integration: result.integration }, success: true };
    }
    case "link_feedback_to_issue": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
      if (!issueId) return toolError("issue_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await linkFeedbackIssue({
        postId,
        issueId,
        actorId: ctx.userId,
      });
      if (!result.ok) return libError(result);
      return {
        result: { linked: true, feedback_post_id: postId, issue_id: issueId },
        success: true,
      };
    }

    case "unlink_feedback": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const ok = await unlinkFeedbackIssue(postId, ctx.userId);
      if (!ok) return toolError("Could not unlink the feedback post.");
      return {
        result: { unlinked: true, feedback_post_id: postId },
        success: true,
      };
    }

    case "add_feedback_comment": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      if (typeof args.body !== "string")
        return toolError("body must be a string.");
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      const result = await addCommentToFeedbackPost({
        postId,
        actorId: ctx.userId,
        body: args.body,
        visibility: "internal",
        viaAssistant: true,
      });
      if (!result.ok) return toolError(result.errorKey ?? "databaseError");
      return {
        result: { feedback_post_id: postId, comment: result.comment },
        success: true,
      };
    }

    case "respond_to_feedback": {
      const postId =
        (typeof args.feedback_post_id === "string" &&
          args.feedback_post_id) ||
        ctx.feedbackPostId ||
        "";
      if (!postId) return toolError("feedback_post_id is required.");
      if (typeof args.response !== "string") {
        return toolError("response must be a string.");
      }
      const scoped = await getProjectFeedbackPost(projectId, postId);
      if (!scoped)
        return toolError("Feedback post not found in this project.");
      // The team response is a PUBLIC comment from the feedback thread
      // (MIN-196), plus a return field. Signed “Team <project>” on the
      // board — never in the name of who wrote it, including Numo.
      const result = await addCommentToFeedbackPost({
        postId,
        actorId: ctx.userId,
        body: args.response,
        visibility: "public",
        viaAssistant: true,
      });
      if (!result.ok) return toolError(result.errorKey ?? "databaseError");
      return {
        result: { feedback_post_id: postId, comment: result.comment },
        success: true,
      };
    }

    // ── Project settings (owner-gated inside the cores) ───────────────
    case "update_project": {
      const result = await updateProjectSettings({
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          project: {
            id: result.project.id,
            name: result.project.name,
            key: result.project.key,
            color: result.project.color,
            smart_assign_enabled: result.project.smart_assign_enabled,
            smart_assign_from_status: smartAssignFromStatusOf(result.project),
            smart_assign_rules: result.project.smart_assign_rules,
            smart_triage_mode: result.project.smart_triage_mode,
            feedback_review_enabled: result.project.feedback_review_enabled,
            feedback_review_skip_over_budget:
              result.project.feedback_review_skip_over_budget,
            feedback_translate_enabled: result.project.feedback_translate_enabled,
            feedback_team_language: result.project.feedback_team_language,
            feedback_no_translate_languages:
              result.project.feedback_no_translate_languages,
            ai_language: result.project.ai_language ?? null,
            // Present when this call changed them: the map as it now is.
            ...(result.project.ai_instructions
              ? { ai_instructions: result.project.ai_instructions }
              : {}),
          },
        },
        success: true,
      };
    }

    case "invite_member": {
      const result = await inviteMember({
        projectId,
        actorId: ctx.userId,
        email: args.email,
        role: args.role ?? "member",
        // A member always comments: the option only exists for a reader.
        canComment: args.role === "reader" && args.can_comment === true,
        locale: resolveApplicationLocale(ctx.locale),
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          invitation: {
            id: result.invitation.id,
            email: result.invitation.invited_email,
            role: result.invitation.role,
            can_comment: result.invitation.can_comment,
          },
        },
        success: true,
      };
    }

    case "remove_member": {
      const userId = typeof args.user_id === "string" ? args.user_id : "";
      if (!userId) return toolError("user_id is required.");
      const result = await removeMember({
        projectId,
        actorId: ctx.userId,
        userId,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { removed: userId }, success: true };
    }

    case "update_member_role": {
      const userId = typeof args.user_id === "string" ? args.user_id.trim() : "";
      const invitationId =
        typeof args.invitation_id === "string" ? args.invitation_id.trim() : "";
      if (!userId === !invitationId) {
        return toolError("Pass exactly one of user_id (a member) or invitation_id (a pending invitation).");
      }
      if (userId) {
        const result = await updateMemberRole({
          projectId,
          actorId: ctx.userId,
          userId,
          role: args.role,
          canComment: args.role === "reader" ? args.can_comment : false,
        });
        if (!result.ok) return settingsError(result.errorKey);
        return {
          result: {
            member: { user_id: userId, role: result.role, can_comment: result.canComment },
            unassigned_issues: result.unassigned,
          },
          success: true,
        };
      }
      const result = await updateInvitationRole({
        projectId,
        actorId: ctx.userId,
        invitationId,
        role: args.role,
        canComment: args.role === "reader" && args.can_comment === true,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          invitation: { id: invitationId, role: result.role, can_comment: result.canComment },
        },
        success: true,
      };
    }

    case "cancel_invitation": {
      const invitationId =
        typeof args.invitation_id === "string" ? args.invitation_id : "";
      if (!invitationId) return toolError("invitation_id is required.");
      const result = await cancelInvitation({
        projectId,
        actorId: ctx.userId,
        invitationId,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { cancelled: invitationId }, success: true };
    }

    case "update_category": {
      const categoryId =
        typeof args.category_id === "string" ? args.category_id : "";
      if (!categoryId) return toolError("category_id is required.");
      const result = await updateCategory({
        categoryId,
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok)
        return settingsError(result.errorKey ?? "databaseError");
      return { result: { category: result.category }, success: true };
    }

    case "reorder_categories": {
      const result = await reorderCategories({
        projectId,
        actorId: ctx.userId,
        categoryIds: args.category_ids,
      });
      if (!result.ok) {
        return result.errorKey === "invalidRequest"
          ? toolError("category_ids must be a non-empty list of distinct category ids from list_categories.")
          : settingsError(result.errorKey ?? "databaseError");
      }
      return {
        result: {
          categories: result.categories.map(({ id, name, color }) => ({ id, name, color })),
        },
        success: true,
      };
    }

    // ── Integrations (owner-gated) ────────────────────────────────────
    case "create_integration": {
      if (!access.isOwner) return settingsError("ownerOnly");
      // 'issues' | 'feedback' — validated on the core side, default 'issues'.
      const kind = isIntegrationKind(args.kind) ? args.kind : "issues";
      const result = await createIntegration({
        projectId,
        actorId: ctx.userId,
        name: args.name,
        kind,
        objectiveId: args.objective_id,
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          integration: {
            id: result.integration.id,
            name: result.integration.name,
            kind: result.integration.kind,
            objective_id: result.integration.objective_id,
          },
          // The plaintext key is returned ONCE, to the SCREEN (MIN-343): the
          // browser gets it live, the history never does.
          key: result.key,
          // …and a key is useless without the format that goes with it.
          usage: integrationUsage(kind, SITE_URL),
        },
        secrets: [result.key],
        success: true,
      };
    }

    case "update_integration_webhook": {
      if (!access.isOwner) return settingsError("ownerOnly");
      const integrationId =
        typeof args.integration_id === "string" ? args.integration_id : "";
      if (!integrationId) return toolError("integration_id is required.");
      const result = await updateIntegrationWebhook({
        projectId,
        integrationId,
        input: args,
        actor: "agent",
      });
      if (!result.ok) return settingsError(result.errorKey);
      return {
        result: {
          integration: {
            id: result.integration.id,
            name: result.integration.name,
            webhook_url: result.integration.webhook_url,
            webhook_events: result.integration.webhook_events,
            webhook_scope: result.integration.webhook_scope,
          },
          // The receiver remains to be written, and nothing about his contract can be guessed
          // (the HMAC key is not the API key). Turn off the webhook,
          // on the other hand, don't ask for anything anymore: no contract to relay.
          ...(result.integration.webhook_url
            ? { contract: integrationWebhookDoc() }
            : {}),
        },
        success: true,
      };
    }

    case "revoke_integration": {
      if (!access.isOwner) return settingsError("ownerOnly");
      const integrationId =
        typeof args.integration_id === "string" ? args.integration_id : "";
      if (!integrationId) return toolError("integration_id is required.");
      const result = await revokeIntegration({ projectId, integrationId });
      if (!result.ok) return settingsError(result.errorKey);
      return { result: { revoked: integrationId }, success: true };
    }

    default: {
      const unhandled: never = toolName;
      return toolError(`Unknown tool: ${unhandled}`);
    }
  }
}

// ── Cycles (MIN-32) ─────────────────────────────────────────────────────
// The cycle is the requesting user's own, cross-project — no project scope.
// Reads/writes go through the lib/server/cycles.ts cores (service client);
// add/remove reuse updateIssueFields so the assignment side-effect, activity
// events and the SQL invariant apply exactly like the UI path.

function parseFillWeights(args: Record<string, unknown>): FillWeights {
  const num = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? v : undefined;
  const boostMap = (
    v: unknown,
    idKey: string,
  ): Record<string, number> | undefined => {
    if (!Array.isArray(v)) return undefined;
    const out: Record<string, number> = {};
    for (const item of v) {
      const row = item as Record<string, unknown>;
      const id = row?.[idKey];
      const weight = num(row?.weight);
      if (typeof id === "string" && id && weight !== undefined)
        out[id] = weight;
    }
    return Object.keys(out).length ? out : undefined;
  };
  const keywordBoost = Array.isArray(args.keyword_boosts)
    ? (args.keyword_boosts as Record<string, unknown>[])
        .map((row) => ({
          keyword: typeof row?.keyword === "string" ? row.keyword : "",
          weight: num(row?.weight) ?? 0,
        }))
        .filter((k) => k.keyword && k.weight)
    : undefined;
  return {
    priority: num(args.priority_weight),
    unblocked: num(args.unblocked_weight),
    small: num(args.small_first_weight),
    projectBoost: boostMap(args.project_boosts, "project_id"),
    categoryBoost: boostMap(args.category_boosts, "category_id"),
    keywordBoost: keywordBoost?.length ? keywordBoost : undefined,
  };
}

function parseIssueIds(args: Record<string, unknown>): string[] | null {
  const raw = args.issue_ids;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) return null;
  const ids = raw.filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
  return ids.length === raw.length ? ids : null;
}

// ── Trash (MIN-133) ────────────────────────────────────────────────────
// All three tools delegate to lib/server/trash.ts, which carries ITS checks
// access (client service, RLS bypassed): a project member deletes and
// restores its content, a project only responds to its owner. Nothing to
// check here, so — like the routes to /api/me/trash.
//
// The definitive purge is deliberately NOT exposed: it does not catch up,
// and night scanning does it anyway after 30 days. That
// Numo can make remains reversible.

/** Readable message for Numo — cores render i18n keys, not sentences. */
const TRASH_ERROR_MESSAGES: Record<string, string> = {
  issueNotFound: "Issue not found, or not in a project you can access.",
  objectiveNotFound: "Objective not found, or not in a project you can access.",
  feedbackNotFound:
    "Feedback post not found, or not in a project you can access.",
  routineNotFound: "Routine not found, or not in a project you can access.",
  projectNotFound: "Project not found, or not accessible.",
  ownerOnly:
    "Only the project's owner can trash or restore a project or a routine.",
  readOnlyProject: READ_ONLY_PROJECT_MESSAGE,
  projectKeyAlreadyUsed:
    "Its key is now used by another project — restoring it would collide. Rename that other project's key first.",
  projectLimitReached:
    "Restoring it would exceed the projects the user's plan allows. Tell the user; they can upgrade or trash another project.",
  issueLimitReached:
    "Restoring it would exceed the issues this project's plan allows. Tell the user; the owner can upgrade.",
  databaseError: "A database error occurred.",
};

async function executeTrashTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (toolName === "list_trash") {
    // Scoped by the user's own projects, not by the client: a background turn
    // runs with the service client, which RLS does not narrow (MIN-1106).
    const items = await listTrashForUser(ctx.userId);
    const type =
      typeof args.type === "string" && isTrashType(args.type)
        ? args.type
        : null;
    const limit =
      typeof args.limit === "number"
        ? Math.min(Math.max(1, args.limit), 200)
        : 50;
    const rows = items
      .filter((i) => !type || i.type === type)
      .slice(0, limit)
      .map((i) => ({
        type: i.type,
        id: i.id,
        title: i.title,
        identifier: i.identifier,
        project_name: i.project_name,
        deleted_at: i.deleted_at,
        deleted_by: i.deleted_by?.full_name ?? null,
      }));
    return {
      result: { items: rows, retention_days: TRASH_RETENTION_DAYS },
      success: true,
    };
  }

  const type =
    typeof args.type === "string" && isTrashType(args.type) ? args.type : null;
  const id = typeof args.id === "string" ? args.id.trim() : "";
  if (!type || !id) {
    return toolError(
      `Pass both type (${TRASH_TYPES.join(", ")}) and the item's id.`,
    );
  }

  // `kind: "agent"` (MIN-278): the gesture runs under the id of the account that has it
  // allowed, but it was Numo who did it. Without this word, the activity of a page
  // basketed by the agent would name the human — the false attribution that the
  // identity rule prohibited, and which page writing already avoids.
  const result =
    toolName === "move_to_trash"
      ? await softDeleteItem(type, id, ctx.userId, "agent")
      : await restoreItem(type, id, ctx.userId, "agent");
  if (!result.ok) {
    return toolError(TRASH_ERROR_MESSAGES[result.errorKey] ?? result.errorKey);
  }
  return {
    result:
      toolName === "move_to_trash"
        ? { trashed: true, type, id, retention_days: TRASH_RETENTION_DAYS }
        : { restored: true, type, id },
    success: true,
  };
}

/**
 * Splits cycle-move targets by whether the user may still write in each
 * issue's project (MIN-693): planning a cycle edits the issue, which a reader
 * cannot do. Unknown ids stay in `allowed`, so the core reports them as before.
 */
async function splitWritableIssues(
  ctx: ToolContext,
  issueIds: string[],
): Promise<{ allowed: string[]; denied: string[] }> {
  const { data } = await issueStore(ctx.service).select("id, project_id")
    .in("id", issueIds);
  const projectByIssue = new Map(
    ((data ?? []) as Array<{ id: string; project_id: string }>)
      .map((row) => [row.id, row.project_id]),
  );
  const writable = await writableProjectIds(
    ctx.userId,
    [...new Set(projectByIssue.values())],
  );
  const allowed: string[] = [];
  const denied: string[] = [];
  for (const id of issueIds) {
    const projectId = projectByIssue.get(id);
    if (projectId && !writable.has(projectId)) denied.push(id);
    else allowed.push(id);
  }
  return { allowed, denied };
}

async function executeCycleTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const prefs = await getCyclePrefsForUser(ctx.service, ctx.userId);
  if (!prefs.enabled) {
    return toolError(
      "Cycles are not enabled for this account. The user can enable them in Account → Cycles (or via update_account_settings with cycles_enabled: true).",
    );
  }
  const ensured = await ensureCycles({
    service: ctx.service,
    userId: ctx.userId,
    prefs,
    today: todayInTz(ctx.timezone),
  });
  const current = ensured.current;

  if (toolName === "get_cycle") {
    const which =
      args.which === "next" || args.which === "previous"
        ? args.which
        : "current";
    const r = await getCycleOverview({
      service: ctx.service,
      userId: ctx.userId,
      prefs,
      which,
      today: todayInTz(ctx.timezone),
    });
    if (!r.ok) return toolError(r.error);
    return {
      result: {
        ...r.overview,
        intensity_note:
          "Points are internal — talk to the user in effort sizes or % of capacity.",
      },
      success: true,
    };
  }

  if (!current) return toolError("No current cycle exists yet.");

  if (toolName === "fill_cycle") {
    const { pickedIds, points } = await fillCycleForUser({
      service: ctx.service,
      userId: ctx.userId,
      actorId: ctx.userId,
      cycle: current,
      weights: parseFillWeights(args),
      viaAssistant: true,
    });
    return {
      result: {
        added: pickedIds.length,
        added_ids: pickedIds,
        added_points: points,
        cycle: toCycleInfo(current),
      },
      success: true,
    };
  }

  if (toolName === "move_issues") {
    const requested = parseIssueIds(args);
    if (!requested) return toolError("issue_ids must be 1–50 issue ids.");
    const { allowed: ids, denied } = await splitWritableIssues(ctx, requested);
    if (ids.length === 0) return toolError(READ_ONLY_PROJECT_MESSAGE);
    const targetCycle =
      args.target_cycle === "current" || args.target_cycle === "next"
        ? args.target_cycle
        : null;
    if (!targetCycle) {
      return toolError("target_cycle must be 'current' or 'next'.");
    }
    const move = await moveIssuesBetweenCycles({
      service: ctx.service,
      userId: ctx.userId,
      actorId: ctx.userId,
      prefs,
      timezone: ctx.timezone,
      issueIds: ids,
      targetCycle,
      viaAssistant: true,
    });
    if (!move.ok) return toolError(move.error);
    const result = move.result;
    return {
      result: {
        moved: result.moved_ids.length,
        moved_ids: result.moved_ids,
        unchanged_ids: result.unchanged_ids,
        failed: [
          ...result.failed,
          ...denied.map((issue_id) => ({
            issue_id,
            code: "readOnlyProject",
            error: READ_ONLY_PROJECT_MESSAGE,
          })),
        ],
        source_cycle: toCycleInfo(result.source),
        target_cycle: toCycleInfo(result.target),
        status_changed: false,
        assigned_to_user_id: ctx.userId,
        assignment_changed_ids: result.assignment_changed_ids,
      },
      success:
        result.moved_ids.length + result.unchanged_ids.length > 0,
    };
  }

  if (
    toolName === "add_issues_to_cycle" ||
    toolName === "remove_issues_from_cycle"
  ) {
    const ids = parseIssueIds(args);
    if (!ids) return toolError("issue_ids must be 1–50 issue ids.");
    const removing = toolName === "remove_issues_from_cycle";
    const done: string[] = [];
    const { allowed, denied } = await splitWritableIssues(ctx, ids);
    const failed: { id: string; error: string }[] = denied.map((id) => ({
      id,
      error: READ_ONLY_PROJECT_MESSAGE,
    }));
    for (const issueId of allowed) {
      if (removing) {
        // Only pull issues out of the user's OWN current cycle — never someone
        // else's (project access alone would otherwise allow it).
        const { data: row } = await issueStore(ctx.service).select("cycle_id")
          .is("deleted_at", null)
          .eq("id", issueId)
          .maybeSingle();
        if (!row || row.cycle_id !== current.id) {
          failed.push({
            id: issueId,
            error: "Not in the user's current cycle.",
          });
          continue;
        }
      }
      const r = await updateIssueFields({
        issueId,
        actorId: ctx.userId,
        input: { cycle_id: removing ? null : current.id },
        viaAssistant: true,
      });
      if (r.ok) done.push(issueId);
      else
        failed.push({
          id: issueId,
          error: r.rawMessage ?? r.errorKey ?? "failed",
        });
    }
    return {
      result: removing
        ? { removed: done.length, removed_ids: done, failed }
        : { added: done.length, added_ids: done, failed },
      success: failed.length < ids.length,
    };
  }

  return toolError(`Unknown cycle tool: ${toolName}`);
}

// ── Scratchpad (the personal task notebook) ─────────────────────────────
// Personal and cross-project like the cycle: no project scope, addressed by the
// requesting user alone. Same cores as the MCP tools and /api/me/scratchpad
// (lib/server/scratchpad.ts), so the compare-and-swap on `rev`, the stats ledger
// and the realtime broadcast that refreshes an open editor all apply here too.
// Through the service client: the row is keyed by user_id, and in @Numo comment
// mode the RLS client isn't necessarily bound to the user we act for.

const scratchpadTaskList = (content: string) =>
  parsePlan(content).tasks.map((t) => ({
    index: t.index,
    text: t.text,
    state: t.state,
    // The list is flat: `depth` is the ONLY thing that says a task
    // belongs to the one before (0 = first level, without level limit).
    depth: t.depth,
  }));

const scratchpadSections = (content: string): string[] =>
  splitScratchpadSections(content)
    .map((s) => s.title)
    .filter((title): title is string => title !== null);

/** `expected_rev` when the model passed a usable one, else null (unconditional). */
function parseExpectedRev(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

const STALE_REV = (expected: number, actual: number, indices: boolean) =>
  `The notebook changed since rev ${expected} (it is now at rev ${actual}) — the user edited it meanwhile. Call get_scratchpad again${indices ? " for fresh task indices" : ", reapply your change onto the fresh content"}, then retry.`;

/**
 * PAGE gestures on the Numo side (MIN-273; search from MIN-276).
 *
 * None of the logic is here: the kernel (`lib/server/page-tools.ts`) is that
 * of the MCP and the code agent, markdown projection included. What this
 * function does, and which is not nothing: it names the tools OF THIS SURFACE in
 * refusals (`get_page`, not `minddy_get_page`), otherwise a model which follows the
 * advice of an error message burns a turn on an "Unknown tool .
 */
async function executePageTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const actorId = ctx.userId;
  const pageId = typeof args.page_id === "string" ? args.page_id : "";
  const str = (value: unknown): string | undefined =>
    typeof value === "string" ? value : undefined;

  const render = <T>(result: PageToolResult<T>): ToolExecution =>
    result.ok
      ? { result: result.data, success: true }
      : toolError(result.message);

  if (toolName === "list_pages") {
    const result = await listPagesForAgent({ projectId, actorId });
    return result.ok
      ? {
          result: { count: result.data.pages.length, pages: result.data.pages },
          success: true,
        }
      : toolError(result.message);
  }

  if (toolName === "search_pages") {
    const result = await searchPagesForAgent({
      projectId,
      actorId,
      query: str(args.query) ?? "",
      limit: typeof args.limit === "number" ? args.limit : undefined,
    });
    return result.ok
      ? {
          result: {
            query: result.data.query,
            count: result.data.pages.length,
            pages: result.data.pages,
          },
          success: true,
        }
      : toolError(result.message);
  }

  if (!pageId)
    return toolError("page_id is required (use list_pages to find it).");

  switch (toolName) {
    case "get_page":
      return render(await readPageForAgent({ pageId, projectId, actorId }));
    case "update_page_database":
      return render(await updateDatabaseForAgent({ projectId, pageId, actorId, input: args }));
    case "list_page_database_views":
      return render(await listDatabaseViewsForAgent({ projectId, pageId, actorId }));
    case "update_page_database_views":
      return render(await updateDatabaseViewsForAgent({ projectId, pageId, actorId, input: args,
        locale: ctx.locale }));
    case "update_page":
      return render(
        await updatePageForAgent({
          pageId,
          projectId,
          actorId,
          title: str(args.title),
          icon: "icon" in args ? (str(args.icon) ?? null) : undefined,
          markdown: str(args.markdown),
          version: typeof args.version === "number" ? args.version : undefined,
          parentPageId: "parent_page_id" in args
            ? (str(args.parent_page_id) ?? null)
            : undefined,
        }),
      );
    case "append_to_page":
      return render(
        await appendToPageForAgent({
          pageId,
          projectId,
          actorId,
          markdown: str(args.markdown) ?? "",
        }),
      );
    case "edit_page_text":
      return render(
        await editPageTextForAgent({
          pageId,
          projectId,
          actorId,
          edits: numoTextEdits(args),
          tools: { read: "get_page", replaceWhole: "update_page { markdown }" },
        }),
      );
    case "add_page_comment":
      // Signed Numo (via_assistant), like a comment on an issue: the thread
      // names the agent that wrote, not the account that asked.
      return render(
        await addPageCommentForAgent({
          pageId,
          projectId,
          actorId,
          body: str(args.body) ?? "",
          blockId: str(args.block_id) ?? null,
          parentCommentId: str(args.parent_comment_id) ?? null,
          viaAssistant: true,
        }),
      );
    case "resolve_page_thread": {
      const threadId = str(args.thread_id);
      if (!threadId)
        return toolError("thread_id is required (read the threads with get_page).");
      return render(
        await resolvePageThreadForAgent({
          pageId,
          projectId,
          actorId,
          threadId,
          resolved: typeof args.resolved === "boolean" ? args.resolved : true,
        }),
      );
    }
    default:
      return toolError(`Unknown page tool: ${toolName}`);
  }
}

/**
 * The replacements of edit_issue_text / edit_page_text: old_string →
 * new_string, then those of `edits`. Malformed entries become empty strings,
 * which the edit engine refuses with its usual message.
 */
function numoTextEdits(args: Record<string, unknown>): TextPassageEdit[] {
  return numoTextEditList([args, ...(Array.isArray(args.edits) ? args.edits : [])]);
}

/** A model-supplied list of { old_string, new_string, replace_all } entries. */
function numoTextEditList(list: unknown): TextPassageEdit[] {
  if (!Array.isArray(list)) return [];
  return list.map((entry) => {
    const value =
      entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    return {
      oldString: typeof value.old_string === "string" ? value.old_string : "",
      newString: typeof value.new_string === "string" ? value.new_string : "",
      replaceAll: value.replace_all === true,
    };
  });
}

/**
 * update_issues: one call edits 1–50 issues — every `issue_ids` entry gets the
 * same `fields`, and each `updates` entry its own. Issues are written in
 * parallel (bounded) and independently: a failure is reported, not fatal.
 */
async function executeUpdateIssues(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const asFields = (value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const sharedFields = asFields(args.fields);
  const entries: Array<{ issueId: string; fields: Record<string, unknown> }> = [
    ...new Set(
      Array.isArray(args.issue_ids)
        ? args.issue_ids.filter((v): v is string => typeof v === "string")
        : [],
    ),
  ].map((issueId) => ({ issueId, fields: sharedFields }));
  if (Array.isArray(args.updates)) {
    for (const entry of args.updates) {
      const item = asFields(entry);
      entries.push({
        issueId: typeof item.issue_id === "string" ? item.issue_id : "",
        fields: asFields(item.fields),
      });
    }
  }
  if (entries.length === 0 || entries.length > MAX_BULK_ISSUES) {
    return toolError(
      `Name between 1 and ${MAX_BULK_ISSUES} issues to update across issue_ids and updates.`,
    );
  }
  if (Array.isArray(args.issue_ids) && args.issue_ids.length > 0 &&
    Object.keys(sharedFields).length === 0) {
    return toolError("fields must contain at least one field to change.");
  }

  // The one-level sub-issue trigger reads OTHER rows (the parent's parent, the
  // issue's children): two parent changes written at once could both pass it.
  // A batch that moves issues in the hierarchy runs one at a time.
  const movesParents = entries.some(({ fields }) => "parent_id" in fields);
  const seen = new Set<string>();
  const outcomes = await mapWithConcurrency(
    entries,
    movesParents ? 1 : BULK_WRITE_CONCURRENCY,
    async ({ issueId, fields }): Promise<{ id: string; error: string } | null> => {
      if (Object.keys(fields).length === 0) {
        return { id: issueId, error: "fields must contain at least one field to change." };
      }
      // Two entries for one issue would race each other.
      if (seen.has(issueId)) {
        return { id: issueId, error: "Listed more than once: merge its fields into one entry." };
      }
      seen.add(issueId);
      const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
      if (!scoped.ok) return { id: issueId, error: scoped.error };
      const result = await updateIssueFields({
        issueId,
        actorId: ctx.userId,
        input: fields,
        viaAssistant: true,
      });
      if (result.ok) return null;
      return {
        id: issueId,
        error: result.rawMessage ?? result.errorKey ?? "update failed",
      };
    },
  );
  const failed = outcomes.filter(
    (outcome): outcome is { id: string; error: string } => outcome !== null,
  );
  return {
    result: { updated: entries.length - failed.length, failed },
    success: failed.length === 0,
  };
}

/**
 * link_issues: the relation of the top-level arguments, then those of
 * `links`, written in order (a later entry may undo an earlier one).
 */
async function executeLinkIssues(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const { links: more, ...first } = args;
  if (!Array.isArray(more) || more.length === 0) {
    return linkOneRelation(first, ctx, projectId);
  }
  // The top-level relation is index 0; `links` follow it in order.
  const links = [first, ...more];
  if (links.length > MAX_BULK_ISSUES) {
    return toolError(`One call writes at most ${MAX_BULK_ISSUES} relations.`);
  }
  const results: Array<Record<string, unknown>> = [];
  const failed: Array<{ index: number; error: string }> = [];
  for (const [index, link] of links.entries()) {
    const outcome = await linkOneRelation(
      link && typeof link === "object" ? (link as Record<string, unknown>) : {},
      ctx,
      projectId,
    );
    const result = outcome.result as Record<string, unknown>;
    if (outcome.success) results.push({ index, ...result });
    else failed.push({ index, error: String(result.error ?? "Request failed") });
  }
  return { result: { results, failed }, success: failed.length === 0 };
}

async function linkOneRelation(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const relation = isRelationType(args.relation) ? args.relation : null;
  if (!relation) {
    return toolError(
      `relation must be one of: ${RELATION_TYPE_VALUES.join(", ")}.`,
    );
  }
  const sourceObjectiveId =
    typeof args.source_objective_id === "string"
      ? args.source_objective_id
      : "";
  const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
  const targetObjectiveId =
    typeof args.target_objective_id === "string"
      ? args.target_objective_id
      : "";
  const targetIssueId =
    typeof args.target_issue_id === "string" ? args.target_issue_id : "";

  const sourceKind: RelationEndpointType = sourceObjectiveId
    ? "objective"
    : "issue";
  const targetKind: RelationEndpointType = targetObjectiveId
    ? "objective"
    : "issue";
  const sourceId = sourceObjectiveId || issueId;
  const targetId = targetObjectiveId || targetIssueId;
  if (!sourceId) {
    return toolError(
      "Pass issue_id (or source_objective_id) — the relation needs a source.",
    );
  }
  if (!targetId) {
    return toolError(
      "Pass target_issue_id or target_objective_id — the relation needs a target.",
    );
  }
  if (Boolean(issueId) === Boolean(sourceObjectiveId)) {
    return toolError(
      "Pass exactly one of issue_id / source_objective_id.",
    );
  }
  if (Boolean(targetIssueId) === Boolean(targetObjectiveId)) {
    return toolError(
      "Pass exactly one of target_issue_id / target_objective_id.",
    );
  }
  if (sourceKind === targetKind && sourceId === targetId) {
    return toolError("An entity cannot be related to itself.");
  }
  const scopes = await Promise.all(([
    [sourceId, sourceKind],
    [targetId, targetKind],
  ] as const).map(([id, kind]) =>
    kind === "objective"
      ? assertObjectiveInProject(ctx.supabase, id, projectId)
      : assertIssueInProject(ctx.supabase, id, projectId)));
  for (const scoped of scopes) {
    if (!scoped.ok) return toolError(scoped.error);
  }

  if (args.remove === true) {
    const existing = await findIssueRelation(
      projectId,
      { id: sourceId, type: sourceKind },
      relation,
      { id: targetId, type: targetKind },
    );
    // Idempotent, like the MCP tool: removing what is not there is not
    // not an error, this is already the requested state.
    if (!existing) {
      return { result: { removed: false, relation }, success: true };
    }
    const removed = await removeIssueRelation({
      relationId: existing.id,
      actorId: ctx.userId,
      viaAssistant: true,
    });
    if (!removed.ok) return libError(removed);
    return { result: { removed: true, relation }, success: true };
  }

  const added = await addIssueRelation({
    projectId,
    actorId: ctx.userId,
    sourceId,
    targetId,
    type: relation,
    sourceType: sourceKind,
    targetType: targetKind,
    viaAssistant: true,
  });
  if (!added.ok) return libError(added);
  return { result: { added: true, relation }, success: true };

}

/** The creation has no `page_id`: it leaves the dispatch above. */
async function executeCreatePage(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const parentPageId =
    typeof args.parent_page_id === "string" ? args.parent_page_id : null;
  const createOne = (page: Record<string, unknown>) =>
    createPageForAgent({
      projectId,
      actorId: ctx.userId,
      database: page.database === true,
      title: typeof page.title === "string" ? page.title : "",
      icon: typeof page.icon === "string" ? page.icon : undefined,
      markdown: typeof page.markdown === "string" ? page.markdown : undefined,
      parentPageId,
      // Shape and contents are checked against the database schema by the core.
      values: page.values === undefined || page.values === null
        ? undefined : page.values as Record<string, unknown>,
    });
  if (!Array.isArray(args.pages) || args.pages.length === 0) {
    const result = await createOne(args);
    return result.ok
      ? { result: result.data, success: true }
      : toolError(result.message);
  }
  // The top-level page is index 0; `pages` follow it under the same parent,
  // created in order so siblings sit in the tree in the order given.
  const { pages: more, ...first } = args;
  const pages = [first, ...(more as unknown[])];
  if (pages.length > MAX_BULK_ISSUES) {
    return toolError(`One call creates at most ${MAX_BULK_ISSUES} pages.`);
  }
  const created: Array<Record<string, unknown>> = [];
  const failed: Array<{ index: number; error: string }> = [];
  for (const [index, page] of pages.entries()) {
    const result = await createOne(
      page && typeof page === "object" ? (page as Record<string, unknown>) : {},
    );
    if (result.ok) created.push({ index, ...result.data });
    else failed.push({ index, error: result.message });
  }
  return { result: { pages: created, failed }, success: failed.length === 0 };
}

const CONCURRENT_EDIT =
  "The notebook is being edited right now; call get_scratchpad again and retry.";

async function executeScratchpadTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const db = ctx.service;

  if (toolName === "get_scratchpad") {
    const state = await getScratchpad(db, ctx.userId);
    return {
      result: {
        content: state.content,
        updated_at: state.updated_at,
        rev: state.rev,
        progress: state.progress,
        tasks: scratchpadTaskList(state.content),
        sections: scratchpadSections(state.content),
      },
      success: true,
    };
  }

  if (toolName === "add_scratchpad_tasks") {
    const raw = Array.isArray(args.tasks) ? args.tasks : null;
    if (!raw || raw.length === 0 || raw.length > 50) {
      return toolError("tasks must be a list of 1 to 50 tasks.");
    }
    const tasks: NewTask[] = [];
    for (const item of raw) {
      const row = item as Record<string, unknown>;
      const text = typeof row.text === "string" ? row.text.trim() : "";
      if (!text) return toolError("Every task needs a non-empty text.");
      const state = row.state;
      if (state !== undefined && !isPlanTaskState(state)) {
        return toolError(
          `Invalid task state "${String(state)}" — use pending, in_progress, completed or cancelled.`,
        );
      }
      const depth = row.depth;
      if (
        depth !== undefined &&
        (typeof depth !== "number" || !Number.isInteger(depth) || depth < 0)
      ) {
        return toolError(
          "depth must be a non-negative integer (0 = top level).",
        );
      }
      tasks.push({
        text: text.slice(0, 2000),
        state: isPlanTaskState(state) ? state : "pending",
        depth: typeof depth === "number" ? depth : 0,
      });
    }
    const section =
      typeof args.section === "string" && args.section.trim()
        ? args.section.trim()
        : undefined;

    // Appending is position-independent: mutateScratchpad re-reads and re-appends
    // under CAS on conflict, so the tasks land on top of the user's latest text.
    const result = await mutateScratchpad(db, ctx.userId, (content) =>
      appendScratchpadTasks(content, tasks, section),
    );
    if (result.status === "aborted") {
      const current = await getScratchpad(db, ctx.userId);
      const known = scratchpadSections(current.content);
      return toolError(
        `Section "${section}" was not found. ${known.length > 0 ? `Existing sections: ${known.join(", ")}.` : "The notebook has no sections yet."} Omit "section" to add at the end, or create the heading with set_scratchpad first.`,
      );
    }
    if (result.status === "conflict") return toolError(CONCURRENT_EDIT);
    return {
      result: {
        added: tasks.length,
        rev: result.state.rev,
        progress: result.state.progress,
        tasks: scratchpadTaskList(result.state.content),
      },
      success: true,
    };
  }

  if (toolName === "update_scratchpad_tasks") {
    const raw = Array.isArray(args.tasks) ? args.tasks : null;
    if (!raw || raw.length === 0 || raw.length > 50) {
      return toolError("tasks must be a list of 1 to 50 task-state changes.");
    }
    const changes: { index: number; state: PlanTaskState }[] = [];
    for (const item of raw) {
      const row = item as Record<string, unknown>;
      const index = row.task_index;
      if (typeof index !== "number" || !Number.isInteger(index) || index < 0) {
        return toolError("task_index must be a non-negative integer.");
      }
      const state = row.state;
      if (!isPlanTaskState(state)) {
        return toolError(
          `Invalid task state "${String(state)}" — use pending, in_progress, completed or cancelled.`,
        );
      }
      changes.push({ index, state });
    }

    const expectedRev = parseExpectedRev(args.expected_rev);
    const current = await getScratchpad(db, ctx.userId);
    // Stale indices point at other tasks — refuse rather than flip the wrong one.
    if (expectedRev !== null && current.rev !== expectedRev) {
      return toolError(STALE_REV(expectedRev, current.rev, true));
    }
    const parsed = parsePlan(current.content);
    for (const change of changes) {
      if (change.index >= parsed.tasks.length) {
        return toolError(
          `task_index ${change.index} is out of range — the notebook has ${parsed.tasks.length} task(s)${parsed.tasks.length > 0 ? ` (valid indices 0..${parsed.tasks.length - 1})` : ""}.`,
        );
      }
    }
    let next = current.content;
    for (const change of changes) {
      next = setTaskState(next, parsed.tasks[change.index].line, change.state);
    }
    const saved = await setScratchpad(db, ctx.userId, next, current.rev);
    if (saved.conflicted) return toolError(CONCURRENT_EDIT);
    return {
      result: {
        updated: changes.length,
        rev: saved.rev,
        progress: saved.progress,
        tasks: scratchpadTaskList(saved.content),
      },
      success: true,
    };
  }

  if (toolName === "edit_scratchpad_text") {
    const result = await editScratchpadText(db, ctx.userId, numoTextEdits(args), {
      read: "get_scratchpad",
      replaceWhole: "set_scratchpad",
    });
    if (result.status === "refused") return toolError(result.message);
    if (result.status === "conflict") return toolError(CONCURRENT_EDIT);
    return {
      result: {
        rev: result.state.rev,
        progress: result.state.progress,
        additions: result.additions,
        deletions: result.deletions,
        diff: result.diff,
        tasks: scratchpadTaskList(result.state.content),
      },
      success: true,
    };
  }

  // set_scratchpad — full rewrite of the notebook.
  const content = typeof args.content === "string" ? args.content : null;
  if (content === null) {
    return toolError(
      "content must be a string — the FULL new notebook markdown (call get_scratchpad first and keep what you are not changing).",
    );
  }
  if (content.length > MAX_SCRATCHPAD_LENGTH) {
    return toolError(
      `The notebook is capped at ${MAX_SCRATCHPAD_LENGTH} characters.`,
    );
  }
  const expectedRev = parseExpectedRev(args.expected_rev);
  if (expectedRev !== null) {
    const write = await setScratchpad(db, ctx.userId, content, expectedRev);
    if (write.conflicted) {
      return toolError(STALE_REV(expectedRev, write.rev, false));
    }
    return {
      result: {
        rev: write.rev,
        progress: write.progress,
        tasks: scratchpadTaskList(write.content),
      },
      success: true,
    };
  }
  const result = await mutateScratchpad(db, ctx.userId, () => content);
  if (result.status !== "ok") return toolError(CONCURRENT_EDIT);
  return {
    result: {
      rev: result.state.rev,
      progress: result.state.progress,
      tasks: scratchpadTaskList(result.state.content),
    },
    success: true,
  };
}
