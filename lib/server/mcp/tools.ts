import { withEventActor } from "@/lib/server/supabase-fetch";
import { updateObjectiveForAgent } from "@/lib/server/agent/objective-operations";
import {
  decideFeedbackPostForAgent,
  feedbackBoardForViewer,
  readFeedbackThread,
} from "@/lib/server/agent/feedback-operations";
import {
  appendBlockToIssueText,
  applyPlanTaskChanges,
  setIssueCycleForAgent,
  statusKeptReason,
  updateIssueForAgent,
} from "@/lib/server/agent/issue-operations";
import { readProjectStats } from "@/lib/server/project-stats";
import { ROUTINE_TRIGGER_SCHEMA, CREATE_ROUTINE_DESCRIPTION, updateRoutineDescription } from "@/lib/server/routine-tool-schema";
import { materializePendingDescription } from "@/lib/server/description-collaboration";
import {
  locateDocumentImage,
  MAX_INLINE_IMAGE_BYTES,
  readDocumentImage,
  resolveDocumentImage,
  signedDocumentImageUrl,
  storedDocumentImageSize,
} from "@/lib/server/document-images";
import { listFeedbackForObjective } from "@/lib/server/feedback/team-queries";
import { issueStore } from "@/lib/server/issue-store";
import { categoryStore } from "@/lib/server/category-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { readObjective } from "@/lib/server/objective-read";
import { readIssueEvents } from "@/lib/server/issue-event-store";
import "server-only";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";

import { z } from "zod";

import type { McpServer } from "@modelcontextprotocol/server";
import { getServiceClient } from "@/lib/supabase-service";
import { resolveCodeAutoOpenPr } from "@/lib/code-agent/pull-request-preferences";
import { decodeProjectName } from "@/lib/server/project-content";
import {
  getIssue,
  linkedIssueSummary,
  listIssues,
  listMembers,
  searchIssues,
  type ReadContext,
  type ResolvedIssueRef,
} from "@/lib/server/issue-reads";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { joinedPage } from "@/lib/server/resource-select";
import { resolveApiKeyActors } from "@/lib/server/api-key-actors";
import { displayName } from "@/lib/display-name";
import { isForgePrEvent, forgePrActor } from "@/lib/pr-events";
import { getRepoProvider } from "@/lib/repo-providers";
import {
  MAX_PLAN_LENGTH,
  PLAN_TASK_STATES,
  changedPlanTasks,
  parsePlan,
  planTaskLabel,
  planTaskList,
  type PlanTaskEntry,
} from "@/lib/plan";
import {
  editIssueText,
  type IssueTextField,
  type IssueTextTools,
} from "@/lib/server/text-edit";
import {
  ISSUE_EFFORTS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from "@/lib/issue-validation";
import { OBJECTIVE_STATUS_VALUES } from "@/lib/objective-validation";
import { RELATION_TYPE_VALUES } from "@/lib/relation-validation";
import { RECURRENCE_CADENCES, RECURRENCE_MAX_INTERVAL } from "@/lib/recurrence";
import { createIssueForProject, type CreateIssueResult } from "@/lib/server/create-issue";
import {
  MAX_DESCRIPTION_LENGTH,
  updateIssueFields,
} from "@/lib/server/update-issue";
import {
  addIssueRelation,
  findIssueRelation,
  removeIssueRelation,
} from "@/lib/server/issue-relations";
import { setIssueCategories } from "@/lib/server/set-issue-categories";
import { reorderCategories } from "@/lib/server/categories";
import {
  addCommentToIssue,
  addCommentToFeedbackPost,
} from "@/lib/server/add-comment";
import {
  deleteIssueCommentForAgent,
  type AgentCommentDeleteFailure,
} from "@/lib/server/agent/comment-operations";
import { agentIntegrationWebhook } from "@/lib/server/agent/integration-operations";
import {
  addObjectiveCommentForAgent,
  groupObjectiveResources,
  selectObjectiveResourceRows,
} from "@/lib/server/agent/objective-operations";
import { attachPageOrLinkForAgent, checkResourceComment } from "@/lib/server/agent/resource-operations";
import {
  createRoutineForAgent,
  deleteRoutineForAgent,
  listProjectRoutinesForAgent,
  updateRoutineForAgent,
} from "@/lib/server/agent/routine-operations";
import {
  addScratchpadTasksForAgent,
  setScratchpadForAgent,
  updateScratchpadTaskStatesForAgent,
} from "@/lib/server/agent/scratchpad-operations";
import { getProjectFeedbackPost } from "@/lib/server/feedback/team-guard";
import {
  listTeamFeedback,
  getTeamFeedbackDetail,
} from "@/lib/server/feedback/team-queries";
import { updateFeedbackPostFields } from "@/lib/server/feedback/posts";
import {
  linkFeedbackIssue,
  promoteFeedbackPost,
  unlinkFeedbackIssue,
} from "@/lib/server/feedback/promote";
import {
  FEEDBACK_POST_STATUSES,
  FEEDBACK_REVIEW_STATES,
} from "@/lib/feedback/types";
import {
  INTEGRATION_ENV_VAR,
  integrationUsage,
  integrationWebhookDoc,
} from "@/lib/feedback/integration-contract";
import {
  configureFeedbackBoard,
  getFeedbackBoardConfig,
} from "@/lib/server/feedback/board-config";
import {
  createIntegration,
  listIntegrations,
  regenerateIntegrationKey,
  revokeIntegration,
  updateIntegrationWebhook,
  updateIntegrationObjective,
} from "@/lib/server/integrations";
import { decodeIntegrationField } from "@/lib/server/integration-content";
import { WEBHOOK_EVENTS, WEBHOOK_SCOPES } from "@/lib/server/webhooks";
import { SITE_URL } from "@/lib/site";
import { CAPABILITY_UNAVAILABLE } from "@/lib/capability-availability";
import { capabilityUnavailableToolText, isCapabilityUnavailableError, publicReachability } from "@/lib/server/capabilities";
import {
  downloadAttachment,
  signedAttachmentUrl,
  uploadAttachment,
} from "@/lib/server/attachments";
import {
  createObjective,
} from "@/lib/server/objectives";
import {
  type Routine,
  type RoutineErrorKey,
} from "@/lib/server/routines";
import { forgeFor } from "@/lib/server/agent/forge";
import {
  currentPullRequest,
  isPullRequestOf,
  listPullRequestsForIssues,
  reposForProject,
  rowProvider,
  type PullRequestRow,
} from "@/lib/server/agent/pull-requests";
import {
  buildIssueBrief,
  ISSUE_BRIEF_ACTIONS,
  type IssueBriefAction,
  type PromptPullRequest,
} from "@/lib/issue-prompt";
import type { Issue } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-keys";
import {
  pullRequestFileView,
  pullRequestState,
  readPullRequestFromForge,
  reviewThreadView,
} from "@/lib/server/agent/pull-request-read";
import { resolveLinkedRepository } from "@/lib/server/agent/repo-access";
import {
  linkPullRequestToIssue,
  pullRequestUrlMatchesRepo,
  resolveProjectPullRequest,
  type PrResolveFailure,
} from "@/lib/server/agent/pr-link";
import { parsePullRequestRef } from "@/lib/server/agent/pr-ingest-core";
import {
  linkCommitToIssue,
  unlinkCommitFromIssue,
  type OwningPullRequest,
} from "@/lib/server/git/commit-link";
import {
  COMMIT_OR_PULL_REQUEST_RULE,
  COMMIT_REFUSAL_MESSAGES,
} from "@/lib/server/git/commit-link-copy";
import {
  ensureCycles,
  fillCycleForUser,
  getCycleOverview,
  getCyclePrefsForUser,
  todayInTz,
} from "@/lib/server/cycles";
import { moveIssuesBetweenCycles } from "@/lib/server/cycle-issues";
import {
  editScratchpadText,
  getScratchpad,
} from "@/lib/server/scratchpad";
import { MAX_SCRATCHPAD_LENGTH } from "@/lib/scratchpad";
import { effortToPoints, statusCompletionCredit, todayISO } from "@/lib/cycle";
import {
  issueIdentifier,
  isClosedStatus,
  type IssueEffort,
  type IssueStatus,
} from "@/lib/issue-constants";
import type { ProjectAccess } from "@/lib/server/project-access";
import {
  readTextEdits,
  TEXT_EDIT_FIELDS,
  TEXT_EDIT_LIST,
  toPassageEdits,
} from "./text-edit-input";
import {
  BULK_WRITE_CONCURRENCY,
  mapWithConcurrency,
} from "@/lib/map-with-concurrency";
import { resolveProjectRole } from "@/lib/project-roles";
import {
  mcpToolCapability,
  PROJECT_LIMITED_USER_TOOLS,
  projectLimit,
  runWithProjectLimit,
  runWithToolCapability,
} from "./tool-capabilities";
import {
  ok,
  fail,
  failWith,
  getUserId,
  mentionsForReader,
  okWithImages,
  requireIssueScope,
  requireProject,
  requireProjectForIssues,
  requireUser,
  resolveIssueAnywhere,
  resolveProject,
  resolveIssueRef,
  resolveObjectiveRef,
  READ_ONLY,
  WRITE,
  WRITE_IDEMPOTENT,
  type ToolExtra,
  type ToolResult,
} from "@/lib/server/mcp/tool-helpers";
import { withoutMentionLabels } from "@/lib/mention-link";
import {
  MAX_INLINE_VIDEO_UPLOAD_BYTES,
  inlineMediaFromResource,
  storeInlineMedia,
} from "@/lib/server/inline-images";
import { createAgentUpload, discardAgentUpload, readAgentUpload } from "@/lib/server/agent-uploads";
import { MCP_IMAGES_IN_MARKDOWN, MCP_MENTIONS_IN_MARKDOWN } from "./instructions";
import { registerPageTools } from "@/lib/server/mcp/page-tools";
import { registerSecretTools } from "@/lib/server/mcp/secret-tools";
import { registerTrashTools } from "@/lib/server/mcp/trash-tools";
import { registerAgentConversationTools } from "@/lib/server/mcp/agent-conversation-tools";
import { registerCodeFolderTools } from "@/lib/server/mcp/code-folder-tools";
import { registerMcpConnectionTools } from "@/lib/server/mcp/mcp-connection-tools";
import { registerWorkflowTools } from "@/lib/server/mcp/workflow-tools";
import { registerProjectSetupTools } from "@/lib/server/mcp/project-setup-tools";
import { agentSetupGuide } from "@/lib/server/mcp/setup-guide";
import { captureServerEventAfter } from "@/lib/server/posthog";
import { analyticsAgentForKey } from "@/lib/server/api-key-usage";
import { isUuid } from "@/lib/app-urls";
import { durationBucket } from "@/lib/analytics-sanitize";
import { isKnownTimezone, ROUTINE_FREQUENCIES } from "@/lib/routine-schedule";
import { readInboxNotifications } from "@/lib/server/inbox";
import {
  buildInboxToolResult,
  INBOX_READ_CATEGORIES,
  INBOX_READ_STATES,
} from "@/lib/inbox-tool";
import {
  NOT_IN_CURRENT_CYCLE_TEXT,
  PR_LINK_REFUSAL_TEXTS,
  PR_RESOLVE_FAILURE_TEXTS,
  ROLE_ERROR_TEXTS,
} from "@/lib/server/agent/error-texts";
import { MAX_BULK_ISSUES, MAX_EDIT_DIFF_CHARS } from "./surface-limits";
import {
  compactToolDescription,
  type DiscoveryAnnotations,
} from "@/lib/server/mcp/discovery-metadata";

/**
 * MCP tools from minddy — named minddy_<verb>_<noun>, a deliberately reduced
 * surface: projects, issues (+ plan), objectives, comments, resources, pages,
 * scratchpad, cycles, pull requests, feedback board, integrations and routines.
 * No views and no member management; deletion covers routines, the caller's
 * own issue comments, wiki pages (to the trash) and integration keys.
 * Each tool re-authenticates (requireUser) and re-verifies project access —
 * there is no session state between two calls (stateless transport).
 */

/** Above this, minddy_get_resource never embeds bytes inline (base64 would
    swamp the model's context) — the signed download_url is the way in. */
const MAX_INLINE_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

/** A core failure's `errorKey`: a key of the app's `ApiErrors` messages. */
type ApiErrorKey = MessageKey<"ApiErrors">;


/** The code of each reason a number or a URL names no pull request. */
const PR_RESOLVE_FAILURE_CODES: Record<PrResolveFailure, string> = {
  invalid_ref: "invalid_params",
  no_repository: "no_repository",
  not_found: "pull_request_not_found",
  ambiguous: "pull_request_ambiguous",
  outside_repo: "pull_request_outside_repo",
};

/** A list shows enough of a description to choose from, with the same ceiling
 as minddy_list_issues; minddy_get_objective reads the whole document. */
const MAX_LIST_DESCRIPTION_CHARS = 200;

function truncate(text: string | null | undefined, max: number): string | null {
  if (typeof text !== "string" || !text) return null;
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Text-ish MIME → return the file as readable text rather than a base64 blob. */
function isTextMime(mime: string): boolean {
  return (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml" ||
    mime === "application/javascript" ||
    mime === "application/x-yaml" ||
    mime === "application/yaml" ||
    mime.endsWith("+json") ||
    mime.endsWith("+xml")
  );
}

/** What a core failure tells the agent. Cores return `ApiErrors` i18n keys,
 * which mean nothing outside the app, and the route dropped the `params` the
 * core computed (the plan's limit); this renders them in English, like the
 * rest of the MCP surface. */
const CORE_MESSAGES: Partial<
  Record<ApiErrorKey, (params?: Record<string, string | number>) => string>
> = {
  issueLimitReached: (params) =>
    `This project has reached the ${params?.limit ?? "issue"} issue limit of its ` +
    "owner's plan. The owner must upgrade the plan or free up issues — retrying " +
    "will not help.",
  commentNotFound: () =>
    "parent_comment_id names no comment of this issue. Use the id of a comment " +
    "returned by minddy_get_issue for the same issue.",
  readOnlyProject: () => ROLE_ERROR_TEXTS.readOnlyProject,
  commentNotAllowed: () => ROLE_ERROR_TEXTS.commentNotAllowed,
};

interface CoreFailure {
  status: number;
  errorKey?: ApiErrorKey;
  rawMessage?: string;
  /** ICU values of the message (e.g. `limit` for `issueLimitReached`). */
  params?: Record<string, string | number>;
}

/** The message `coreFail` sends, also used by tools that report failures per
 * issue in a `failed` array. */
function coreMessage(r: CoreFailure, fallback = "Request failed"): string {
  const known = r.errorKey ? CORE_MESSAGES[r.errorKey] : undefined;
  return known ? known(r.params) : (r.rawMessage ?? r.errorKey ?? fallback);
}

/** Stable MCP error codes for the comment delete core (MIN-1049). */
const DELETE_COMMENT_CODES: Record<AgentCommentDeleteFailure, string> = {
  notFound: "not_found",
  notIssueComment: "invalid_params",
  notAuthor: "forbidden",
  notAllowed: "forbidden",
  databaseError: "database_error",
};

/** Map a lib/server/* core failure to a stable MCP error. */
function coreFail(r: CoreFailure): ToolResult {
  // 403 is a PLAN limit: a definitive refusal until something changes on the
  // account, never an outage. As `database_error` it told the agent to retry
  // a call that could never succeed, so it retried endlessly and nobody
  // learned the cause. Same reasoning and same stable code as the public API
  // (app/api/v1/issues/route.ts).
  if (r.status === 403) return fail("plan_limit_reached", coreMessage(r));
  if (r.status === 409) return fail("conflict", coreMessage(r));
  const code =
    r.status === 404
      ? "not_found"
      : r.status === 400
        ? "invalid_params"
        : "database_error";
  return fail(code, coreMessage(r));
}

/**
 * The plan and description of an issue AS STORED, which every partial write
 * (append, patch) starts from: text that was not read cannot be overwritten
 * blindly. Both columns come in one literal string, because `select` infers
 * its column types from that text; a concatenation would make them opaque.
 */
async function readIssueText(
  issueId: string,
  projectId: string,
  actorId: string,
): Promise<
  | { plan: string; description: string; updatedAt: string }
  | { error: ToolResult }
> {
  // Typing a person left pending is written first (MIN-728): an agent edits
  // the text people see.
  await Promise.all([
    materializePendingDescription("issue", issueId, projectId),
    materializePendingDescription("plan", issueId, projectId),
  ]);
  const { data, error } = await issueStore(getServiceClient(), actorId)
    .select("plan, description, updated_at")
    .is("deleted_at", null)
    .eq("id", issueId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) return { error: fail("database_error", error.message) };
  if (!data) return { error: fail("not_found", "Issue not found.") };
  return {
    plan: typeof data?.plan === "string" ? data.plan : "",
    description: typeof data?.description === "string" ? data.description : "",
    updatedAt: typeof data.updated_at === "string" ? data.updated_at : "",
  };
}

/** Length of a task label here: the plan carries the full text, once. */
const MCP_TASK_LABEL_MAX = 80;

/** What the three plan tools return after writing: the tasks the write touched
 *  (`flipped` names them, otherwise they are found by comparison), the progress,
 *  and the revision to pass as `expected_rev` next. */
function planWriteSummary(
  before: string,
  issue: Record<string, unknown>,
  flipped?: ReadonlySet<number>,
): { plan_tasks: PlanTaskEntry[]; plan_progress: { done: number; total: number }; updated_at?: string } {
  const after = parsePlan(typeof issue.plan === "string" ? issue.plan : "");
  return {
    plan_tasks: flipped
      ? planTaskList(after, MCP_TASK_LABEL_MAX).filter((task) => flipped.has(task.task_index))
      : changedPlanTasks(parsePlan(before), after, MCP_TASK_LABEL_MAX),
    plan_progress: after.progress,
    ...(typeof issue.updated_at === "string" ? { updated_at: issue.updated_at } : {}),
  };
}

/** The parts of minddy_get_issue that `include` can select. The issue's other
 *  fields and its plan_progress are always returned. */
const ISSUE_READ_PARTS = [
  "description", "plan", "plan_tasks", "comments", "activity", "sub_issues", "relations", "feedback", "code_work",
] as const;
type IssueReadPart = (typeof ISSUE_READ_PARTS)[number];

/** This surface's tool names, so that a refused edit points to tools that exist here (see IssueTextTools). */
const MCP_TEXT_TOOLS: IssueTextTools = {
  read: "minddy_get_issue",
  appendToPlan: "minddy_append_to_plan",
  replaceWhole: {
    plan: "minddy_update_issues { fields: { plan } }",
    description: "minddy_update_issues { fields: { description } }",
  },
};

const PLAN_FIELD = z
  .string()
  .max(MAX_PLAN_LENGTH)
  .describe(
    "Implementation plan: FULL markdown document, and a REAL engineering plan " +
      "(the kind a coding agent's plan mode produces), not a vague todo list. " +
      "Structure: a short context section (goal, approach, constraints), then " +
      "ordered checkbox tasks where EACH task names the actual code to touch (" +
      "exact file paths, components, functions, migrations, routes), and a final " +
      "verification step (how to test end-to-end). 'Add POST handler in " +
      "app/api/foo/route.ts with zod validation' is a good task; 'do the backend' " +
      "is not. Checkbox states: '- [ ]' pending, '- [~]' in progress, '- [x]' " +
      "completed, '- [-]' cancelled. Prose between task blocks is allowed. " +
      "DECIDE rather than ask: on an unresolved detail, pick the most reasonable " +
      "option and state the assumption in the context section. Park a question " +
      "only when being wrong is expensive, under a '## Questions' heading. " +
      "checkboxes there are open questions, not work, and stay out of the " +
      "progress count (tick one to mark it answered). " +
      "This field REPLACES the whole plan, so send it whole when WRITING one — " +
      "but never to change part of an existing plan: minddy_append_to_plan adds " +
      "a block, minddy_edit_issue_text rewrites a passage (old_string → " +
      "new_string), minddy_update_plan_task flips a task's state. All three cost " +
      "a few tokens instead of the whole document, and leave what you did not " +
      "touch exactly as it was." + MCP_MENTIONS_IN_MARKDOWN,
  );

const PROJECT_ID = z
  .string()
  .uuid()
  .describe("Project UUID. Use minddy_list_projects to discover ids.");

/**
 * The project of a tool that designates issues (MIN-952): a UUID or a KEY-N
 * identifier already names it, so only a bare issue number still needs it.
 */
const ISSUE_PROJECT_ID = PROJECT_ID.optional().describe(
  "Project UUID. Optional: an issue UUID or identifier like 'MIND-42' already " +
    "names its project. Required only with a bare issue number, or when two of " +
    "your projects share the identifier's key.",
);

/** A routine (MIN-185) as an MCP client reads it back: the cadence spelled
 out, never a cron expression, since that is what it shows the user. */
function mcpRoutine(routine: Routine) {
  return {
    id: routine.id,
    title: routine.title,
    prompt: routine.prompt,
    /** "code": a code agent on the owner's computer, set by the owner alone (MIN-1362). */
    mode: routine.code_settings ? "code" : "chat",
    trigger: routine.trigger,
    /** What one occurrence can spend, as a percentage of monthly usage. */
    max_spend_percent: routine.max_spend_percent,
    frequency: routine.frequency,
    hour: routine.hour,
    minute: routine.minute,
    weekdays: routine.weekdays,
    days_of_month: routine.days_of_month,
    timezone: routine.timezone,
    enabled: routine.enabled,
    next_run_at: routine.next_run_at,
    last_run_at: routine.last_run_at,
    // The CODE of the last missed occurrence ('quota', 'launchFailed'…): the
    // client translates it and never shows it as is.
    last_error: routine.last_error,
  };
}

/** The stable MCP error code of each routine core refusal. */
const ROUTINE_FAILURE_CODES: Record<RoutineErrorKey, string> = {
  ownerOnly: "forbidden",
  projectNotFound: "not_found",
  routineNotFound: "not_found",
  promptRequired: "invalid_params",
  unknownTimezone: "invalid_params",
  invalidSchedule: "invalid_params",
  noFieldsToUpdate: "invalid_params",
  invalidTrigger: "invalid_params",
  invalidCode: "invalid_params",
  codeScheduleOnly: "invalid_params",
  codeInstructionLocked: "forbidden",
  invalidWorkflow: "invalid_params",
  schedulerUnavailable: CAPABILITY_UNAVAILABLE,
  databaseError: "database_error",
};

/**
 * A forge call that threw: `capability_unavailable` when this instance no
 * longer offers the forge (MIN-863), the tool's own code otherwise.
 */
function forgeFailure(code: string, error: unknown): ToolResult {
  if (isCapabilityUnavailableError(error)) {
    return fail(CAPABILITY_UNAVAILABLE, capabilityUnavailableToolText(error.capabilityStatus.id));
  }
  return fail(code, (error as Error).message);
}

function routineFailure(r: { errorKey: RoutineErrorKey; message: string }): ToolResult {
  return fail(ROUTINE_FAILURE_CODES[r.errorKey], r.message);
}

const ISSUE_REF = z
  .string()
  .describe(
    "Issue reference: UUID, identifier like 'MIND-42', or bare issue number.",
  );

const RECURRENCE_FIELD = z
  .enum(RECURRENCE_CADENCES)
  .describe(
    "Makes the issue RECURRING at this cadence. Needs a due_date (in the same " +
      "call, or already on the issue), which carries the first occurrence and " +
      "gives the rhythm its day: weekly + a Monday = every Monday, monthly + " +
      "the 4th = every 4th. A past due date is moved forward to the next " +
      "occurrence, so the issue never starts overdue. Then it runs on its own: " +
      "completing it (status 'done') creates the next occurrence in 'backlog' " +
      "one step later and carries the recurrence over — only ever ONE live " +
      "issue per series, so never create the next occurrence yourself. Clear it " +
      "(null, via minddy_update_issues) to stop the series. For every N days, " +
      "weeks, months or years, add recurrence_interval.",
  );

const RECURRENCE_INTERVAL_FIELD = z
  .number()
  .int()
  .min(1)
  .max(RECURRENCE_MAX_INTERVAL)
  .describe(
    "How many cadences separate two occurrences, 1 to " + RECURRENCE_MAX_INTERVAL + ": " +
      "recurrence 'monthly' + 3 = every 3 months (quarterly), 'weekly' + 2 = every " +
      "other week. Omitted with a recurrence, it is 1, so sending a recurrence " +
      "alone resets it. Sent alone, it changes the step of the issue's current " +
      "recurrence; refused on an issue that does not recur.",
  );

/** One relation of minddy_link_issues, alone or as an entry of `links`. */
const LINK_FIELDS = z.object({
  issue: ISSUE_REF.optional().describe(
    "The ISSUE the relation is stated FROM (its perspective). Pass " +
      "either `issue` or `objective`, never both.",
  ),
  objective: z
    .string()
    .optional()
    .describe(
      "The OBJECTIVE the relation is stated FROM (objective → issue, or " +
        "objective → objective). UUID, or 'obj:<name>'.",
    ),
  relation: z
    .enum(RELATION_TYPE_VALUES)
    .describe("Relation type from the source's perspective."),
  target: z
    .string()
    .describe(
      "The other end of the relation: an issue (UUID, identifier like " +
        "'MIND-42', or bare issue number) or an objective (UUID, or " +
        "'obj:<name>').",
    ),
  remove: z
    .boolean()
    .optional()
    .describe("Remove the relation instead of adding it."),
});

type LinkInput = z.infer<typeof LINK_FIELDS>;

/** The editable fields of minddy_update_issues, shared by both of its shapes. */
const ISSUE_UPDATE_FIELDS = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  plan: PLAN_FIELD.nullable().optional(),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  effort: z.enum(ISSUE_EFFORTS).nullable().optional(),
  assignee_id: z.string().nullable().optional(),
  objective_id: z.string().uuid().nullable().optional(),
  parent: ISSUE_REF.nullable().optional(),
  duplicate_of: ISSUE_REF.nullable()
    .optional()
    .describe("With status 'duplicate': the issue this one duplicates."),
  due_date: z.string().nullable().optional(),
  recurrence: RECURRENCE_FIELD.nullable().optional(),
  recurrence_interval: RECURRENCE_INTERVAL_FIELD.optional(),
  category_ids: z
    .array(z.string().uuid())
    .optional()
    .describe(
      "REPLACES the whole category set. Combines with category_names; " +
        "an empty array clears every category.",
    ),
  category_names: z
    .array(z.string().min(1))
    .optional()
    .describe(
      "Same replacement, BY NAME (case-insensitive). Use only the project's " +
        "own names (minddy_get_project, minddy_list_projects or " +
        "minddy_list_categories list them); never invent one, no category " +
        "beats a guessed one. If any name matches nothing, the issue's " +
        "categories are left unchanged and the response returns " +
        "`categories_unmatched` with `categories_available`: resend the set " +
        "with those names.",
    ),
});

type IssueUpdateFieldsInput = z.infer<typeof ISSUE_UPDATE_FIELDS>;

/** Update fields ready for the core: references resolved to ids. */
interface PreparedIssueUpdate {
  fields: Record<string, unknown>;
  /** The replacement category set, or null when categories are untouched. */
  categoryIds: string[] | null;
  unmatched: string[];
  /** The project's category names, set when `unmatched` is not empty. */
  available: string[];
}

/**
 * Turns minddy_update_issues fields into what `updateIssueFields` and
 * `setIssueCategories` take: issue references become ids and category names
 * become category ids.
 */
async function prepareIssueUpdate(
  access: ProjectAccess,
  raw: IssueUpdateFieldsInput,
  resolveCategories: ReturnType<typeof categoryResolver>,
): Promise<PreparedIssueUpdate | { error: ToolResult }> {
  const { category_ids, category_names, parent, duplicate_of, ...fields } =
    raw as Record<string, unknown> & IssueUpdateFieldsInput;
  // The two keys are a REPLACEMENT of the set of categories: their PRESENCE
  // decides, not their content — `category_ids: []` erases everything.
  const setsCategories = "category_ids" in raw || "category_names" in raw;
  let categoryIds: string[] | null = null;
  let unmatched: string[] = [];
  let available: string[] = [];
  if (setsCategories) {
    const cats = await resolveCategories(category_ids, category_names);
    if ("error" in cats) return cats;
    unmatched = cats.unmatched;
    // The set REPLACES the issue's categories, so applying only the part that
    // matched would erase the categories the issue had (all of them when no
    // name matched). Leave them as they are: the response names what did not
    // match and what exists, and the agent sends the corrected set once.
    if (unmatched.length) available = cats.available;
    else categoryIds = cats.ids;
  }
  if ("parent" in raw) {
    if (parent) {
      const r = await resolveIssueRef(access, parent);
      if ("error" in r) return r;
      fields.parent_id = r.issue.id;
    } else fields.parent_id = null;
  }
  if ("duplicate_of" in raw) {
    if (duplicate_of) {
      const r = await resolveIssueRef(access, duplicate_of);
      if ("error" in r) return r;
      fields.duplicate_of_id = r.issue.id;
    } else fields.duplicate_of_id = null;
  }
  if (Object.keys(fields).length === 0 && !setsCategories) {
    return {
      error: fail("invalid_params", "fields must contain at least one field."),
    };
  }
  return { fields, categoryIds, unmatched, available };
}

/** Whether the caller wants implementations to end with a pull request (MIN-1346). Off when it cannot be read. */
async function opensPullRequests(userId: string): Promise<boolean> {
  try {
    const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
    return !error && resolveCodeAutoOpenPr(data.user?.user_metadata);
  } catch {
    return false;
  }
}

/**
 * The procedure returned with an issue read through a short prompt (MIN-951).
 * The caller has already resolved its access to the issue. Pull requests that
 * cannot be read are reported as unknown, never as absent.
 */
async function issueBriefFor(
  issue: Issue,
  project: { id: string; key: string },
  action: IssueBriefAction,
  userId: string,
): Promise<string> {
  let pullRequests: PromptPullRequest[] | null = null;
  try {
    const rows = (await listPullRequestsForIssues([issue.id])).get(issue.id) ?? [];
    pullRequests = rows.map((pr) => ({
      number: pr.number,
      state: pr.state,
      url: pr.url,
      headBranch: pr.head_branch,
      baseBranch: pr.base_branch,
    }));
  } catch {
    pullRequests = null;
  }
  const openPullRequest = action === "implement" && await opensPullRequests(userId);
  return buildIssueBrief(
    { issue, projectId: project.id, projectKey: project.key, pullRequests, openPullRequest },
    action,
  );
}

/**
 * The per-item code of an issue that did not resolve: `issueNotFound` as
 * before for a missing issue, otherwise the resolver's own code (a role,
 * a bare number or an ambiguous key, MIN-952).
 */
function issueFailureCode(result: ToolResult): string {
  try {
    const code = (JSON.parse(result.content[0]?.text ?? "") as { error?: { code?: string } })
      .error?.code;
    return !code || code === "issue_not_found" ? "issueNotFound" : code;
  } catch {
    return "issueNotFound";
  }
}

/** The message of a `fail()` result, for tools that report failures per item. */
function toolErrorMessage(result: ToolResult): string {
  try {
    const parsed = JSON.parse(result.content[0]?.text ?? "") as {
      error?: { message?: string };
    };
    return parsed.error?.message ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

/**
 * The issues of a cycle tool. With `project_id`, they all resolve in that
 * project after one access check, which refuses the whole call as before.
 * Without it, each resolves in the project its UUID or identifier names
 * (MIN-952): a cycle spans projects, so one call may mix them, and each
 * project's role is checked on its own.
 */
async function resolveCycleIssues(
  userId: string,
  projectId: string | undefined,
  refs: readonly string[],
): Promise<
  | { resolved: Array<{ issue: ResolvedIssueRef } | { error: ToolResult }> }
  | { error: ToolResult }
> {
  if (projectId) {
    const project = await resolveProject(userId, projectId);
    if ("error" in project) return project;
    return {
      resolved: await mapWithConcurrency(refs, BULK_WRITE_CONCURRENCY, (ref) =>
        resolveIssueRef(project.access, ref)),
    };
  }
  return {
    resolved: await mapWithConcurrency(refs, BULK_WRITE_CONCURRENCY, (ref) =>
      resolveIssueAnywhere(userId, undefined, ref)),
  };
}

/** A status change minddy_update_issues did not write (MIN-1067). */
interface StatusKept {
  issue: string;
  status: "done";
  requested: string;
  reason: string;
}

function mcpReadCtx(access: ProjectAccess, actorId?: string): ReadContext {
  const service = getServiceClient();
  return {
    db: service,
    service,
    actorId,
    projectId: access.project.id,
    projectKey: access.project.key,
  };
}

/** Resolves a feedback post by UUID, pinned to the project — the equivalent of
 resolveIssueRef for feedback (no KEY-N identifier, only the id). */
async function resolveFeedbackPost(
  access: ProjectAccess,
  postId: unknown,
): Promise<
  | { post: { id: string; title: string; issue_id: string | null } }
  | { error: ToolResult }
> {
  if (typeof postId !== "string" || !postId) {
    return {
      error: fail(
        "invalid_params",
        "feedback_post_id is required: a feedback post UUID (from minddy_list_feedback).",
      ),
    };
  }
  const post = await getProjectFeedbackPost(access.project.id, postId);
  if (!post) {
    return {
      error: fail(
        "feedback_not_found",
        "Feedback post not found in this project.",
      ),
    };
  }
  return { post: { id: post.id, title: post.title, issue_id: post.issue_id } };
}

/** The last 20 activity events of an issue or an objective, oldest first, with
 actors resolved to readable labels (member, "GitHub (sync)", "Smart Fill",
 "Automation", "Numo", "key (mcp)", integration), to answer "what happened
 here?". `issue_events` is polymorphic since the
 objective activity migration (20260728091000_objective_activity.sql): a row
 belongs to an issue or an objective, never both. */
async function recentActivity(
  parent: { issue_id: string } | { objective_id: string },
  actorId: string, projectId: string,
): Promise<Array<Record<string, unknown>>> {
  const service = getServiceClient();
  const { data, error } = await readIssueEvents(service, parent, { descending: true, limit: 20, actorId, projectId });
  if (error) throw new Error("Unable to read activity");
  const events = (data ?? []).reverse();
  if (events.length === 0) return [];

  const [users, keyActors, { data: integrations }] = await Promise.all([
    fetchAuthUsersById(
      service,
      events
        .map((e) => e.actor_id)
        .filter((v): v is string => typeof v === "string"),
    ),
    resolveApiKeyActors(events.map((e) => e.api_key_id as string | null)),
    service
      .from("integrations")
      .select("id, project_id, name")
      .in("id", [
        ...new Set(
          events
            .map((e) => e.integration_id)
            .filter((v): v is string => typeof v === "string"),
        ),
      ]),
  ]);
  const integrationNames = new Map(await Promise.all(
    (integrations ?? []).map(async (row) => [row.id,
      await decodeIntegrationField(row,"name",row.name)] as const)));

  return events.map((e) => {
    // A pull request event from a forge webhook has no minddy actor: the forge
    // login stands in for it, DECODED (the `gitlab:` prefix of from_value is an
    // internal encoding, see forgeActorValue, and must not leak here).
    const forge = isForgePrEvent(e as { type: string; actor_id: string | null })
      ? forgePrActor(e.from_value as string | null)
      : null;
    // Automated writes carry a member's id because they need an account behind
    // them, so their marks are read before `actor_id`, in the order of the app
    // timeline (`EventRow` in components/issue-timeline.tsx).
    const actorLabel = (): string => {
      if (e.forge_sync) return `${getRepoProvider(e.forge_sync).displayName} (sync)`;
      if (e.via_smart_fill || e.via_smart_assign) return "Smart Fill";
      if (e.via_automation) return "Automation";
      if (forge) return `${forge.login ?? getRepoProvider(forge.provider).displayName} (${forge.provider})`;
      if (e.via_assistant) return "Numo";
      if (e.via_mcp) return `${keyActors.get(e.api_key_id as string)?.name ?? "Agent"} (mcp)`;
      if (e.integration_id) return `${integrationNames.get(e.integration_id) ?? "Integration"} (integration)`;
      return displayName(toNamed(users.get(e.actor_id as string)), "User");
    };
    return {
      actor: actorLabel(),
      type: e.type,
      field: e.field,
      from_value: forge ? forge.login : e.from_value,
      // A task event stores the start of the task's text, already in the plan.
      to_value: typeof e.type === "string" && e.type.startsWith("plan_task_") && typeof e.to_value === "string"
        ? planTaskLabel(e.to_value, MCP_TASK_LABEL_MAX)
        : e.to_value,
      created_at: e.created_at,
    };
  });
}

/** Detailed mode of minddy_list_issues: names (assignee, objective, categories)
 next to the UUIDs, so an agent can show readable identifiers. */
async function withNames(
  rows: Array<Record<string, unknown>>,
  access: ProjectAccess,
): Promise<Array<Record<string, unknown>>> {
  const service = getServiceClient();
  const [users, { data: objectives, error: objectiveError }, { data: categories, error: categoryError }] = await Promise.all(
    [
      fetchAuthUsersById(
        service,
        rows
          .map((r) => r.assignee_id)
          .filter((v): v is string => typeof v === "string"),
      ),
      objectiveStore(service)
        .select("id, name")
        .eq("project_id", access.project.id)
        .is("deleted_at", null),
      categoryStore(service)
        .select("id, name")
        .eq("project_id", access.project.id),
    ],
  );
  if (objectiveError || categoryError) throw new Error("Unable to read issue labels");
  const objectiveNames = new Map((objectives ?? []).map((o) => [o.id, o.name]));
  const categoryNames = new Map((categories ?? []).map((c) => [c.id, c.name]));

  return rows.map((row) => ({
    ...row,
    assignee_name:
      typeof row.assignee_id === "string"
        ? displayName(toNamed(users.get(row.assignee_id)), "User")
        : null,
    objective_name:
      typeof row.objective_id === "string"
        ? (objectiveNames.get(row.objective_id) ?? null)
        : null,
    category_names: Array.isArray(row.category_ids)
      ? row.category_ids.map((id) => categoryNames.get(id as string) ?? id)
      : [],
  }));
}

/** A category set resolved against the project: what matched, what did not,
 and every name the project has, in display order. */
interface ResolvedCategoryRefs {
  ids: string[];
  unmatched: string[];
  /** The project's category names, in the order of every category picker. */
  available: string[];
}

/**
 * Categories requested by NAME as well as by id (MIN-1095).
 *
 * An agent knows "bug" or "infra", not `f3c1e2…`, so names are resolved here,
 * up to case and surrounding spaces. Nothing is guessed beyond that: no fuzzy
 * match, no translation, and this tool never creates a category.
 *
 * What matches NOTHING goes back to the caller (`categories_unmatched`) with
 * the names it could have used (`categories_available`), so a wrong guess is
 * fixed in one call instead of a `minddy_list_categories` round trip that
 * agents skip. The core drops unknown ids silently
 * ([create-issue.ts](../create-issue.ts)), so an invented name used to vanish
 * while the agent believed the category was set.
 *
 * The project's categories are read at most once per call, which matters for
 * a call that resolves many sets (sub-issues, one per issue of a bulk update).
 */
function categoryResolver(projectId: string) {
  let rowsPromise: Promise<
    { rows: Array<{ id: string; name: string }> } | { error: ToolResult }
  > | null = null;
  const load = () =>
    (rowsPromise ??= (async () => {
      const { data, error } = await categoryStore(getServiceClient())
        .select("id, name")
        .eq("project_id", projectId)
        .order("position", { ascending: true });
      if (error) return { error: fail("database_error", error.message) };
      return {
        rows: (data ?? []).map((c) => ({
          id: c.id as string,
          name: c.name as string,
        })),
      };
    })());
  const resolve = async (
    ids: string[] | undefined,
    names: string[] | undefined,
  ): Promise<ResolvedCategoryRefs | { error: ToolResult }> => {
    if (!ids?.length && !names?.length) {
      return { ids: [], unmatched: [], available: [] };
    }
    const loaded = await load();
    if ("error" in loaded) return loaded;
    return {
      ...matchCategoryRefs(loaded.rows, ids, names),
      available: loaded.rows.map((c) => c.name),
    };
  };
  /** Names of category ids of this project, in display order; unknown ids are dropped. */
  const namesOf = async (ids: string[]): Promise<string[]> => {
    if (ids.length === 0) return [];
    const loaded = await load();
    if ("error" in loaded) return [];
    const wanted = new Set(ids);
    return loaded.rows.filter((c) => wanted.has(c.id)).map((c) => c.name);
  };
  return Object.assign(resolve, { namesOf });
}

function matchCategoryRefs(
  rows: Array<{ id: string; name: string }>,
  ids: string[] | undefined,
  names: string[] | undefined,
): { ids: string[]; unmatched: string[] } {
  const knownIds = new Set(rows.map((c) => c.id));
  const byName = new Map(
    rows.map((c) => [c.name.trim().toLowerCase(), c.id]),
  );

  const resolved = new Set<string>();
  const unmatched: string[] = [];
  for (const id of ids ?? []) {
    if (knownIds.has(id)) resolved.add(id);
    else unmatched.push(id);
  }
  for (const name of names ?? []) {
    const hit = byName.get(name.trim().toLowerCase());
    if (hit) resolved.add(hit);
    else unmatched.push(name);
  }
  return { ids: [...resolved], unmatched };
}

/** A relation requested when creating an issue: the target is an existing
 issue, or `sub:N`, the Nth sub-issue of the SAME call. */
const RELATION_INPUT = z.object({
  relation: z
    .enum(RELATION_TYPE_VALUES)
    .describe("Relation type, from THIS issue's point of view."),
  target: z
    .string()
    .describe(
      "The other issue: UUID, identifier ('MIND-42'), bare number, or 'sub:N' " +
        "— the Nth sub-issue of this same call, 1-based. 'sub:N' is what lets a " +
        "breakdown wire its own dependencies in one pass, before the sub-issues " +
        "have identifiers.",
    ),
});

type RelationInput = z.infer<typeof RELATION_INPUT>;

/**
 * The relations requested at creation, written AFTER every issue exists.
 *
 * Two reasons not to write them as they come: a sub-issue can block one
 * created later in the same call (`sub:3` from `sub:1`), and a failed relation
 * must not undo anything, since the issue is written. Hence the result:
 * `relations` for what was written, `relations_failed` for what was not,
 * never an error.
 */
async function applyCreatedRelations(
  scope: { userId: string; keyId: string | null; access: ProjectAccess },
  requests: Array<{
    source: { id: string; identifier: string };
    input: RelationInput;
  }>,
  subsByIndex: Map<number, { id: string; identifier: string }>,
): Promise<{
  applied: Array<{ issue: string; relation: string; target: string }>;
  failed: Array<{
    issue: string;
    relation: string;
    target: string;
    error: string;
  }>;
}> {
  const applied: Array<{ issue: string; relation: string; target: string }> =
    [];
  const failed: Array<{
    issue: string;
    relation: string;
    target: string;
    error: string;
  }> = [];

  for (const { source, input } of requests) {
    const subMatch = /^sub:(\d+)$/i.exec(input.target.trim());
    let target: { id: string; identifier: string } | null = null;
    if (subMatch) {
      target = subsByIndex.get(Number(subMatch[1])) ?? null;
      if (!target) {
        failed.push({
          issue: source.identifier,
          relation: input.relation,
          target: input.target,
          error: `'${input.target}' does not name a sub-issue of this call (they are 1-based, and one may have failed to be created).`,
        });
        continue;
      }
    } else {
      const resolved = await resolveIssueRef(scope.access, input.target);
      if ("error" in resolved) {
        failed.push({
          issue: source.identifier,
          relation: input.relation,
          target: input.target,
          error: `Issue '${input.target}' not found in this project.`,
        });
        continue;
      }
      target = { id: resolved.issue.id, identifier: resolved.issue.identifier };
    }

    if (target.id === source.id) {
      failed.push({
        issue: source.identifier,
        relation: input.relation,
        target: input.target,
        error: "An issue can't be related to itself.",
      });
      continue;
    }

    const result = await addIssueRelation({
      projectId: scope.access.project.id,
      actorId: scope.userId,
      sourceId: source.id,
      targetId: target.id,
      type: input.relation,
      mcpKeyId: scope.keyId,
    });
    if (result.ok) {
      applied.push({
        issue: source.identifier,
        relation: input.relation,
        target: target.identifier,
      });
    } else {
      failed.push({
        issue: source.identifier,
        relation: input.relation,
        target: target.identifier,
        error: coreMessage(result, "relation failed"),
      });
    }
  }
  return { applied, failed };
}

interface DiscoveryToolConfig {
  description?: string;
  annotations?: DiscoveryAnnotations;
  [key: string]: unknown;
}

/** The project a tool call names, when its `project_id` argument is a UUID. */
export function toolProjectId(input: unknown): string | null {
  if (!input || typeof input !== "object") return null;
  const value = (input as Record<string, unknown>).project_id;
  return typeof value === "string" && isUuid(value) ? value : null;
}

/**
 * Wraps `registerTool` so every minddy tool gets the same edge, whatever
 * module registers it:
 *
 * - its declared project capability (MIN-693): registering a tool missing
 *   from `MCP_TOOL_CAPABILITIES` throws, and the handler runs inside that
 *   capability, which `requireProject`/`resolveProject` enforce against the
 *   caller's live role;
 * - the project a limited connection reaches (MIN-1215): its calls run
 *   inside that limit, which `resolveProject` enforces, and the personal
 *   tools that span the account refuse it;
 * - mentions written without a label (MIN-872), the connected user as the
 *   actor of its writes in the event journal (MIN-926), and mentions read
 *   back with each target's current label (MIN-734);
 * - one `mcp_tool_called` event per call (MIN-78): tool name, duration and
 *   outcome, never the arguments, which carry issue titles and descriptions.
 *   No browser takes part in an MCP call, so this is the only analytics
 *   signal of agent usage;
 * - the compact discovery description unless the full one is asked for.
 */
function withMinddyToolEdge(
  server: McpServer,
  descriptions: RegisterMinddyToolsOptions["descriptions"],
): McpServer {
  const register = server.registerTool.bind(server) as (
    name: string,
    config: DiscoveryToolConfig,
    handler: (...args: unknown[]) => Promise<ToolResult>,
  ) => unknown;

  const registerTool = (
    name: string,
    config: DiscoveryToolConfig,
    handler: (...args: unknown[]) => unknown,
  ) => {
    const capability = mcpToolCapability(name);
    if (!capability) {
      throw new Error(
        `MCP tool ${name} has no capability in MCP_TOOL_CAPABILITIES.`,
      );
    }
    const announced =
      descriptions === "full"
        ? config
        : {
            ...config,
            description: compactToolDescription(
              config.description,
              config.annotations,
            ),
          };

    return register(name, announced, async (...args: unknown[]) => {
      const [input, ...rest] = args;
      const extra = (args[args.length - 1] ?? {}) as ToolExtra;
      const userId = getUserId(extra);
      const rawKeyId = extra.http?.authInfo?.extra?.keyId;
      const keyId = typeof rawKeyId === "string" ? rawKeyId : null;
      const rawLimit = extra.http?.authInfo?.extra?.projectId;
      const limit = typeof rawLimit === "string" && rawLimit ? rawLimit : null;
      const startedAt = Date.now();
      let outcome = "ok";
      try {
        if (limit && capability === "user" && !PROJECT_LIMITED_USER_TOOLS.has(name)) {
          outcome = "error";
          return fail("forbidden",
            "This connection reaches one project only, and this tool spans your whole account.");
        }
        const run = () =>
          runWithProjectLimit(limit, () =>
            runWithToolCapability(capability, () =>
              handler(withoutMentionLabels(input), ...rest),
            ));
        const result = (
          userId
            ? await withEventActor({ kind: "user", userId }, async () => run())
            : await run()
        ) as ToolResult;
        const read = userId ? await mentionsForReader(result, userId, limit) : result;
        // Tools do not throw: they return `fail(...)`, marked isError.
        if (read?.isError) outcome = "error";
        return read;
      } catch (err) {
        outcome = "exception";
        throw err;
      } finally {
        const durationMs = Date.now() - startedAt;
        // The agent is read after the response (MIN-1189): the call never
        // waits on analytics, and the project id is the only argument kept.
        const projectId = toolProjectId(input);
        captureServerEventAfter(async () => ({
          distinctId: userId ?? "mcp:anonymous",
          event: "mcp_tool_called",
          properties: {
            tool_name: name,
            outcome,
            duration_bucket: durationBucket(durationMs),
            source: "mcp",
            agent: keyId ? (await analyticsAgentForKey(keyId)) ?? "other" : "other",
            ...(projectId ? { project_id: projectId } : {}),
          },
          ...(projectId ? { groups: { project: projectId } } : {}),
        }));
      }
    });
  };

  // A proxy rather than a mutation: the server belongs to `mcp-handler`,
  // whose methods are not rewritten in place.
  return new Proxy(server, {
    get(target, prop, receiver) {
      if (prop === "registerTool") return registerTool;
      // `Reflect.get` is the only access that passes `receiver`, so a getter
      // on the server keeps its `this`; `target[prop]` would lose it.
      // oxlint-disable-next-line anti-slop/no-reflect-get
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as McpServer;
}

export interface RegisterMinddyToolsOptions {
  /** Full descriptions are reserved for generated reference documentation. */
  descriptions?: "compact" | "full";
}

export function registerMinddyTools(
  rawServer: McpServer,
  options: RegisterMinddyToolsOptions = {},
): void {
  const server = withMinddyToolEdge(rawServer, options.descriptions);

  // Page (MIN-273), trash, agent conversation, project folder, MCP connection and project setup
  // tools live in their own modules but register through this server, which gives them the same
  // edge and their place in the public catalog (lib/server/mcp/catalog.ts).
  registerPageTools(server);
  registerTrashTools(server);
  registerAgentConversationTools(server);
  registerCodeFolderTools(server);
  registerMcpConnectionTools(server);
  registerWorkflowTools(server);
  registerSecretTools(server);
  registerProjectSetupTools(server);

  // ── Reads ─────────────────────────────────────────────────────────────

  // The agent setup (MIN-1101): the prompt copied from minddy sends an agent
  // here once it is connected. Static, so every agent gets the same text.
  server.registerTool(
    "minddy_get_setup_guide",
    {
      title: "Get setup guide",
      description:
        "Return the setup that makes minddy the shared memory of the user's " +
        "projects for you: a `guide` to follow with them now, and a versioned " +
        "`memory_block` of standing instructions to save in your persistent " +
        "instructions, so you read and update their pages and issues as you " +
        "work. Call it when a prompt asks you to set up minddy, or to check " +
        "whether your saved block is current.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async (_args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      return ok(agentSetupGuide());
    },
  );

  server.registerTool(
    "minddy_list_projects",
    {
      title: "List projects",
      description:
        "List every minddy project the API key's owner can access (owned or member). " +
        "Returns each project's id (UUID to pass as project_id elsewhere), name, key " +
        "(the issue-identifier prefix, e.g. 'MIND' in 'MIND-42'), your role " +
        "('owner', 'member', or 'reader', which is read-only) and its category " +
        "names in display order: the only values category_names accepts.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async (_args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;

      const service = getServiceClient();
      const { data: memberships, error: memberError } = await service
        .from("project_members")
        .select("project_id, role")
        .eq("user_id", auth.userId);
      if (memberError) return fail("database_error", memberError.message);

      const memberIds = (memberships ?? []).map((m) => m.project_id as string);
      const memberRoles = new Map(
        (memberships ?? []).map((m) => [m.project_id as string, m.role]),
      );
      let query = service
        .from("projects")
        .select("id, name, key, owner_id, encrypted_content, encryption_version")
        .is("deleted_at", null)
        .order("created_at", { ascending: true });
      query = memberIds.length
        ? query.or(`owner_id.eq.${auth.userId},id.in.(${memberIds.join(",")})`)
        : query.eq("owner_id", auth.userId);

      const { data: rows, error } = await query;
      if (error) return fail("database_error", error.message);
      // A connection limited to one project (MIN-1215) lists that one only.
      const limit = projectLimit();
      const data = limit ? (rows ?? []).filter((project) => project.id === limit) : rows;

      // Category names ride along (MIN-1095): this is the read an agent makes
      // before writing, and a name it has seen is a name it will not invent.
      const projectIds = (data ?? []).map((p) => p.id as string);
      const categoriesByProject = new Map<string, string[]>();
      if (projectIds.length) {
        const { data: categories, error: categoryError } = await categoryStore(service)
          .select("project_id, name")
          .in("project_id", projectIds)
          .order("position", { ascending: true });
        if (categoryError) return fail("database_error", categoryError.message);
        for (const c of categories ?? []) {
          const list = categoriesByProject.get(c.project_id as string) ?? [];
          list.push(c.name as string);
          categoriesByProject.set(c.project_id as string, list);
        }
      }

      return ok({
        projects: await Promise.all((data ?? []).map(async (p) => ({
          id: p.id,
          name: await decodeProjectName(p, auth.userId),
          key: p.key,
          role: resolveProjectRole(auth.userId, p.owner_id, memberRoles.get(p.id)),
          categories: categoriesByProject.get(p.id as string) ?? [],
        }))),
      });
    },
  );

  server.registerTool(
    "minddy_list_inbox",
    {
      title: "List inbox",
      description:
        "Read the API key owner's inbox with read/unread state, timestamps, actors, " +
        "comment excerpts, and target ids. Use it to answer what the user missed or " +
        "what is waiting for them. Defaults to unread notifications.",
      inputSchema: z.object({
        state: z.enum(INBOX_READ_STATES).optional(),
        category: z.enum(INBOX_READ_CATEGORIES).optional(),
        query: z.string().max(500).optional(),
        limit: z.number().int().min(1).max(100).optional(),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;

      const service = getServiceClient();
      const result = await readInboxNotifications({
        client: service,
        service,
        userId: auth.userId,
      });
      if (result.error) return fail("database_error", result.error);
      return ok(buildInboxToolResult(result.notifications, args));
    },
  );

  server.registerTool(
    "minddy_get_project",
    {
      title: "Get project",
      description:
        "Fetch one project's details: name, key, your role, the count of open " +
        "issues (statuses other than done/canceled/duplicate), and its category " +
        "names in display order: the only values category_names accepts.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const { project } = scope.access;

      const service = getServiceClient();
      const [{ count, error }, { data: categories, error: categoryError }] = await Promise.all([
        issueStore(service).select("id", { count: "exact", head: true })
          .is("deleted_at", null)
          .eq("project_id", project.id)
          .not("status", "in", "(done,canceled,duplicate)"),
        categoryStore(service)
          .select("name")
          .eq("project_id", project.id)
          .order("position", { ascending: true }),
      ]);
      if (error) return fail("database_error", error.message);
      if (categoryError) return fail("database_error", categoryError.message);

      return ok({
        project: {
          id: project.id,
          name: project.name,
          key: project.key,
          role: scope.access.role,
          open_issues: count ?? 0,
          categories: (categories ?? []).map((c) => c.name as string),
          created_at: project.created_at,
        },
      });
    },
  );

  server.registerTool(
    "minddy_list_issues",
    {
      title: "List issues",
      description:
        "List or search a project's issues, newest-updated first. Pass `query` to " +
        "search by text, identifier ('MIND-42') or number; otherwise filters apply. " +
        "Closed issues (done/canceled/duplicate) are hidden unless include_done is " +
        "true or an explicit status filter names them. response_format 'detailed' " +
        "adds assignee/objective/category names and a truncated description; " +
        "'concise' (default) keeps rows compact. has_more tells you to paginate " +
        "with offset.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        query: z
          .string()
          .optional()
          .describe(
            "Text search (title/description) or exact identifier/number. Text matches come first; a descriptive query may add issues found by meaning, marked match: \"semantic\".",
          ),
        status: z
          .array(z.enum(ISSUE_STATUSES))
          .optional()
          .describe(
            "Only these statuses (overrides the closed-issues default).",
          ),
        assignee_id: z
          .string()
          .nullable()
          .optional()
          .describe("Member user_id, or null for unassigned issues."),
        objective_id: z.string().uuid().optional(),
        category_id: z.string().uuid().optional(),
        include_done: z.boolean().optional(),
        limit: z
          .number()
          .int()
          .min(1)
          .max(200)
          .optional()
          .describe("Default 50."),
        offset: z.number().int().min(0).optional(),
        response_format: z.enum(["concise", "detailed"]).optional(),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const ctx = mcpReadCtx(scope.access, scope.userId);
      const detailed = args.response_format === "detailed";

      if (typeof args.query === "string" && args.query.trim()) {
        const r = await searchIssues(ctx, {
          query: args.query,
          limit: args.limit,
        });
        if ("error" in r) return fail("invalid_params", r.error);
        const issues = detailed
          ? await withNames(r.issues, scope.access)
          : r.issues;
        return ok({ issues, has_more: false });
      }

      const r = await listIssues(ctx, {
        ...args,
        include_description: detailed,
      });
      if ("error" in r) return fail("database_error", r.error);
      const issues = detailed
        ? await withNames(r.issues, scope.access)
        : r.issues;
      return ok({ issues, has_more: r.has_more });
    },
  );

  server.registerTool(
    "minddy_get_issue",
    {
      title: "Get issue",
      description:
        "Fetch one issue in full: every field (title, description, status, priority, " +
        "effort, assignee, objective, due date, parent), its implementation plan " +
        "(raw markdown, plan_progress, and plan_tasks: each task's task_index for " +
        "minddy_update_plan_task, state and first words), comments with author names, " +
        "resource metadata — files, links AND pages of the wiki (id + kind, file " +
        "name/type/size, url, or page_id + live title, on the issue and on each " +
        "comment; add one with " +
        "minddy_add_resource, read one with minddy_get_resource) —, sub-issues " +
        "(identifier, title, status, priority, effort, dates and plan_progress; read " +
        "one by its identifier for its description and plan), " +
        "its `relations` (the issues it blocks, is blocked_by, or is related to, " +
        "each with identifier/title/status — that is the order of work; write " +
        "them with minddy_link_issues), " +
        "and the last " +
        "activity events (status changes, reassignments…) with resolved actors: " +
        "'what happened on this issue?'. A task's full text is only in `plan`: " +
        "task_index counts its checkboxes in order from 0. It also carries `linked_feedback` — the " +
        "user requests from the feedback board this issue implements (title, " +
        "status, vote_count, comment_count). That is the WHY behind the work, in " +
        "the users' own words: when an issue carries one, read it with " +
        "minddy_get_feedback before deciding what to build, especially if it has " +
        "comments — people qualify their request there. It carries `code_work` " +
        "when commits or branches name the issue (pushed with or without a pull " +
        "request): each commit's sha, title, url, authors, `closes` and " +
        "`in_pull_request`, plus `commit_count`. A commit there means the work " +
        "reached the repository, whatever the status says. Pass `brief` when a prompt " +
        "asks for it ('plan', 'implement', 'verify', 'comments' or 'custom'): the " +
        "result then starts with a `brief`, the procedure minddy wants followed " +
        "for that task on this issue (plan status, branch guidance, conventions, " +
        "what to save and report). Follow it; without the parameter, no brief is " +
        "returned. To read an issue AGAIN, pass `include` with the parts you need " +
        "(['comments'], ['plan']…): the issue's fields and plan_progress always come, and " +
        "`omitted` names the parts left out, which are not empty but unread.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        brief: z
          .enum(ISSUE_BRIEF_ACTIONS)
          .optional()
          .describe(
            "The task a prompt sent you to do on this issue. Returns its procedure as `brief`, to follow.",
          ),
        include: z
          .array(z.enum(ISSUE_READ_PARTS))
          .min(1)
          .optional()
          .describe(
            "Return only these parts besides the issue's fields, to read an issue again " +
              "at a lower cost. `omitted` lists the others. Omit to read everything.",
          ),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      const r = await getIssue(mcpReadCtx(scope.access, scope.userId), {
        issue_id: ref.issue.id,
      });
      if ("error" in r) return fail("issue_not_found", r.error);

      const wants = (part: IssueReadPart) => !args.include || args.include.includes(part);
      const activity = wants("activity")
        ? await recentActivity({ issue_id: ref.issue.id }, scope.userId, scope.access.project.id)
        : null;

      const plan = r.issue.plan;
      const parsed = typeof plan === "string" && plan ? parsePlan(plan) : null;
      const brief = args.brief
        ? await issueBriefFor(
            r.issue as unknown as Issue,
            scope.access.project,
            args.brief,
            scope.userId,
          )
        : null;
      const { description, plan: planText, ...fields } = r.issue;
      const { issue: _issue, comments, sub_issues, relations, linked_feedback, code_work, duplicate_of, ...rest } = r;
      const omitted = ISSUE_READ_PARTS.filter((part) => !wants(part));
      return okWithImages({
        // First, so an agent reads the procedure before the data it applies to.
        ...(brief ? { brief } : {}),
        ...(omitted.length > 0 ? { omitted } : {}),
        issue: {
          ...fields,
          ...(wants("description") ? { description } : {}),
          ...(wants("plan") ? { plan: planText } : {}),
        },
        ...(wants("comments") ? { comments } : {}),
        ...(wants("sub_issues") ? { sub_issues: sub_issues.map(linkedIssueSummary) } : {}),
        ...(duplicate_of ? { duplicate_of: linkedIssueSummary(duplicate_of) } : {}),
        ...(wants("relations") ? { relations } : {}),
        ...(linked_feedback && wants("feedback") ? { linked_feedback } : {}),
        ...(code_work && wants("code_work") ? { code_work } : {}),
        ...rest,
        ...(activity ? { activity } : {}),
        ...(parsed && wants("plan_tasks") ? { plan_tasks: planTaskList(parsed, MCP_TASK_LABEL_MAX) } : {}),
        ...(parsed ? { plan_progress: parsed.progress } : {}),
      });
    },
  );

  server.registerTool(
    "minddy_get_pull_request",
    {
      title: "Get pull request",
      description:
        "Read a pull request linked to an issue, with its CI checks, diffs and review " +
        "comments: the one `pull_request` names, otherwise the live or most recently updated " +
        "one. `other_pull_requests` lists the issue's others. Returns its id (the one a mention takes), number, url, " +
        "state (open/merged/closed), whether it is still a draft, its CI checks " +
        "(aggregate state, how many pass, and the failing ones by name), " +
        "title, description, head/base branches, the " +
        "per-file diffs (patches, truncated past ~4000 chars), and the review comments " +
        "anchored to lines of code. 'checks: null' means they could not be read, not " +
        "that they pass. Each review comment thread carries its file, its " +
        "line and side (RIGHT = the new file, LEFT = the old one), the diff snippet it " +
        "was written against, and its replies; 'outdated: true' means the code it " +
        "pointed at has since changed, so only the snippet says what it referred to. " +
        "'resolved: true' means the thread was marked resolved on the forge — the " +
        "point is settled, read it for the decision it records rather than acting on " +
        "it again; 'resolved: false' also covers 'the forge did not say'. " +
        "Use it to review a PR, explain what it changes, or act on the review feedback. " +
        "Fails if the issue has no linked PR, or if the project has no linked " +
        "repository.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        pull_request: z
          .union([z.string(), z.number()])
          .optional()
          .describe("Which of the issue's pull requests: its number (42, '#42', '!42') or its forge URL."),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      let rows;
      try {
        rows = (await listPullRequestsForIssues([ref.issue.id])).get(ref.issue.id) ?? [];
      } catch (e) {
        return fail("database_error", (e as Error).message);
      }
      if (rows.length === 0) {
        return fail(
          "pull_request_not_found",
          `Issue '${ref.issue.identifier}' has no pull request linked yet.`,
        );
      }

      // An issue keeps the pull requests of a repository its project unlinked:
      // only those of the repositories linked today are read, listed or named.
      let repos;
      try {
        repos = await reposForProject(scope.access.project.id);
      } catch (e) {
        return fail("database_error", (e as Error).message);
      }
      if (repos.length === 0) return fail("no_repository", PR_RESOLVE_FAILURE_TEXTS.no_repository);
      const repoOf = (row: PullRequestRow) => repos.find((repo) => isPullRequestOf(row, repo));
      rows = rows.filter(repoOf);
      let linked = currentPullRequest(rows);
      if (linked && args.pull_request !== undefined) {
        const number = parsePullRequestRef(args.pull_request);
        if (number == null) return fail("invalid_params", PR_RESOLVE_FAILURE_TEXTS.invalid_ref);
        const named = rows.filter((row) => row.number === number &&
          pullRequestUrlMatchesRepo(args.pull_request, { provider: rowProvider(row), repoFullName: row.repo_full_name }));
        if (named.length > 1) {
          return fail("pull_request_ambiguous",
            `Pull requests of several repositories have the number ${number}: pass one of ${named.map((row) => row.url).join(", ")}.`);
        }
        linked = named[0] ?? null;
        if (!linked) {
          return fail(
            "pull_request_not_found",
            `Pull request #${number} is not linked to '${ref.issue.identifier}'. Linked: ${rows.map((row) => repos.length > 1 ? row.url ?? `${row.repo_full_name}#${row.number}` : `#${row.number}`).join(", ")}.`,
          );
        }
      }
      const repo = linked && repoOf(linked);
      if (!linked || !repo) {
        return fail(
          "pull_request_not_found",
          `The pull request of '${ref.issue.identifier}' is not in a repository this project links.`,
        );
      }
      let target;
      try {
        target = await resolveLinkedRepository(scope.access.project.id, repo);
      } catch (e) {
        return forgeFailure("git_link_invalid", e);
      }
      if (!target) return fail("no_repository", `minddy can no longer reach ${repo.repoFullName}.`);
      const prNumber = linked.number;
      const others = rows.filter((row) => row.id !== linked.id);

      try {
        const read = await readPullRequestFromForge(forgeFor(target), target, prNumber, { conversation: false });
        const pr = read.pullRequest;
        return ok({
          pull_request: {
            // What `mention:pull_request/<id>` takes (MIN-1325).
            id: linked.id,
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
                    // What the forge says about the failure, when it says it:
                    // enough to know what to fix without opening the link.
                    .map((c) => ({
                      name: c.name,
                      url: c.url,
                      description: c.description,
                    })),
                }
              : null,
            repository: target.repoFullName,
            issue: { id: ref.issue.id, identifier: ref.issue.identifier },
            files: read.files.map(pullRequestFileView),
            files_truncated: read.filesTruncated,
            review_comments: read.threads.map((thread) => reviewThreadView(thread, { withUrl: true })),
          },
          ...(others.length > 0
            ? {
                other_pull_requests: others.map((row) => ({
                  id: row.id, number: row.number, url: row.url, state: row.state, title: row.title,
                  repository: row.repo_full_name,
                })),
              }
            : {}),
        });
      } catch (e) {
        return forgeFailure("github_error", e);
      }
    },
  );

  server.registerTool(
    "minddy_link_pull_request",
    {
      title: "Link pull request to issue",
      description:
        "Attach an existing pull request of a repository the project links to a minddy " +
        "issue, when it was not attached on its own. A PR normally finds its issue by " +
        "CONVENTION at ingestion — the issue identifier in the branch name, the title, or a " +
        "closing line ('Fixes MIND-42') of the description — so use this tool only for a PR " +
        "that followed none of them and shows up with no issue. " +
        "Identify the PR by number ('42', '#42', '!42' for a GitLab merge request) or by " +
        "pasting its forge URL. A number found in several linked repositories fails with " +
        "'pull_request_ambiguous': pass the URL. " +
        "Attaching also ALIGNS the issue's status: in_review while any linked PR is open, " +
        "otherwise in_progress while one is a draft, otherwise the state of this PR " +
        "(merged → done, closed → todo); `issue_status` in the response says which. " +
        "A PR may carry multiple issues, and an issue multiple PRs, live ones included. Re-linking " +
        "the same PR to the same issue is not an error, it just reports 'already: true'.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        pull_request: z
          .union([z.string(), z.number()])
          .describe(
            "The pull request to attach: its number (42), '#42', '!42' for a GitLab " +
              "merge request, or its full URL on the forge.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      const found = await resolveProjectPullRequest({
        projectId: scope.access.project.id,
        ref: args.pull_request,
        userId: scope.userId,
      });
      if ("error" in found) {
        return fail(PR_RESOLVE_FAILURE_CODES[found.error], PR_RESOLVE_FAILURE_TEXTS[found.error]);
      }

      const result = await linkPullRequestToIssue({
        pr: found.pr,
        issue: { id: ref.issue.id, projectId: scope.access.project.id },
        actorId: scope.userId,
      });
      if (!result.ok) return fail(result.code, PR_LINK_REFUSAL_TEXTS[result.code]);

      return ok({
        linked: true,
        already: result.already,
        pull_request: {
          id: found.pr.id,
          number: found.pr.number,
          url: found.pr.url,
          state: found.pr.state,
          title: found.pr.title,
          repository: found.pr.repo_full_name,
        },
        issue: { id: ref.issue.id, identifier: ref.issue.identifier },
        issue_status: result.status,
      });
    },
  );

  /** The pull request a commit refusal sends the agent to. */
  const owningPullRequest = (pr: OwningPullRequest | undefined) =>
    pr ? { pull_request: { number: pr.number, url: pr.url } } : {};

  server.registerTool(
    "minddy_link_commit",
    {
      title: "Link commit to issue",
      description:
        "Attach a commit of a repository the project links to an issue when its message " +
        "did not name it (a commit naming 'MIND-42' attaches on its own). " +
        COMMIT_OR_PULL_REQUEST_RULE + " Give its SHA (7+ characters) or forge URL. Like a " +
        "pushed commit, the link starts the issue, and a closing commit on the default " +
        "branch completes it. Re-linking reports 'already: true'.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        commit: z
          .string()
          .describe(
            "The commit: its SHA, full or abbreviated (at least 7 characters), or the URL of " +
              "its page on the forge.",
          ),
        closes: z
          .boolean()
          .optional()
          .describe(
            "True when this commit completes the issue although its message has no closing " +
              "line. On the default branch, the issue then moves to done.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      try {
        const result = await linkCommitToIssue({
          issue: { id: scope.issue.id, projectId: scope.access.project.id },
          ref: args.commit,
          closes: args.closes === true,
          actorId: scope.userId,
          origin: { viaMcp: true, apiKeyId: scope.keyId },
        });
        if (!result.ok) {
          return failWith(result.code, COMMIT_REFUSAL_MESSAGES[result.code],
            owningPullRequest(result.pullRequest));
        }
        return ok({
          linked: true,
          already: result.already,
          commit: {
            sha: result.commit.sha,
            title: result.commit.title,
            url: result.commit.url,
            on_default_branch: result.commit.onDefaultBranch,
            closes: result.commit.closes,
          },
          issue: { id: scope.issue.id, identifier: scope.issue.identifier },
          issue_status: result.status,
        });
      } catch (e) {
        return forgeFailure("forge_error", e);
      }
    },
  );

  server.registerTool(
    "minddy_unlink_commit",
    {
      title: "Unlink commit from issue",
      description:
        "Detach a commit from an issue, by SHA or forge URL. The status stays. A commit " +
        "of a pull request is refused: unlink the pull request.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        commit: z
          .string()
          .describe("The linked commit: its SHA, full or abbreviated, or its forge URL."),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      try {
        const result = await unlinkCommitFromIssue({
          issue: { id: scope.issue.id, projectId: scope.access.project.id },
          ref: args.commit,
          actorId: scope.userId,
          origin: { viaMcp: true, apiKeyId: scope.keyId },
        });
        if (!result.ok) {
          return failWith(result.code, COMMIT_REFUSAL_MESSAGES[result.code],
            owningPullRequest(result.pullRequest));
        }
        return ok({
          unlinked: true,
          commit: { sha: result.sha },
          issue: { id: scope.issue.id, identifier: scope.issue.identifier },
        });
      } catch {
        return fail("database_error", "Could not unlink the commit.");
      }
    },
  );

  server.registerTool(
    "minddy_list_members",
    {
      title: "List members",
      description:
        "List a project's members (owner included) with their user_id, display name " +
        "and role. Use user_id for assignee_id in create/update tools.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const r = await listMembers(
        mcpReadCtx(scope.access, scope.userId),
        scope.access.project.owner_id,
      );
      if ("error" in r) return fail("database_error", r.error);
      return ok(r);
    },
  );

  server.registerTool(
    "minddy_get_project_stats",
    {
      title: "Get project statistics",
      description: "Read a project's statistics, read-only \u2014 the numbers of its General settings: issue count per status; open, overdue, unassigned and stalled counts (stalled = in progress or in review with no change for stalled_after_days days); the overdue and stalled issues themselves (identifier, title, assignee_id, due date or last change, most urgent first, up to 25 each); the momentum (issues completed over the last 28 days against the 28 before, created minus completed); the median lead time from creation to done over 90 days; issues created and completed per week over 12 weeks; the top contributors over 90 days; and, when pull requests are linked to its issues, merged/open/closed counts, median hours to merge and merges per week. Use it when asked how the project is doing, what is late or stuck, or about its pace. Read-only: it changes nothing.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const r = await readProjectStats(mcpReadCtx(scope.access, scope.userId), {
        ownerId: scope.access.project.owner_id,
      });
      if ("error" in r) return fail("database_error", r.error);
      return ok(r);
    },
  );

  server.registerTool(
    "minddy_list_categories",
    {
      title: "List categories",
      description:
        "List a project's categories (labels) in their display order, the " +
        "order of every category picker and filter (change it with " +
        "minddy_reorder_categories). Read-only: assign them to issues " +
        "via category_ids in minddy_create_issue / minddy_update_issues.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const { data, error } = await categoryStore(getServiceClient())
        .select("id, name, color")
        .eq("project_id", scope.access.project.id)
        .order("position", { ascending: true });
      if (error) return fail("database_error", error.message);
      return ok({ categories: data ?? [] });
    },
  );

  server.registerTool(
    "minddy_reorder_categories",
    {
      title: "Reorder categories",
      description:
        "Change the display order of a project's categories (labels), the " +
        "order every category picker and filter follows. The listed " +
        "categories come first, in the order given; the others keep their " +
        "relative order after them, so moving one category to the top takes " +
        "just its id. Read the ids and current order with " +
        "minddy_list_categories. Returns the complete new order.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        category_ids: z
          .array(z.string().uuid())
          .min(1)
          .describe("Distinct category UUIDs (minddy_list_categories), in the wanted order."),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const result = await reorderCategories({
        projectId: scope.access.project.id,
        actorId: scope.userId,
        categoryIds: args.category_ids,
      });
      if (!result.ok) {
        if (result.errorKey === "invalidRequest") {
          return fail("invalid_params", "category_ids must be distinct category ids of this project.");
        }
        if (result.errorKey === "categoryNotFound") {
          return fail("not_found", "A category id is not in this project.");
        }
        if (result.status === 403) return fail("forbidden", "This project is read-only for you.");
        return coreFail(result);
      }
      return ok({
        categories: result.categories.map(({ id, name, color }) => ({ id, name, color })),
      });
    },
  );

  server.registerTool(
    "minddy_list_objectives",
    {
      title: "List objectives",
      description:
        "List a project's objectives (issue groups with a shared goal): id, name, " +
        "a TRUNCATED description, " +
        `status (${OBJECTIVE_STATUS_VALUES.join("/")}), lead, target date, ` +
        "progress: { done, total, percent } computed from linked issues — done " +
        "counts every closed status (done/canceled/duplicate), percent is " +
        "effort-weighted, same as the UI's progress bar. Plus, when " +
        "present, the objective's own resources — files, links AND pages of the " +
        "wiki (id + kind, file name/type/size, url, or page_id; read one with " +
        "minddy_get_resource). " +
        "minddy_get_objective opens ONE of them in full: the whole description, " +
        "its issues, and its comment thread.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const service = getServiceClient();
      const [
        { data, error },
        { data: linkedIssues, error: issuesError },
        { data: attachmentRows },
      ] = await Promise.all([
        objectiveStore(service)
          .select(
            "id, name, description, status, lead_user_id, target_date, color",
          )
          .is("deleted_at", null)
          .eq("project_id", scope.access.project.id)
          .order("created_at", { ascending: true }),
        // One row per objective, status and effort (MIN-910), not per ticket.
        service.rpc("objective_issue_tally", { p_project_id: scope.access.project.id }),
        // Objective-level resources (comment_id null) — metadata only; a
        // file's bytes come from minddy_get_resource by id.
        selectObjectiveResourceRows(service, scope.access.project.id),
      ]);
      if (error) return fail("database_error", error.message);
      if (issuesError) return fail("database_error", issuesError.message);

      const resourcesByObjective = await groupObjectiveResources(
        attachmentRows, scope.access.project.id, scope.userId);

      // Progress: done/total stay raw issue counts for the label, but percent
      // is weighted by effort in Fibonacci points (effortToPoints) with
      // partial credit by status, the same calculation as objectiveProgress
      // in lib/use-objectives-query.ts (MIN-56). `done` counts every closed
      // status (done, canceled, duplicate), as does the percentage, which
      // credits them at 100%: a canceled issue is settled.
      const progress = new Map<
        string,
        {
          done: number;
          total: number;
          totalPoints: number;
          earnedPoints: number;
        }
      >();
      if (!Array.isArray(linkedIssues)) return fail("database_error", "Unable to read objective progress.");
      for (const group of linkedIssues as { objective_id: string; status: IssueStatus; effort: IssueEffort | null; n: number }[]) {
        const entry = progress.get(group.objective_id) ?? {
          done: 0,
          total: 0,
          totalPoints: 0,
          earnedPoints: 0,
        };
        entry.total += group.n;
        if (isClosedStatus(group.status)) entry.done += group.n;
        const points = effortToPoints(group.effort) * group.n;
        entry.totalPoints += points;
        entry.earnedPoints += points * statusCompletionCredit(group.status);
        progress.set(group.objective_id, entry);
      }

      const leads = await fetchAuthUsersById(
        service,
        (data ?? [])
          .map((o) => o.lead_user_id)
          .filter((v): v is string => typeof v === "string"),
      );
      return ok({
        objectives: (data ?? []).map((o) => {
          const p = progress.get(o.id as string) ?? {
            done: 0,
            total: 0,
            totalPoints: 0,
            earnedPoints: 0,
          };
          const atts = resourcesByObjective.get(o.id as string);
          return {
            ...o,
            // Truncated: a list is for CHOOSING. minddy_get_objective has the
            // whole document, and twenty complete descriptions would drown the
            // one the caller wants.
            description: truncate(
              o.description as string | null,
              MAX_LIST_DESCRIPTION_CHARS,
            ),
            lead_name: o.lead_user_id
              ? displayName(toNamed(leads.get(o.lead_user_id)), "User")
              : null,
            progress: {
              done: p.done,
              total: p.total,
              percent:
                p.totalPoints === 0
                  ? 0
                  : Math.round((p.earnedPoints / p.totalPoints) * 100),
            },
            ...(atts ? { resources: atts } : {}),
          };
        }),
      });
    },
  );

  server.registerTool(
    "minddy_get_objective",
    {
      title: "Get objective",
      description:
        "Fetch ONE objective in full — the counterpart of minddy_get_issue: its " +
        "linked_feedback (requests associated with this objective), " +
        "whole description (the goal, not the truncated line " +
        "minddy_list_objectives shows), status, lead, target date, weighted " +
        "progress, the ISSUES it groups (identifier, title, status, priority, " +
        "effort, assignee), its RELATIONS (MIN-513 — issues or objectives it " +
        "blocks / is blocked by / is linked to), its resources — files, links " +
        "AND pages of the wiki (read one with minddy_get_resource, attach one " +
        "with minddy_add_resource) —, its COMMENT " +
        "THREAD with author names, and the last activity events with resolved " +
        "actors. Read it before commenting on an objective or reporting on it: " +
        "the thread is where the team already said what it thinks, and the " +
        "issue list is what the progress bar is actually made of.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        objective_id: z
          .string()
          .uuid()
          .describe("Objective UUID (from minddy_list_objectives)."),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const service = getServiceClient();
      const projectId = scope.access.project.id;

      const read = await readObjective(
        service,
        service,
        {
          projectId,
          projectKey: scope.access.project.key,
          objectiveId: args.objective_id,
          actorId: scope.userId,
          columns: "*",
        },
        (objective) => Promise.all([
          issueStore(service).select("id, number, title, status, priority, effort, assignee_id")
            .is("deleted_at", null)
            .eq("objective_id", objective.id)
            .order("number", { ascending: true })
            .then(({ data }) => data ?? []),
          recentActivity({ objective_id: objective.id as string }, scope.userId, projectId),
        ]),
      );
      if (!read.ok) {
        return read.reason === "not_found"
          ? fail("not_found", "Objective not found in this project.")
          : fail("database_error", read.reason === "database_error" ? read.message : "Unable to read objective comments.");
      }
      const { objective, extras: [issues, activity] } = read;

      const users = await fetchAuthUsersById(service, [
        ...issues.map((i) => i.assignee_id).filter((v): v is string => typeof v === "string"),
        ...(typeof objective.lead_user_id === "string" ? [objective.lead_user_id] : []),
      ]);

      // Same counts and effort weighting as minddy_list_objectives (and the
      // progress bar in the app).
      let done = 0;
      let totalPoints = 0;
      let earnedPoints = 0;
      for (const issue of issues) {
        if (isClosedStatus(issue.status as IssueStatus)) done += 1;
        const points = effortToPoints(issue.effort as IssueEffort | null);
        totalPoints += points;
        earnedPoints +=
          points * statusCompletionCredit(issue.status as IssueStatus);
      }

      return okWithImages({
        linked_feedback: await listFeedbackForObjective(projectId, args.objective_id),
        objective: {
          ...objective,
          lead_name:
            typeof objective.lead_user_id === "string"
              ? displayName(toNamed(users.get(objective.lead_user_id)), "User")
              : null,
          progress: {
            done,
            total: issues.length,
            percent:
              totalPoints === 0
                ? 0
                : Math.round((earnedPoints / totalPoints) * 100),
          },
          resources: read.resources,
        },
        issues: issues.map((i) => ({
          id: i.id,
          identifier: issueIdentifier(
            scope.access.project.key,
            i.number as number,
          ),
          title: i.title,
          status: i.status,
          priority: i.priority,
          effort: i.effort,
          assignee_id: i.assignee_id,
          assignee_name:
            typeof i.assignee_id === "string"
              ? displayName(toNamed(users.get(i.assignee_id)), "User")
              : null,
        })),
        relations: read.relations,
        comments: read.comments,
        activity,
      });
    },
  );

  // ── Writes ───────────────────────────────────────────────────

  server.registerTool(
    "minddy_create_issue",
    {
      title: "Create issue",
      description:
        "Create an issue in a project. Status defaults to 'backlog' (the issue " +
        "lands directly on the board; the human is driving you). " +
        "FILL THE TICKET. `title` is the only field the schema requires, and a " +
        "ticket carrying nothing else is a ticket someone else has to finish by " +
        "hand — which is the work you were asked to do. Every call: a " +
        "`description` saying WHAT and WHY, an estimated `priority` AND `effort` " +
        "(infer them from the work; 'none'/absent is not an estimate), and the " +
        "project's categories that match, by name via `category_names`: the " +
        "project's own names, as minddy_get_project or minddy_list_projects " +
        "list them, never invented ones. Attach `objective_id` when an objective covers this work " +
        "(minddy_list_objectives), and set `due_date` when a date was named. " +
        "ASSIGNEE: pass the person the human named; on a single-member project " +
        "that person is the owner, always (minddy_list_members says so in one " +
        "call). Otherwise leave it empty rather than picking a colleague nobody " +
        "chose. " +
        "RELATIONS: pass `relations` in this same call whenever the work depends " +
        "on other work — 'blocks', 'blocked_by', 'related'. A backlog whose " +
        "dependencies live only in your head is a backlog nobody can order. " +
        "Set parent to make a sub-issue (one level max; it inherits the " +
        "parent's objective unless objective_id is set). description = WHAT/WHY " +
        "(the problem or feature); plan = HOW (the full implementation plan; see " +
        "the plan field spec). Pass sub_issues to split the work into sub-tickets " +
        "in the same call (the 'plan a feature and break it down' workflow) — " +
        "each carries its own fields and relations, and 'sub:N' targets a sibling " +
        "of the same call. " +
        "Returns the created issue (and sub-issues) with identifiers, plus " +
        "`categories_unmatched` (with `categories_available`, the names that " +
        "exist) and `relations_failed` when something you asked for did not " +
        "land, and `categories_smart_filled` when Smart Fill chose an issue's " +
        "categories because none you gave matched or you gave none.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        title: z.string().min(1),
        description: z
          .string()
          .optional()
          .describe(
            "Markdown. WHAT and WHY — write one on every issue you create." + MCP_MENTIONS_IN_MARKDOWN +
              MCP_IMAGES_IN_MARKDOWN,
          ),
        plan: PLAN_FIELD.optional(),
        status: z.enum(ISSUE_STATUSES).optional().describe("Default: backlog."),
        priority: z
          .enum(ISSUE_PRIORITIES)
          .optional()
          .describe(
            "ALWAYS pass one, estimated from the work when the human did not say. " +
              "Default 'none' means 'nobody has judged this yet'.",
          ),
        effort: z
          .enum(ISSUE_EFFORTS)
          .optional()
          .describe(
            "ALWAYS pass one, estimated from the work (t-shirt size). It is what " +
              "weights the objective's progress bar and fills a cycle.",
          ),
        assignee_id: z
          .string()
          .optional()
          .describe(
            "Member user_id (minddy_list_members). The person the human named; " +
              "on a single-member project, the owner. Never a colleague nobody chose.",
          ),
        objective_id: z
          .string()
          .uuid()
          .optional()
          .describe(
            "The objective this work belongs to (minddy_list_objectives). Attach " +
              "it whenever one covers the ticket.",
          ),
        parent: ISSUE_REF.optional().describe(
          "Parent issue → creates a sub-issue.",
        ),
        due_date: z.string().optional().describe("ISO 8601 date or datetime."),
        recurrence: RECURRENCE_FIELD.optional(),
        recurrence_interval: RECURRENCE_INTERVAL_FIELD.optional(),
        category_ids: z
          .array(z.string().uuid())
          .optional()
          .describe(
            "Category UUIDs (minddy_list_categories). Combines with category_names.",
          ),
        category_names: z
          .array(z.string().min(1))
          .optional()
          .describe(
            "Categories BY NAME, case-insensitive. Use only the project's own " +
              "names (minddy_get_project, minddy_list_projects or " +
              "minddy_list_categories list them); never invent one, no category " +
              "beats a guessed one. Names matching nothing come back in " +
              "`categories_unmatched`, with the valid names in " +
              "`categories_available` (this tool never creates a category).",
          ),
        relations: RELATION_INPUT.array()
          .max(50)
          .optional()
          .describe(
            "Relations of the NEW issue, applied once everything exists. Targets " +
              "are existing issues, or 'sub:N' for a sub-issue of this same call.",
          ),
        sub_issues: z
          .array(
            z.object({
              title: z.string().min(1),
              description: z.string().optional(),
              plan: PLAN_FIELD.optional(),
              status: z.enum(ISSUE_STATUSES).optional(),
              priority: z.enum(ISSUE_PRIORITIES).optional(),
              effort: z.enum(ISSUE_EFFORTS).optional(),
              assignee_id: z.string().optional(),
              due_date: z.string().optional(),
              category_ids: z.array(z.string().uuid()).optional(),
              category_names: z.array(z.string().min(1)).optional(),
              relations: RELATION_INPUT.array()
                .max(50)
                .optional()
                .describe(
                  "Relations of THIS sub-issue. 'sub:N' targets a sibling of the " +
                    "same call (1-based, in the order of this array), so a " +
                    "breakdown states its own order of work: step 2 is " +
                    "blocked_by 'sub:1'.",
                ),
            }),
          )
          .min(1)
          .max(50)
          .optional()
          .describe(
            "Sub-issues created under the new issue, in order. They inherit its " +
              "objective. Fill them like the parent — priority, effort, " +
              "categories, and the relations that order them. Incompatible with " +
              "parent (nesting is one level max).",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;

      let parentId: string | undefined;
      if (args.parent) {
        if (args.sub_issues?.length) {
          return fail(
            "invalid_params",
            "sub_issues can't be combined with parent: nesting is limited to one level.",
          );
        }
        const parent = await resolveIssueRef(scope.access, args.parent);
        if ("error" in parent) return parent.error;
        parentId = parent.issue.id;
      }

      const {
        sub_issues: subInputs,
        relations: relationInputs,
        category_names: categoryNames,
        category_ids: categoryIds,
        ...issueArgs
      } = args;

      // Categories resolved BEFORE creation: names become ids, and what
      // matches nothing is collected to be said (the core would drop it
      // silently), with the names the project does have.
      const resolveCategories = categoryResolver(scope.access.project.id);
      const unmatchedCategories: string[] = [];
      let availableCategories: string[] = [];
      // Categories Smart Fill set because the call gave none that matched: an
      // agent that reads only `categories_unmatched` would not know the issue
      // still carries categories nobody asked for.
      const smartFilledCategories: Array<{ issue: string; categories: string[] }> = [];
      const noteSmartFilled = async (
        identifier: string,
        created: Extract<CreateIssueResult, { ok: true }>,
      ) => {
        if (!created.smartFilled?.includes("category_ids")) return;
        const names = await resolveCategories.namesOf(created.issue.category_ids);
        if (names.length) smartFilledCategories.push({ issue: identifier, categories: names });
      };
      const cats = await resolveCategories(categoryIds, categoryNames);
      if ("error" in cats) return cats.error;
      unmatchedCategories.push(...cats.unmatched);
      if (cats.unmatched.length) availableCategories = cats.available;

      const result = await createIssueForProject({
        projectId: scope.access.project.id,
        projectName: scope.access.project.name,
        actorId: scope.userId,
        input: {
          ...issueArgs,
          ...(cats.ids.length ? { category_ids: cats.ids } : {}),
          ...(parentId ? { parent_id: parentId } : {}),
        },
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      const identifier = issueIdentifier(
        scope.access.project.key,
        result.issue.number as number,
      );
      const created = { id: result.issue.id as string, identifier };
      await noteSmartFilled(identifier, result);

      // Sub-issues: created in order, failures reported one by one; the
      // parent already exists and cannot be rolled back.
      const subIssues: Array<Record<string, unknown>> = [];
      const subIssuesFailed: Array<{ title: string; error: string }> = [];
      // 1-based index → the sub-issue actually created, to resolve 'sub:N'.
      // A failed sub-issue is left out: relations that targeted it come out
      // in `relations_failed` instead of landing on the wrong issue.
      const subsByIndex = new Map<number, { id: string; identifier: string }>();
      const relationRequests: Array<{
        source: { id: string; identifier: string };
        input: RelationInput;
      }> = (relationInputs ?? []).map((input) => ({ source: created, input }));

      for (const [index, sub] of (subInputs ?? []).entries()) {
        const {
          relations: subRelations,
          category_names: subCategoryNames,
          category_ids: subCategoryIds,
          ...subArgs
        } = sub;
        const subCats = await resolveCategories(subCategoryIds, subCategoryNames);
        if ("error" in subCats) return subCats.error;
        unmatchedCategories.push(...subCats.unmatched);
        if (subCats.unmatched.length) availableCategories = subCats.available;

        const subResult = await createIssueForProject({
          projectId: scope.access.project.id,
          projectName: scope.access.project.name,
          actorId: scope.userId,
          input: {
            ...subArgs,
            ...(subCats.ids.length ? { category_ids: subCats.ids } : {}),
            parent_id: result.issue.id,
          },
          mcpKeyId: scope.keyId,
        });
        if (subResult.ok) {
          const subCreated = {
            id: subResult.issue.id as string,
            identifier: issueIdentifier(
              scope.access.project.key,
              subResult.issue.number as number,
            ),
          };
          subsByIndex.set(index + 1, subCreated);
          await noteSmartFilled(subCreated.identifier, subResult);
          subIssues.push({ ...subCreated, title: subResult.issue.title });
          for (const input of subRelations ?? []) {
            relationRequests.push({ source: subCreated, input });
          }
        } else {
          subIssuesFailed.push({
            title: sub.title,
            error: coreMessage(subResult, "create failed"),
          });
        }
      }

      // Relations LAST: a sub-issue can block one created after it in the
      // same call ('sub:3' from 'sub:1').
      const relations = await applyCreatedRelations(
        scope,
        relationRequests,
        subsByIndex,
      );

      return ok({
        issue: { ...result.issue, identifier },
        ...(subInputs?.length
          ? { sub_issues: subIssues, sub_issues_failed: subIssuesFailed }
          : {}),
        ...(relationRequests.length
          ? { relations: relations.applied, relations_failed: relations.failed }
          : {}),
        ...(unmatchedCategories.length
          ? {
              categories_unmatched: [...new Set(unmatchedCategories)],
              categories_available: availableCategories,
            }
          : {}),
        ...(smartFilledCategories.length
          ? { categories_smart_filled: smartFilledCategories }
          : {}),
      });
    },
  );

  server.registerTool(
    "minddy_update_issues",
    {
      title: "Update issues",
      description:
        "Edit 1–50 issues of a project in ONE call. `issues` + `fields` applies " +
        "the same changes to every listed issue (close these five, move them to " +
        "an objective); `updates` adds issues that each get their OWN fields " +
        "([{ issue, fields }]) — triage a whole backlog, re-estimate a batch, " +
        "assign each ticket to a different person. Plan the whole change, then " +
        "send it once instead of one call per issue; the writes run in " +
        "parallel. Only the fields you send change; null clears a nullable " +
        "field. category_ids (and category_names) REPLACE the issue's full " +
        "category set. So do " +
        "description and plan: every field here is a full replacement, which on a " +
        "long text means re-emitting the whole document to change a line, and " +
        "silently dropping whatever another client wrote meanwhile. To change PART " +
        "of a plan or a description, patch it instead — minddy_edit_issue_text " +
        "(rewrite a passage), minddy_append_to_plan (add a block), " +
        "minddy_update_plan_task (flip a checkbox). " +
        "This is also how you FINISH an under-filled ticket: when you touch one " +
        "that has no priority, no effort or no category, set them in the same " +
        "call — you already read it, nobody else will. Relations are not fields: " +
        "wire them with minddy_link_issues. " +
        "Issues are updated independently: one failure does not stop the others, " +
        "so check `failed` in the result (`updated` lists the rest, in input order). " +
        "An issue that a merged pull request or a closing commit on the default " +
        "branch completed stays done: a status that would move it out is not " +
        "written, the other fields are, and `status_kept` says so. Pass " +
        "`reopen: true` only when the user asked to reopen that work.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issues: z
          .array(ISSUE_REF)
          .min(1)
          .max(MAX_BULK_ISSUES)
          .describe("Issues that all receive `fields`."),
        fields: ISSUE_UPDATE_FIELDS.describe(
          "At least one field, applied to every issue of `issues`.",
        ),
        updates: z
          .array(
            z.object({
              issue: ISSUE_REF,
              fields: ISSUE_UPDATE_FIELDS.describe("At least one field."),
            }),
          )
          .min(1)
          .max(MAX_BULK_ISSUES)
          .optional()
          .describe(
            "MORE issues in the same call, each with its OWN fields (the " +
              "first one goes in `issues` + `fields`). List each issue once " +
              "across `issues` and `updates`; at most 50 in all.",
          ),
        reopen: z
          .boolean()
          .optional()
          .describe(
            "Move issues that their pushed or merged code completed out of done. " +
              "Only when the user asked to reopen the work; without it their status stays done.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProjectForIssues(extra, args.project_id, [
        ...args.issues,
        ...(args.updates ?? []).map((u) => u.issue),
      ]);
      if ("error" in scope) return scope.error;

      const sharedRefs = [...new Set(args.issues)];
      const updates = args.updates ?? [];
      if (sharedRefs.length + updates.length > MAX_BULK_ISSUES) {
        return fail(
          "invalid_params",
          `One call edits at most ${MAX_BULK_ISSUES} issues across issues and updates.`,
        );
      }

      const resolveCategories = categoryResolver(scope.access.project.id);
      const prepare = (raw: IssueUpdateFieldsInput) =>
        prepareIssueUpdate(scope.access, raw, resolveCategories);

      // The shared fields keep their historical contract: a field that can't
      // be prepared (an unknown parent, say) refuses the whole call. A
      // per-issue entry that can't be prepared only fails that entry.
      const sharedPrepared = await prepare(args.fields);
      if ("error" in sharedPrepared) return sharedPrepared.error;
      const entries: Array<{
        ref: string;
        fields: IssueUpdateFieldsInput | null;
      }> = [
        ...sharedRefs.map((ref) => ({ ref, fields: null })),
        ...updates.map((u) => ({ ref: u.issue, fields: u.fields })),
      ];

      // References first, so two refs naming one issue (MIN-4 and 4) are
      // told apart in INPUT order: the later one is refused, never raced.
      const resolvedRefs = await mapWithConcurrency(
        entries,
        BULK_WRITE_CONCURRENCY,
        ({ ref }) => resolveIssueRef(scope.access, ref),
      );
      const seen = new Set<string>();
      const duplicate = resolvedRefs.map((resolved) => {
        if ("error" in resolved) return false;
        if (seen.has(resolved.issue.id)) return true;
        seen.add(resolved.issue.id);
        return false;
      });
      // The one-level sub-issue trigger reads OTHER rows (the parent's parent,
      // the issue's children): two parent changes written at once could both
      // pass it. A batch that moves issues in the hierarchy runs one at a time.
      const movesParents =
        "parent" in args.fields || updates.some((u) => "parent" in u.fields);

      const outcomes = await mapWithConcurrency(
        entries,
        movesParents ? 1 : BULK_WRITE_CONCURRENCY,
        async ({ ref, fields: raw }, index): Promise<
          | { updated: string | null; unmatched: string[]; available: string[]; kept?: StatusKept }
          | { failed: { issue: string; error: string } }
        > => {
          const resolved = resolvedRefs[index];
          if ("error" in resolved) {
            return {
              failed: {
                issue: ref,
                error: `Issue '${ref}' not found in this project.`,
              },
            };
          }
          const identifier = resolved.issue.identifier;
          if (duplicate[index]) {
            return {
              failed: {
                issue: identifier,
                error: "Listed more than once in this call: merge its fields into one entry.",
              },
            };
          }

          let prepared = sharedPrepared;
          if (raw) {
            const own = await prepare(raw);
            if ("error" in own) {
              return {
                failed: { issue: identifier, error: toolErrorMessage(own.error) },
              };
            }
            prepared = own;
          }

          const written = await updateIssueForAgent({
            issueId: resolved.issue.id,
            actorId: scope.userId,
            input: prepared.fields,
            reopen: args.reopen === true,
            mcpKeyId: scope.keyId,
          });
          const kept: StatusKept | undefined = written.statusKept
            ? {
                issue: identifier,
                status: "done",
                requested: written.statusKept.requested,
                reason: statusKeptReason(identifier),
              }
            : undefined;
          const wroteFields = written.result !== null;
          if (written.result && !written.result.ok) {
            return {
              failed: {
                issue: identifier,
                error: coreMessage(written.result, "update failed"),
              },
            };
          }
          if (prepared.categoryIds) {
            const result = await setIssueCategories({
              issueId: resolved.issue.id,
              actorId: scope.userId,
              categoryIds: prepared.categoryIds,
              mcpKeyId: scope.keyId,
            });
            if (!result.ok) {
              return {
                failed: {
                  issue: identifier,
                  error: coreMessage(result, "categories update failed"),
                },
              };
            }
          }
          const wrote = wroteFields || !!prepared.categoryIds;
          return {
            updated: wrote ? identifier : null,
            unmatched: prepared.unmatched,
            available: prepared.available,
            kept,
          };
        },
      );

      const updated: string[] = [];
      const failed: Array<{ issue: string; error: string }> = [];
      const statusKept: StatusKept[] = [];
      const unmatchedCategories = new Set<string>(sharedPrepared.unmatched);
      let availableCategories = sharedPrepared.available;
      for (const outcome of outcomes) {
        if ("failed" in outcome) {
          failed.push(outcome.failed);
          continue;
        }
        if (outcome.updated) updated.push(outcome.updated);
        if (outcome.kept) statusKept.push(outcome.kept);
        for (const name of outcome.unmatched) unmatchedCategories.add(name);
        if (outcome.available.length) availableCategories = outcome.available;
      }

      return ok({
        updated,
        failed,
        ...(statusKept.length ? { status_kept: statusKept } : {}),
        ...(unmatchedCategories.size
          ? {
              categories_unmatched: [...unmatchedCategories],
              categories_available: availableCategories,
            }
          : {}),
      });
    },
  );

  server.registerTool(
    "minddy_update_plan_task",
    {
      title: "Update plan tasks",
      description:
        "Flip one or several tasks of an issue's implementation plan to new states " +
        "without resending the plan markdown, e.g. mark the finished tasks '- [x]' " +
        "and the next one '- [~]' in a single call at the end of a work session. " +
        "task_index comes from minddy_get_issue's plan_tasks (0-based, in document " +
        "order; indexes are stable, state flips don't renumber). States: pending " +
        "('- [ ]'), in_progress ('- [~]'), completed ('- [x]'), cancelled ('- [-]'). " +
        "All-or-nothing: an invalid index rejects the whole batch. Pass " +
        "`expected_rev` (the `updated_at` of the minddy_get_issue whose plan_tasks " +
        "you are using) to be refused when the plan changed since, instead of " +
        "flipping whichever task now sits at that index. Returns the tasks you " +
        "flipped (plan_tasks, with the start of their text: check it is the task " +
        "you meant), plan_progress and the new `updated_at`.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        tasks: z
          .array(
            z.object({
              task_index: z.number().int().min(0),
              state: z.enum(PLAN_TASK_STATES),
            }),
          )
          .min(1)
          .max(50),
        expected_rev: z
          .string()
          .optional()
          .describe(
            "The `updated_at` of the minddy_get_issue result whose plan_tasks " +
              "indexes you use. The call is refused with 'conflict' when the issue " +
              "changed since. Omit to flip the indexes against the plan as stored now.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      const current = await readIssueText(ref.issue.id, scope.access.project.id, scope.userId);
      if ("error" in current) return current.error;
      if (args.expected_rev !== undefined && args.expected_rev !== current.updatedAt) {
        return fail(
          "conflict",
          "The plan changed since minddy_get_issue. Read the issue again for fresh " +
            "plan_tasks and updated_at, then retry.",
        );
      }

      const changed = applyPlanTaskChanges(
        current.plan,
        args.tasks.map((t) => ({ index: t.task_index, state: t.state })),
      );
      if (!changed.ok) {
        return fail(
          "plan_task_not_found",
          `No plan task at index(es) ${changed.invalid.join(", ")}: ` +
            `${ref.issue.identifier} has ${changed.taskCount} task(s). ` +
            "Fetch minddy_get_issue for plan_tasks.",
        );
      }

      const result = await updateIssueFields({
        issueId: ref.issue.id,
        actorId: scope.userId,
        input: { plan: changed.plan },
        mcpKeyId: scope.keyId,
        expectedUpdatedAt: current.updatedAt || undefined,
      });
      if (!result.ok) return coreFail(result);

      return ok({
        issue: ref.issue.identifier,
        ...planWriteSummary(current.plan, result.issue, new Set(args.tasks.map((t) => t.task_index))),
      });
    },
  );

  server.registerTool(
    "minddy_append_to_plan",
    {
      title: "Append to plan or description",
      description:
        "Add a block to an issue's implementation plan WITHOUT touching a single " +
        "byte of what is already there — an extra task, a note, a precision that " +
        "landed after the plan was written. The block goes at the END of the plan " +
        "(just above its '## Questions' heading when it has one, so a new checkbox " +
        "isn't read as an open question), or at the end of a named section with " +
        "`section`. Creates the plan when the issue has none. Prefer this to " +
        "minddy_update_issues { fields: { plan } }, which rewrites the whole plan " +
        "and drops everything you don't resend; to reword something already " +
        "written, use minddy_edit_issue_text. Pass field 'description' to add " +
        "the block to the issue's DESCRIPTION instead (at its end, or under " +
        "`section`), the same way. For a plan, returns the plan_tasks that are new " +
        "or whose task_index moved, plan_progress and the new `updated_at`; a task " +
        "not listed keeps its index.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        field: z
          .enum(["plan", "description"])
          .optional()
          .describe("Which text of the issue to add to. Default: plan."),
        markdown: z
          .string()
          .min(1)
          .describe(
            "The block to ADD, markdown: checkbox task lines ('- [ ] …') and/or a " +
              "short paragraph. ONLY what is new — everything already in the plan " +
              "is kept as-is, so never repeat it here." + MCP_MENTIONS_IN_MARKDOWN,
          ),
        section: z
          .string()
          .optional()
          .describe(
            "Exact text of an existing heading to append under (e.g. 'Questions' " +
              "to park an open question). Omit to append at the end of the plan. " +
              "An unknown heading is an error, not a new section — read the plan " +
              "with minddy_get_issue first.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      if (!args.markdown.trim()) {
        return fail("invalid_params", "markdown must carry the block to add.");
      }
      const section = args.section?.trim() ? args.section.trim() : null;

      const current = await readIssueText(ref.issue.id, scope.access.project.id, scope.userId);
      if ("error" in current) return current.error;

      const field: IssueTextField = args.field ?? "plan";
      const appended = appendBlockToIssueText(current[field], field, args.markdown, section);
      if (!appended.ok && appended.reason === "sectionNotFound") {
        return fail(
          "plan_section_not_found",
          `The ${field} of ${ref.issue.identifier} has no "${section}" heading. ` +
            "Read it with minddy_get_issue to see its headings, or omit " +
            `"section" to append at the end of the ${field}.`,
        );
      }
      if (!appended.ok) {
        return fail(
          "invalid_params",
          `The ${field} is capped at ${appended.cap} characters; this block would ` +
            `take it to ${appended.length}.`,
        );
      }
      const next = appended.text;

      const result = await updateIssueFields({
        issueId: ref.issue.id,
        actorId: scope.userId,
        input: { [field]: next },
        mcpKeyId: scope.keyId,
        expectedUpdatedAt: current.updatedAt || undefined,
      });
      if (!result.ok) return coreFail(result);

      return ok({
        issue: ref.issue.identifier,
        ...(field === "plan"
          ? planWriteSummary(current.plan, result.issue)
          : { field, length: next.length }),
      });
    },
  );

  server.registerTool(
    "minddy_edit_issue_text",
    {
      title: "Edit issue text",
      description:
        "Rewrite passages of an issue's plan or description IN PLACE, the way a " +
        "code editor patches a file: old_string → new_string, copied verbatim from " +
        "minddy_get_issue, and the match must be unique (add the surrounding lines, " +
        "or set replace_all). Every other byte is left alone. This is how a decision " +
        "gets reworded or a section rewritten without re-emitting the whole document " +
        "through minddy_update_issues — and it is also the safe way round: a full " +
        "rewrite silently overwrites whatever another client changed meanwhile, a " +
        "stale old_string fails loudly. To ADD to a plan use minddy_append_to_plan, " +
        "to flip a checkbox minddy_update_plan_task. Returns a unified diff of what " +
        "changed (for a plan, plus the plan_tasks that are new, reworded, flipped or " +
        "moved to another task_index, plan_progress and the new `updated_at`). Several " +
        "passages to change? Put the first in old_string/new_string and the " +
        "others in `edits`: one call, one write.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        field: z
          .enum(["plan", "description"])
          .describe("Which text of the issue to patch."),
        ...TEXT_EDIT_FIELDS,
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      const edits = readTextEdits(args);

      const field: IssueTextField = args.field;
      const current = await readIssueText(ref.issue.id, scope.access.project.id, scope.userId);
      if ("error" in current) return current.error;

      const edit = editIssueText({
        field,
        current: current[field],
        edits,
        tools: MCP_TEXT_TOOLS,
      });
      if (!edit.ok) return fail(edit.code, edit.message);

      // updateIssueFields silently TRUNCATES a description beyond its limit:
      // checking it here is the only way to report it.
      const cap = field === "plan" ? MAX_PLAN_LENGTH : MAX_DESCRIPTION_LENGTH;
      if (edit.content.length > cap) {
        return fail(
          "invalid_params",
          `The ${field} is capped at ${cap} characters; this edit would take it ` +
            `to ${edit.content.length}.`,
        );
      }

      const result = await updateIssueFields({
        issueId: ref.issue.id,
        actorId: scope.userId,
        input: { [field]: edit.content },
        mcpKeyId: scope.keyId,
        expectedUpdatedAt: current.updatedAt || undefined,
      });
      if (!result.ok) return coreFail(result);

      const truncated = edit.diff.length > MAX_EDIT_DIFF_CHARS;
      return ok({
        issue: ref.issue.identifier,
        field,
        additions: edit.additions,
        deletions: edit.deletions,
        length: edit.content.length,
        diff: truncated
          ? `${edit.diff.slice(0, MAX_EDIT_DIFF_CHARS)}\n…`
          : edit.diff,
        ...(truncated ? { diff_truncated: true } : {}),
        ...(field === "plan"
          ? planWriteSummary(current.plan, result.issue)
          : {}),
      });
    },
  );

  server.registerTool(
    "minddy_add_comment",
    {
      title: "Add comment",
      description:
        "Post a markdown comment on an issue, e.g. to report progress or leave a " +
        "note for the team. " +
        "KEEP IT SHORT — a message to a colleague, not a report: a few sentences, " +
        "or a handful of one-line bullets, 1000 characters at most. Say what you " +
        "did and what it means for whoever reads the ticket; drop the preamble, " +
        "the restating of the ticket back at its author, the file-by-file " +
        "inventory and the closing recap. NO HEADINGS — a comment that needs " +
        "sections is a comment that is too long. Detail that IS the work belongs " +
        "in the code, in the plan or in the pull request: point at it, never copy " +
        "it here. " +
        "The timeline shows the agent as the author (this API " +
        "key's name with an '(mcp)' marker), not the key's owner. To attach a " +
        "resource to the comment, call minddy_add_resource with the returned " +
        "comment id; an image that illustrates the comment goes in its body " +
        "instead (minddy_upload_image). To answer a comment, reply INSIDE its thread by passing " +
        "parent_comment_id; a new root comment leaves the thread unanswered.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        body: z
          .string()
          .min(1)
          .describe(
            "Markdown, SHORT: a few sentences or short bullets, 1000 characters " +
              "at most, no headings." + MCP_MENTIONS_IN_MARKDOWN + MCP_IMAGES_IN_MARKDOWN,
          ),
        parent_comment_id: z
          .string()
          .uuid()
          .optional()
          .describe(
            "Reply INSIDE an existing thread of this issue: the id of any " +
              "comment from minddy_get_issue (a reply lands in its root's " +
              "thread). Omit to post a new root comment.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      const result = await addCommentToIssue({
        issueId: ref.issue.id,
        actorId: scope.userId,
        body: args.body,
        parentId: args.parent_comment_id ?? null,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({ comment: result.comment });
    },
  );

  server.registerTool(
    "minddy_delete_comment",
    {
      title: "Delete comment",
      description:
        "Delete one of YOUR comments on an issue, for good: there is no trash " +
        "for comments. Deleting a thread's first comment also deletes its " +
        "replies. Only the comment's author can delete it, as in the app. Use " +
        "it to take back a comment posted by mistake; confirm with the user " +
        "before deleting anything else.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        comment_id: z
          .string()
          .uuid()
          .describe("The comment's id, from minddy_get_issue or minddy_add_comment."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;

      const result = await deleteIssueCommentForAgent({
        commentId: args.comment_id,
        actorId: scope.userId,
        projectId: scope.access.project.id,
        issueId: scope.issue.id,
      });
      if (!result.ok) return fail(DELETE_COMMENT_CODES[result.error], result.message);
      return ok(result.deleted);
    },
  );

  server.registerTool(
    "minddy_add_resource",
    {
      title: "Add resource",
      description:
        "Attach a resource to an issue, or to one of its comments (pass " +
        "comment_id, e.g. the id minddy_add_comment returned). A resource is " +
        "ONE of three things: a FILE — content inline as base64 with its " +
        "file_name, 10 MB max after decoding, landing in minddy's private " +
        "storage —, a LINK — pass `url` alone and minddy fetches the page's " +
        "title and favicon itself —, or a PAGE of the project's wiki: pass " +
        "`page_id` alone (get it from minddy_list_pages). The three are " +
        "exclusive: send exactly one. Either way it shows as the same pill in " +
        "the app, and minddy_get_issue lists it.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issue: ISSUE_REF,
        comment_id: z
          .string()
          .uuid()
          .optional()
          .describe(
            "Attach to this comment of the issue instead of the issue itself.",
          ),
        url: z
          .string()
          .max(2000)
          .optional()
          .describe(
            "A LINK resource: the http(s) address to attach. Its title and " +
              "favicon are resolved server-side, so send nothing else. Leave out " +
              "when attaching a file.",
          ),
        file_name: z
          .string()
          .min(1)
          .max(200)
          .optional()
          .describe(
            "A FILE resource: display name, extension included (e.g. " +
              "'screenshot.png'). Required with content_base64.",
          ),
        mime_type: z
          .string()
          .max(120)
          .optional()
          .describe(
            "MIME type of the file; defaults to application/octet-stream.",
          ),
        content_base64: z
          .string()
          .min(1)
          .max(14_000_000)
          .optional()
          .describe(
            "A FILE resource: its content, base64-encoded (no 'data:' prefix).",
          ),
        page_id: z
          .string()
          .uuid()
          .optional()
          .describe(
            "A PAGE resource: the id of a page of THIS project's wiki " +
              "(minddy_list_pages). Its title is read server-side and stays in " +
              "sync when the page is renamed. Leave out for a file or a link.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireIssueScope(extra, args);
      if ("error" in scope) return scope.error;
      const ref = scope;

      // The three forms are exclusive: a call that carries two (or none) is
      // an ambiguous intent, not something to guess.
      const wantsLink = !!args.url?.trim();
      const wantsFile = !!args.content_base64;
      const wantsPage = !!args.page_id?.trim();
      const asked = [wantsLink, wantsFile, wantsPage].filter(Boolean).length;
      if (asked !== 1) {
        return fail(
          "invalid_params",
          asked === 0
            ? "Nothing to attach: send url for a link, page_id for a page of " +
                "the wiki, or content_base64 + file_name for a file."
            : "A resource is a file, a link OR a page: send exactly one of " +
                "content_base64, url and page_id.",
        );
      }

      if (args.comment_id) {
        const checked = await checkResourceComment({
          client: getServiceClient(),
          commentId: args.comment_id,
          parent: { issueId: ref.issue.id, objectiveId: null },
          actorId: ref.userId,
        });
        if (checked === "notFound") {
          return fail("not_found", "Comment not found on this issue.");
        }
        // A comment's attachments show under its author: only they add one,
        // as in the app and in Numo's add_resource (MIN-1106).
        if (checked === "notAuthor") {
          return fail("forbidden", "Only the comment's author can attach to it.");
        }
      }

      if (wantsPage || wantsLink) {
        const pageId = wantsPage ? (args.page_id as string).trim() : "";
        const attached = await attachPageOrLinkForAgent({
          client: getServiceClient(),
          projectId: scope.access.project.id,
          actorId: scope.userId,
          parent: { issueId: ref.issue.id, objectiveId: null },
          commentId: args.comment_id ?? null,
          source: wantsPage ? { pageId } : { url: args.url as string },
        });
        if (!attached.ok) {
          switch (attached.reason) {
            case "pageNotFound":
              return fail("not_found", "Page not found in this project.");
            case "unreachableUrl":
              return fail(
                "invalid_params",
                "That url can't be reached: it must be a public http(s) address.",
              );
            default:
              return fail("database_error", attached.message);
          }
        }
        const { row } = attached;
        return ok({
          resource: wantsPage
            ? {
                id: row.id,
                kind: "page",
                page_id: pageId,
                title: row.file_name,
                comment_id: row.comment_id,
              }
            : {
                id: row.id,
                kind: "link",
                url: row.url,
                title: row.file_name,
                comment_id: row.comment_id,
              },
        });
      }

      if (!args.file_name?.trim()) {
        return fail(
          "invalid_params",
          "file_name is required with content_base64.",
        );
      }
      const normalized = (args.content_base64 as string).replace(/\s/g, "");
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
        return fail("invalid_params", "content_base64 is not valid base64.");
      }
      const data = Buffer.from(normalized, "base64");
      if (data.byteLength === 0) {
        return fail("invalid_params", "Empty file.");
      }
      if (data.byteLength > 10 * 1024 * 1024) {
        return fail("invalid_params", "File exceeds the 10 MB cap.");
      }

      try {
        const attachment = await uploadAttachment(getServiceClient(), {
          projectId: scope.access.project.id,
          issueId: ref.issue.id,
          commentId: args.comment_id ?? null,
          createdBy: scope.userId,
          fileName: args.file_name,
          mimeType: args.mime_type,
          data,
        });
        return ok({
          resource: {
            id: attachment.id,
            kind: "file",
            file_name: attachment.file_name,
            mime_type: attachment.mime_type,
            size_bytes: attachment.size_bytes,
            comment_id: attachment.comment_id,
          },
        });
      } catch (e) {
        return fail("database_error", (e as Error).message);
      }
    },
  );

  server.registerTool(
    "minddy_upload_image",
    {
      title: "Upload image or video",
      description:
        "Store an image or a video to show it INSIDE a text you write (a " +
        "comment, a description, a plan, a page), and get its Markdown. The " +
        "result's `markdown` goes on its own line in the body you then write " +
        "with minddy_add_comment, minddy_create_issue, minddy_append_to_page " +
        "and the other writing tools: '![alt](src)' for an image, " +
        "'[name](src \"video\")' for a video, which plays in place. Accepted: " +
        "PNG, JPEG, GIF, WebP or AVIF images (10 MB max) and MP4, WebM or " +
        "QuickTime (MOV) videos (20 MB max), recognized from the bytes. Give " +
        "ONE source. For a file on your disk, do NOT retype its bytes: call " +
        "once with request_upload_url=true, PUT the file to the returned url " +
        "with curl as the result shows, then call again with its upload_id. " +
        "content_base64 suits only a small file you already hold as text, " +
        "and resource_id copies a file resource of this project (from " +
        "minddy_get_issue or minddy_list_objectives). Pass sha256 (the file's " +
        "hex digest, e.g. from `shasum -a 256`) and a file that arrived " +
        "damaged is refused, nothing stored; the result always returns the " +
        "stored sha256. A file already shown in a text needs no upload: reuse " +
        "its src as read. This does not attach a resource; " +
        "minddy_add_resource does that, for a file of any kind. An image's " +
        "src can also be a page's icon (minddy_create_page, minddy_update_page) or " +
        "the project's (minddy_set_project_icon). " +
        "A file left out of every text is removed after a few days.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        request_upload_url: z
          .boolean()
          .optional()
          .describe(
            "true to get an upload url (valid 15 min) to PUT a file to from your shell, " +
              "then call again with its upload_id. No other source with it.",
          ),
        upload_id: z
          .string()
          .uuid()
          .optional()
          .describe("The upload_id of a url you PUT the file to: store that file."),
        content_base64: z
          .string()
          .min(1)
          .max(14_000_000)
          .optional()
          .describe("The file, base64-encoded (no 'data:' prefix). For a small file only."),
        resource_id: z
          .string()
          .uuid()
          .optional()
          .describe(
            "A FILE resource of this project that is an image or a video, to show it " +
              "in a text.",
          ),
        sha256: z
          .string()
          .regex(/^[0-9a-fA-F]{64}$/)
          .optional()
          .describe("The file's SHA-256, hex: the upload is refused if the bytes received differ."),
        alt: z
          .string()
          .max(200)
          .optional()
          .describe(
            "What the image shows, in a few words: its alt text. For a video, the name " +
              "shown with it.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const sources = [
        args.request_upload_url === true, !!args.upload_id, !!args.content_base64, !!args.resource_id,
      ].filter(Boolean).length;
      if (sources !== 1) {
        return fail(
          "invalid_params",
          "Send exactly one of request_upload_url, upload_id, content_base64 and resource_id.",
        );
      }
      const projectId = scope.access.project.id;
      const service = getServiceClient();
      if (args.request_upload_url) {
        const upload = await createAgentUpload(scope.userId);
        const mb = Math.floor(upload.part_bytes / (1024 * 1024));
        return ok({
          upload,
          send_it:
            `PUT the file's raw bytes to url, in parts of at most ${upload.part_bytes} bytes ` +
            `(${mb} MB), numbered from 0 with &part=N. A smaller file is one part: ` +
            `curl -sSf -X PUT --data-binary @FILE "<url>&part=0". A larger one: ` +
            `split -b ${upload.part_bytes} -a 2 FILE /tmp/minddy-part- && i=0 && ` +
            `for f in /tmp/minddy-part-*; do curl -sSf -X PUT --data-binary @"$f" "<url>&part=$i" || break; i=$((i+1)); done. ` +
            "Quote the url. Then call minddy_upload_image with this upload_id, and sha256 if you can.",
        });
      }
      let result;
      if (args.upload_id) {
        const read = await readAgentUpload(service, scope.userId, args.upload_id, MAX_INLINE_VIDEO_UPLOAD_BYTES);
        if (!read.ok) return fail(read.code === "not_found" ? "not_found" : "invalid_params", read.message);
        result = await storeInlineMedia(service, {
          projectId, data: read.data, alt: args.alt, sha256: args.sha256,
        });
        // A refused file is sent again under a new address: its parts go now.
        await discardAgentUpload(service, scope.userId, args.upload_id);
      } else if (args.resource_id) {
        result = await inlineMediaFromResource(service, {
          projectId, resourceId: args.resource_id, alt: args.alt, sha256: args.sha256,
        });
      } else {
        const normalized = (args.content_base64 as string).replace(/\s/g, "");
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
          return fail("invalid_params", "content_base64 is not valid base64.");
        }
        result = await storeInlineMedia(service, {
          projectId, data: Buffer.from(normalized, "base64"), alt: args.alt, sha256: args.sha256,
        });
      }
      if (!result.ok) {
        return fail(
          result.code === "not_found" ? "not_found"
            : result.code === "storage" ? "database_error"
            : result.code === "quota" ? "forbidden" : "invalid_params",
          result.message,
        );
      }
      const { kind, ...media } = result.media;
      return ok({
        [kind]: media,
        write_it: "Put `markdown` on its own line in the text you write next.",
      });
    },
  );

  server.registerTool(
    "minddy_get_resource",
    {
      title: "Get resource",
      description:
        "Read one resource of an issue, an objective, or a comment. Pass the " +
        "resource_id you got from minddy_get_issue (issue and comment resources) " +
        "or minddy_list_objectives (objective resources). A LINK comes back as its " +
        "url and title — there is nothing to download, fetch the page yourself if " +
        "you need its content. A PAGE comes back as its page_id and title: read " +
        "the document itself with minddy_get_page. A FILE returns its metadata and a short-lived " +
        "signed download_url (~10 min); fetch that URL to grab the bytes without " +
        "loading them into context, whatever the size. Set include_content=true to " +
        "also embed a file inline (base64): images come back viewable, text-ish " +
        "files as readable text, anything else as a blob. Inline content is capped " +
        "at 10 MB; larger files stay URL-only.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        resource_id: z
          .string()
          .uuid()
          .describe(
            "Resource id from minddy_get_issue / minddy_list_objectives.",
          ),
        include_content: z
          .boolean()
          .optional()
          .describe(
            "Embed the file bytes in the result (base64), not just the URL. " +
              "Default false. Ignored for links and for files over 10 MB.",
          ),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;

      const service = getServiceClient();
      // Scope by project_id (resources carry it directly) — one door for
      // issue, objective and comment resources alike.
      const { data: row, error } = await service
        .from("attachments")
        .select(
          "id, kind, url, page_id, storage_path, file_name, mime_type, size_bytes, issue_id, objective_id, comment_id, page:pages(id, project_id, title, deleted_at, encrypted_content, encryption_version)",
        )
        .eq("id", args.resource_id)
        .eq("project_id", scope.access.project.id)
        .maybeSingle();
      if (error) return fail("database_error", error.message);
      if (!row) return fail("not_found", "Resource not found in this project.");
      Object.assign(row, await decodeAttachmentRow("attachments", row,
        scope.userId, scope.access.project.id));

      // A page either: its body is read by minddy_get_page, which renders
      // markdown — copying it here would make it a second door to hold.
      if (row.kind === "page") {
        // Read with the SERVICE key: the join also returns a trashed page,
        // hence the explicit `deleted_at` check rather than a missing row.
        const page = joinedPage(row.page);
        return ok({
          id: row.id,
          kind: "page",
          page_id: row.page_id,
          // The live title when the page exists, the row's stored copy otherwise.
          title: page?.title?.trim() || row.file_name,
          page_in_trash: !!page?.deleted_at,
          read_with: "minddy_get_page",
          issue_id: row.issue_id,
          objective_id: row.objective_id,
          comment_id: row.comment_id,
        });
      }

      // A link has no bytes: neither signed URL nor inline content.
      if (row.kind === "link") {
        return ok({
          id: row.id,
          kind: "link",
          url: row.url,
          title: row.file_name,
          issue_id: row.issue_id,
          objective_id: row.objective_id,
          comment_id: row.comment_id,
        });
      }

      const fileName = (row.file_name as string) || "attachment";
      const mime = (row.mime_type as string) || "application/octet-stream";
      const size = typeof row.size_bytes === "number" ? row.size_bytes : 0;

      const url = await signedAttachmentUrl(
        service,
        row.storage_path as string,
        {
          download: fileName,
          expiresIn: 600,
        },
      );

      const meta: Record<string, unknown> = {
        id: row.id,
        kind: "file",
        file_name: row.file_name,
        mime_type: row.mime_type,
        size_bytes: row.size_bytes,
        issue_id: row.issue_id,
        objective_id: row.objective_id,
        comment_id: row.comment_id,
        download_url: url,
        download_url_expires_in_seconds: 600,
      };

      if (!args.include_content) return ok(meta);
      if (size > MAX_INLINE_ATTACHMENT_BYTES) {
        return ok({
          ...meta,
          content_omitted: `File is larger than the ${
            MAX_INLINE_ATTACHMENT_BYTES / (1024 * 1024)
          } MB inline cap. Fetch download_url instead.`,
        });
      }

      const data = await downloadAttachment(
        service,
        row.storage_path as string,
      );
      if (!data) {
        return ok({
          ...meta,
          content_omitted: "The stored file could not be read.",
        });
      }

      const content: Array<Record<string, unknown>> = [
        { type: "text", text: JSON.stringify(meta) },
      ];
      if (mime.startsWith("image/")) {
        content.push({
          type: "image",
          data: data.toString("base64"),
          mimeType: mime,
        });
      } else if (isTextMime(mime)) {
        content.push({
          type: "resource",
          resource: {
            uri: `minddy://attachments/${row.id}`,
            mimeType: mime,
            text: data.toString("utf8"),
          },
        });
      } else {
        content.push({
          type: "resource",
          resource: {
            uri: `minddy://attachments/${row.id}`,
            mimeType: mime,
            blob: data.toString("base64"),
          },
        });
      }
      return { content } as unknown as ToolResult;
    },
  );

  server.registerTool(
    "minddy_get_image",
    {
      title: "Get image",
      description:
        "View an image shown in an issue or objective description, a plan, a " +
        "comment, a page or the notebook. Their Markdown writes it as " +
        "`![alt](src)`, and the reads list them under `images`; pass that src " +
        "exactly. Returns the image viewable inline (up to 10 MB) with a " +
        "short-lived signed download_url (~10 min). An image hosted outside " +
        "minddy comes back as its url only: fetch it yourself.",
      inputSchema: z.object({
        src: z.string().min(1).max(2048).describe(
          "The image address exactly as written in the Markdown (e.g. " +
            "/api/attachments/file?path=… or /api/projects/…/pages/files/…).",
        ),
        project_id: PROJECT_ID.optional().describe(
          "The project the image belongs to. Optional: it is read from src; " +
            "when given, it must match.",
        ),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const located = locateDocumentImage(args.src.trim());
      if (!located) {
        return fail("invalid_params", "This src is not an image address minddy recognizes.");
      }
      if (located.kind === "external") {
        return ok({ src: args.src, kind: "external", url: located.url, fetch_yourself: true });
      }
      let userId: string;
      if (located.projectId) {
        const scope = await requireProject(extra, args.project_id ?? located.projectId);
        if ("error" in scope) return scope.error;
        if (scope.access.project.id !== located.projectId) {
          return fail("not_found", "Image not found in this project.");
        }
        userId = scope.userId;
      } else {
        const auth = requireUser(extra);
        if ("error" in auth) return auth.error;
        // An image of the notebook belongs to the account, not to a project.
        if (projectLimit() !== null) return fail("not_found", "Image not found, or not readable with this account.");
        userId = auth.userId;
      }
      const service = getServiceClient();
      const resolved = await resolveDocumentImage(service, args.src, { userId });
      if (!resolved.ok || resolved.image.kind !== "stored") {
        return fail("not_found", "Image not found, or not readable with this account.");
      }
      const image = resolved.image;
      // An image too large to inline, or a file that is not an image, is not
      // read at all: its signed address is the way in.
      const [stored, url] = await Promise.all([
        storedDocumentImageSize(service, image),
        signedDocumentImageUrl(service, image),
      ]);
      if ((stored !== null && stored > MAX_INLINE_IMAGE_BYTES) ||
          (image.mimeType && !image.mimeType.startsWith("image/"))) {
        return ok({
          src: args.src, kind: "stored", file_name: image.fileName, mime_type: image.mimeType,
          size_bytes: stored, download_url: url, download_url_expires_in_seconds: 600,
          content_omitted: stored !== null && stored > MAX_INLINE_IMAGE_BYTES
            ? "Image is larger than the 10 MB inline cap. Fetch download_url instead."
            : "This address is not an image. Fetch download_url instead.",
        });
      }
      const read = await readDocumentImage(service, image);
      if (!read) return fail("not_found", "The stored image could not be read.");
      const meta = {
        src: args.src,
        kind: "stored",
        file_name: image.fileName,
        mime_type: read.mimeType,
        size_bytes: read.data.length,
        download_url: url,
        download_url_expires_in_seconds: 600,
      };
      if (!read.mimeType.startsWith("image/") || read.data.length > MAX_INLINE_IMAGE_BYTES) {
        return ok({
          ...meta,
          content_omitted: read.mimeType.startsWith("image/")
            ? "Image is larger than the 10 MB inline cap. Fetch download_url instead."
            : "This address is not an image. Fetch download_url instead.",
        });
      }
      return {
        content: [
          { type: "text", text: JSON.stringify(meta) },
          { type: "image", data: read.data.toString("base64"), mimeType: read.mimeType },
        ],
      } as unknown as ToolResult;
    },
  );

  server.registerTool(
    "minddy_link_issues",
    {
      title: "Link issues",
      description:
        "Create or remove a relation between two issues (MIN-25) or across " +
        "issues and objectives (MIN-513). From `issue`'s (or `objective`'s) " +
        "point of view: 'blocks' (source blocks target), 'blocked_by' (source " +
        "is blocked by target), or 'related' (a soft link). Pass remove=true to " +
        "delete that relation instead. Idempotent: adding an existing relation, " +
        "or removing an absent one, is a no-op. " +
        "Use it every time you notice a dependency — it is what makes a backlog " +
        "orderable, and nothing else records it. Relations can pair two issues, " +
        "an issue and an objective, or two objectives; blocking through an " +
        "objective cascades to its issues in the cycle filler. On issues you " +
        "are CREATING, don't call this after the fact: minddy_create_issue " +
        "takes `relations` in the same call, siblings included. To wire " +
        "SEVERAL relations (ordering a backlog, linking a batch to an " +
        "objective), state the first one as usual and the others in `links` — " +
        "one call, applied in order, each with its own result.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        ...LINK_FIELDS.shape,
        links: z
          .array(LINK_FIELDS)
          .min(1)
          .max(MAX_BULK_ISSUES - 1)
          .optional()
          .describe(
            "MORE relations in the same call, applied in order after the one " +
              "the other fields state (index 0). The result then lists each in " +
              "`results`, and the ones that could not be written in `failed`, " +
              "by index.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      // Objectives name no project: only issue references locate it.
      const links = [args, ...(args.links ?? [])];
      const scope = await requireProjectForIssues(extra, args.project_id, [
        ...links.map((link) => link.issue),
        ...links.map((link) => link.target),
      ].filter((ref): ref is string => typeof ref === "string" && !/^obj:/i.test(ref)));
      if ("error" in scope) return scope.error;

      const linkOne = async (
        link: LinkInput,
      ): Promise<{ payload: Record<string, unknown> } | { error: ToolResult }> => {
        if (Boolean(link.issue) === Boolean(link.objective)) {
          return { error: fail(
            "invalid_params",
            "Pass exactly one of `issue` or `objective` as the relation's source.",
          ) };
        }
        if (!link.relation || !link.target) {
          return { error: fail(
            "invalid_params",
            "A relation needs `relation` and `target`.",
          ) };
        }
        const relation = link.relation;

        type Endpoint =
          | { kind: "issue"; id: string; label: string }
          | { kind: "objective"; id: string; label: string };

        const resolveEnd = async (
          ref: string,
          forceObjective: boolean
        ): Promise<{ endpoint: Endpoint } | { error: ToolResult }> => {
          if (forceObjective || /^obj:/i.test(ref)) {
            const obj = await resolveObjectiveRef(scope.access, ref);
            if ("error" in obj) return { error: obj.error };
            return {
              endpoint: {
                kind: "objective",
                id: obj.objective.id,
                label: obj.objective.name,
              },
            };
          }
          const asIssue = await resolveIssueRef(scope.access, ref);
          if (!("error" in asIssue)) {
            return {
              endpoint: {
                kind: "issue",
                id: asIssue.issue.id,
                label: asIssue.issue.identifier,
              },
            };
          }
          // Not an issue: fall back to an objective (agents pass the UUID
          // minddy_get_objective returned, with no marker).
          const asObjective = await resolveObjectiveRef(scope.access, ref);
          if ("error" in asObjective) return { error: asIssue.error };
          return {
            endpoint: {
              kind: "objective",
              id: asObjective.objective.id,
              label: asObjective.objective.name,
            },
          };
        };

        const srcResolved = link.issue
          ? await resolveEnd(link.issue, false)
          : await resolveEnd(link.objective as string, true);
        if ("error" in srcResolved) return srcResolved;
        const src = srcResolved.endpoint;
        const tgtResolved = await resolveEnd(link.target, false);
        if ("error" in tgtResolved) return tgtResolved;
        const tgt = tgtResolved.endpoint;
        if (src.kind === tgt.kind && src.id === tgt.id) {
          return { error: fail(
            "invalid_params",
            "An entity can't be related to itself.",
          ) };
        }

        const sourceSpec = { id: src.id, type: src.kind };
        const targetSpec = { id: tgt.id, type: tgt.kind };

        if (link.remove) {
          const existing = await findIssueRelation(
            scope.access.project.id,
            sourceSpec,
            relation,
            targetSpec,
          );
          if (!existing) {
            return { payload: {
              removed: false,
              ...(src.kind === "issue" ? { issue: src.label } : {}),
              source: src.label,
              target: tgt.label,
            } };
          }
          const result = await removeIssueRelation({
            relationId: existing.id,
            actorId: scope.userId,
            mcpKeyId: scope.keyId,
          });
          if (!result.ok) return { error: coreFail(result) };
          return { payload: {
            removed: true,
            relation,
            ...(src.kind === "issue" ? { issue: src.label } : {}),
            source: src.label,
            source_kind: src.kind,
            target: tgt.label,
            target_kind: tgt.kind,
          } };
        }

        const result = await addIssueRelation({
          projectId: scope.access.project.id,
          actorId: scope.userId,
          sourceId: src.id,
          targetId: tgt.id,
          type: relation,
          sourceType: src.kind,
          targetType: tgt.kind,
          mcpKeyId: scope.keyId,
        });
        if (!result.ok) return { error: coreFail(result) };
        return { payload: {
          added: true,
          relation,
          ...(src.kind === "issue" ? { issue: src.label } : {}),
          source: src.label,
          source_kind: src.kind,
          target: tgt.label,
          target_kind: tgt.kind,
        } };
      };

      if (args.links) {
        const { links, project_id: _project, ...first } = args;
        // In order, one at a time: a later link may undo an earlier one
        // (remove after add), and their outcome must follow the list.
        const results: Array<Record<string, unknown>> = [];
        const failed: Array<{ index: number; error: string }> = [];
        for (const [index, link] of [first, ...links].entries()) {
          const outcome = await linkOne(link);
          if ("error" in outcome) {
            failed.push({ index, error: toolErrorMessage(outcome.error) });
          } else results.push({ index, ...outcome.payload });
        }
        return ok({ results, failed });
      }

      const outcome = await linkOne(args);
      return "error" in outcome ? outcome.error : ok(outcome.payload);
    },
  );

  server.registerTool(
    "minddy_create_objective",
    {
      title: "Create objective",
      description:
        "Create an objective (a named group of issues with a shared goal) in a " +
        "project. " +
        "FILL IT, like a ticket. An objective is what the team reads to know " +
        "where the work is going, and a bare name says nothing: write a " +
        "`description` (the goal, what counts as done, what is out of scope), " +
        "pass the `status` it is really in, and set `target_date` when a date " +
        "was named. `lead_user_id` follows the same rule as an issue's " +
        "assignee: the person the human named, the owner on a single-member " +
        "project, nobody otherwise. " +
        "Then LINK ITS ISSUES — an objective with no issue has a progress bar " +
        "of zero forever: pass objective_id in minddy_create_issue, or " +
        "minddy_update_issues { fields: { objective_id } } on issues that " +
        "already exist.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        name: z.string().min(1),
        description: z
          .string()
          .optional()
          .describe(
            "Markdown. The goal, what counts as done, what is out of scope — " +
              "write one on every objective you create." + MCP_MENTIONS_IN_MARKDOWN +
              MCP_IMAGES_IN_MARKDOWN,
          ),
        status: z
          .enum(OBJECTIVE_STATUS_VALUES)
          .optional()
          .describe(
            "Default: planned. Pass 'in_progress' when the work is already under way.",
          ),
        lead_user_id: z
          .string()
          .optional()
          .describe(
            "Member user_id (minddy_list_members). The person the human named; " +
              "on a single-member project, the owner.",
          ),
        target_date: z.string().optional().describe("ISO 8601 date."),
        color: z.string().optional().describe("Hex color, e.g. '#6b7280'."),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const result = await createObjective({
        projectId: scope.access.project.id,
        actorId: scope.userId,
        input: args,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({ objective: result.objective });
    },
  );

  server.registerTool(
    "minddy_update_objective",
    {
      title: "Update objective",
      description:
        "Update an objective's fields. Only the fields you send change; null " +
        "clears lead_user_id / target_date / color. `description` REPLACES the " +
        "whole text: to fix part of it, pass `description_edits` instead " +
        "(old_string → new_string, copied verbatim from minddy_get_objective, " +
        "applied in order, all or nothing), like minddy_edit_issue_text on an " +
        "issue, and/or `description_append` to add a block at its end. Both are " +
        "refused, rather than applied, if the objective changed meanwhile.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        objective_id: z.string().uuid(),
        name: z.string().min(1).optional(),
        description: z.string().nullable().optional(),
        description_edits: TEXT_EDIT_LIST.optional().describe(
          "Passages of the CURRENT description to rewrite in place, instead of " +
            "`description`: each old_string copied verbatim from " +
            "minddy_get_objective, unique match (or replace_all), an empty " +
            "new_string deletes. If one does not match, nothing is written.",
        ),
        description_append: z
          .string()
          .min(1)
          .optional()
          .describe(
            "A markdown block to ADD at the end of the current description " +
              "(after description_edits when both are sent), instead of " +
              "resending it. Only what is new." + MCP_MENTIONS_IN_MARKDOWN,
          ),
        status: z.enum(OBJECTIVE_STATUS_VALUES).optional(),
        lead_user_id: z.string().nullable().optional(),
        target_date: z.string().nullable().optional(),
        color: z.string().nullable().optional(),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;

      const {
        description_edits: descriptionEdits,
        description_append: descriptionAppend,
        ...input
      } = args;
      const outcome = await updateObjectiveForAgent({
        client: getServiceClient(),
        projectId: scope.access.project.id,
        objectiveId: args.objective_id,
        actorId: scope.userId,
        input,
        descriptionEdits: descriptionEdits ? toPassageEdits(descriptionEdits) : null,
        descriptionAppend: descriptionAppend || undefined,
        tools: { read: "minddy_get_objective", replaceWhole: "minddy_update_objective { description }" },
        mcpKeyId: scope.keyId,
      });
      if (!outcome.ok) {
        switch (outcome.reason) {
          case "descriptionConflict":
            return fail(
              "invalid_params",
              "Pass either description (the whole text) or description_edits / description_append, not both.",
            );
          case "notFound":
            return fail("not_found", "Objective not found in this project.");
          case "edit":
            return fail(outcome.code, outcome.message);
          case "core":
            return coreFail(outcome.failure);
        }
      }
      return ok({ objective: outcome.objective });
    },
  );

  server.registerTool(
    "minddy_add_objective_comment",
    {
      title: "Add objective comment",
      description:
        "Post a markdown comment on an OBJECTIVE — the twin of minddy_add_comment, " +
        "one level up. This is where a note belongs when it is about the goal " +
        "rather than about one ticket: where the objective stands, what was " +
        "decided, what changed in its scope. A note about a single ticket goes " +
        "on that ticket. " +
        "KEEP IT SHORT — a message to a colleague, not a report: a few sentences, " +
        "or a handful of one-line bullets, 1000 characters at most. NO HEADINGS " +
        "— a comment that needs sections is a comment that is too long. Detail " +
        "that IS the work belongs in the issues it groups: point at them by " +
        "identifier, never copy them here. " +
        "Read minddy_get_objective first: the thread carries what the team " +
        "already said. " +
        "The timeline shows the agent as the author (this API key's name with an " +
        "'(mcp)' marker), not the key's owner. To attach a resource to the " +
        "comment, call minddy_add_resource with the returned comment id.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        objective_id: z
          .string()
          .uuid()
          .describe("Objective UUID (from minddy_list_objectives)."),
        body: z
          .string()
          .min(1)
          .describe(
            "Markdown, SHORT: a few sentences or short bullets, 1000 characters " +
              "at most, no headings." + MCP_MENTIONS_IN_MARKDOWN + MCP_IMAGES_IN_MARKDOWN,
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;

      const result = await addObjectiveCommentForAgent({
        client: getServiceClient(),
        projectId: scope.access.project.id,
        objectiveId: args.objective_id,
        actorId: scope.userId,
        body: args.body,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) {
        return result.reason === "notFound"
          ? fail("not_found", "Objective not found in this project.")
          : coreFail(result.failure);
      }
      return ok({ comment: result.comment });
    },
  );

  // ── Scratchpad: the key owner's single personal note, a markdown notebook
  // of small current tasks with the same checkboxes as plans (lib/plan.ts).
  // No project_id: it is personal and cross-project. get reads it, set
  // REPLACES the whole document, so read it first to overwrite nothing.
  server.registerTool(
    "minddy_get_scratchpad",
    {
      title: "Get scratchpad",
      description:
        "Read the key owner's SCRATCHPAD: their single personal, cross-project " +
        "notes doc ('quick things to do right now'), the in-app replacement for " +
        "a problems.md file. Markdown with the same checkbox tasks as plans " +
        "('- [ ]' pending, '- [~]' in progress, '- [x]' done, '- [-]' dropped) " +
        "and '##' section headings. Returns the raw markdown, task progress, and " +
        "the flat list of tasks with their 0-based index (document order) and " +
        "their `depth` — 0 at top level, 1 for a sub-task of the task above it, " +
        "and so on with no limit; the list is flat, so `depth` is the only thing " +
        "that says a task belongs to the one before it. Pass " +
        "those indices to minddy_update_scratchpad_task to tick items off without " +
        "rewriting the doc. There is exactly one scratchpad per account; it is " +
        "not tied to a project. Also returns `rev`, the version: pass it back to " +
        "minddy_set_scratchpad / minddy_update_scratchpad_task so a concurrent " +
        "edit by the user is never overwritten.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async (_args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const state = await getScratchpad(getServiceClient(), auth.userId);
        return okWithImages({
          content: state.content,
          updated_at: state.updated_at,
          rev: state.rev,
          progress: state.progress,
          tasks: parsePlan(state.content).tasks.map((t) => ({
            index: t.index,
            text: t.text,
            state: t.state,
            depth: t.depth,
          })),
        });
      } catch (err) {
        return fail("database_error", (err as Error).message);
      }
    },
  );

  server.registerTool(
    "minddy_set_scratchpad",
    {
      title: "Set scratchpad",
      description:
        "Replace the ENTIRE scratchpad markdown for the key owner. This " +
        "overwrites the whole notes doc, so keep it for restructuring: to reword " +
        "or remove a few lines use minddy_edit_scratchpad_text, to tick tasks " +
        "minddy_update_scratchpad_task, to add tasks minddy_add_scratchpad_tasks. " +
        "Otherwise call minddy_get_scratchpad FIRST and " +
        "preserve the parts you are not changing (keep other sections; only tick " +
        "off the items you actually finished). Checkbox convention: '- [ ]' to " +
        "do, '- [~]' in progress, '- [x]' done, '- [-]' dropped; '##' for section " +
        "titles. An empty string clears the scratchpad. ALWAYS pass `expected_rev` " +
        "(the `rev` from your minddy_get_scratchpad): the write is rejected if the " +
        "note changed meanwhile so you never clobber the user's concurrent edits.",
      inputSchema: z.object({
        content: z
          .string()
          .max(MAX_SCRATCHPAD_LENGTH)
          .describe(
            "The full new scratchpad markdown (replaces everything currently there)." + MCP_MENTIONS_IN_MARKDOWN,
          ),
        expected_rev: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe(
            "The `rev` from the minddy_get_scratchpad you based this on. If it no " +
              "longer matches (the user edited meanwhile) the write is rejected; " +
              "re-read and reapply. Omit only for an unconditional overwrite.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const written = await setScratchpadForAgent({
          client: getServiceClient(),
          userId: auth.userId,
          content: args.content,
          expectedRev: args.expected_rev,
        });
        if (written.status === "stale") {
          return fail(
            "conflict",
            `The scratchpad changed since rev ${args.expected_rev} (it is now at rev ${written.rev}). The user likely edited it in the app. Call minddy_get_scratchpad again, reapply your change onto the fresh content, and set it with the new rev.`,
          );
        }
        if (written.status === "conflict") {
          return fail(
            "conflict",
            "The scratchpad is being edited concurrently; read it again and retry.",
          );
        }
        return ok({
          content: written.state.content,
          updated_at: written.state.updated_at,
          rev: written.state.rev,
          progress: written.state.progress,
        });
      } catch (err) {
        return fail("database_error", (err as Error).message);
      }
    },
  );

  server.registerTool(
    "minddy_update_scratchpad_task",
    {
      title: "Update scratchpad task",
      description:
        "Flip the state of ONE or more existing scratchpad tasks WITHOUT " +
        "rewriting the whole doc: the precise way to tick items off. Tasks are " +
        "0-indexed in document order (the `tasks` array of minddy_get_scratchpad); " +
        "each task keeps its text, only its checkbox marker changes. " +
        `States: ${PLAN_TASK_STATES.join(", ")}. To add tasks use ` +
        "minddy_add_scratchpad_tasks; to edit their text or remove them, " +
        "minddy_edit_scratchpad_text. Indices are validated " +
        "all-or-nothing: a single out-of-range index rejects the whole call. Pass " +
        "`expected_rev` (the `rev` from the get whose indices you're using) so a " +
        "concurrent edit can't make you flip the wrong task.",
      inputSchema: z.object({
        tasks: z
          .array(
            z.object({
              task_index: z
                .number()
                .int()
                .min(0)
                .describe("0-based task index, in document order."),
              state: z.enum(PLAN_TASK_STATES),
            }),
          )
          .min(1)
          .max(50)
          .describe("The task-state changes to apply."),
        expected_rev: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe(
            "The `rev` from the minddy_get_scratchpad whose task indices you are " +
              "using. If the note changed since, the indices may point elsewhere, " +
              "so the call is rejected; re-read for fresh indices and retry.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const result = await updateScratchpadTaskStatesForAgent({
          client: getServiceClient(),
          userId: auth.userId,
          changes: args.tasks,
          expectedRev: args.expected_rev,
        });
        if (result.status === "stale") {
          return fail(
            "conflict",
            `The scratchpad changed since rev ${args.expected_rev} (it is now at rev ${result.rev}), so your task indices may no longer match. Call minddy_get_scratchpad again for fresh indices and retry.`,
          );
        }
        if (result.status === "outOfRange") {
          return fail(
            "invalid_params",
            `task_index ${result.index} is out of range: the scratchpad has ${result.total} task(s) (valid indices 0..${Math.max(0, result.total - 1)}).`,
          );
        }
        if (result.status === "conflict") {
          return fail(
            "conflict",
            "The scratchpad was edited concurrently while applying your change. Call minddy_get_scratchpad again for fresh indices and retry.",
          );
        }
        return ok({
          content: result.state.content,
          rev: result.state.rev,
          progress: result.state.progress,
          tasks: parsePlan(result.state.content).tasks.map((t) => ({
            index: t.index,
            text: t.text,
            state: t.state,
          })),
        });
      } catch (err) {
        return fail("database_error", (err as Error).message);
      }
    },
  );

  server.registerTool(
    "minddy_add_scratchpad_tasks",
    {
      title: "Add scratchpad tasks",
      description:
        "Append one or more NEW tasks to the scratchpad without rewriting the " +
        "whole doc. Each task defaults to 'pending' (unchecked). By default tasks " +
        "go at the END of the note; pass `section` (a '##' heading's exact text) " +
        "to add them at the end of that section instead; an unknown section is " +
        "rejected (create it with minddy_set_scratchpad first). To change an " +
        "existing task's state use minddy_update_scratchpad_task; to edit task " +
        "text or remove tasks use minddy_edit_scratchpad_text. Use `depth` to nest: a " +
        "task at depth 1 becomes a sub-task of the task right before it.",
      inputSchema: z.object({
        tasks: z
          .array(
            z.object({
              text: z
                .string()
                .min(1)
                .max(2000)
                .describe("The task text (single line)."),
              state: z
                .enum(PLAN_TASK_STATES)
                .optional()
                .describe("Initial state (default: pending)."),
              depth: z
                .number()
                .int()
                .min(0)
                .max(10)
                .optional()
                .describe(
                  "Nesting depth: 0 (default) for a top-level task, 1 to make it a sub-task of the task right before it, and so on.",
                ),
            }),
          )
          .min(1)
          .max(50)
          .describe("The tasks to add, in order."),
        section: z
          .string()
          .optional()
          .describe(
            "Exact text of a '##' section heading to append under. Omit to add at the end of the note.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const result = await addScratchpadTasksForAgent({
          client: getServiceClient(),
          userId: auth.userId,
          tasks: args.tasks.map((task) => ({
            text: task.text,
            state: task.state ?? "pending",
            depth: task.depth ?? 0,
          })),
          section: args.section,
        });
        if (result.status === "sectionNotFound") {
          return fail(
            "invalid_params",
            `Section "${args.section}" was not found. Omit "section" to add at the end, or create the heading first with minddy_set_scratchpad.`,
          );
        }
        if (result.status === "conflict") {
          return fail(
            "conflict",
            "The scratchpad is being edited concurrently; read it again and retry.",
          );
        }
        const saved = result.state;
        return ok({
          content: saved.content,
          rev: saved.rev,
          progress: saved.progress,
          tasks: parsePlan(saved.content).tasks.map((t) => ({
            index: t.index,
            text: t.text,
            state: t.state,
            depth: t.depth,
          })),
        });
      } catch (err) {
        return fail("database_error", (err as Error).message);
      }
    },
  );

  server.registerTool(
    "minddy_edit_scratchpad_text",
    {
      title: "Edit scratchpad text",
      description:
        "Rewrite passages of the scratchpad IN PLACE, the way a code editor " +
        "patches a file: old_string → new_string, copied VERBATIM from " +
        "minddy_get_scratchpad, unique match (add the surrounding lines, or set " +
        "replace_all). Every other byte is left alone. This is how a task gets " +
        "reworded, a line REMOVED (empty new_string — e.g. a note promoted to an " +
        "issue) or a section renamed, without resending the whole note through " +
        "minddy_set_scratchpad. The match is made on the note as it is when " +
        "you write, so the user's concurrent edits elsewhere are kept, and a " +
        "passage they changed fails loudly. Several passages? Put the first in " +
        "old_string/new_string and the others in `edits`: one call, one write, " +
        "all or nothing. Returns a unified diff, the new `rev` and the task list.",
      inputSchema: z.object({ ...TEXT_EDIT_FIELDS }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      try {
        const result = await editScratchpadText(
          getServiceClient(),
          auth.userId,
          readTextEdits(args),
          { read: "minddy_get_scratchpad", replaceWhole: "minddy_set_scratchpad" },
        );
        if (result.status === "refused") return fail(result.code, result.message);
        if (result.status === "conflict") {
          return fail(
            "conflict",
            "The scratchpad is being edited concurrently; read it again and retry.",
          );
        }
        const truncated = result.diff.length > MAX_EDIT_DIFF_CHARS;
        return ok({
          rev: result.state.rev,
          progress: result.state.progress,
          additions: result.additions,
          deletions: result.deletions,
          diff: truncated
            ? `${result.diff.slice(0, MAX_EDIT_DIFF_CHARS)}\n…`
            : result.diff,
          ...(truncated ? { diff_truncated: true } : {}),
          tasks: parsePlan(result.state.content).tasks.map((t) => ({
            index: t.index,
            text: t.text,
            state: t.state,
            depth: t.depth,
          })),
        });
      } catch (err) {
        return fail("database_error", (err as Error).message);
      }
    },
  );

  // ── Cycles (MIN-32): the key owner's personal cross-project cycle. Reads
  // and fill take no project_id, since a cycle spans projects; the tools that
  // take issues resolve them as `resolveCycleIssues` describes. Same cores as
  // Numo (lib/server/cycles.ts).

  /** Common guard of cycle tools: auth + prefs (activated cycles). */
  async function requireCycle(extra: ToolExtra): Promise<
    | {
        userId: string;
        keyId: string | null;
        prefs: Awaited<ReturnType<typeof getCyclePrefsForUser>>;
      }
    | { error: ToolResult }
  > {
    const auth = requireUser(extra);
    if ("error" in auth) return auth;
    const prefs = await getCyclePrefsForUser(getServiceClient(), auth.userId);
    if (!prefs.enabled) {
      return {
        error: fail(
          "cycles_disabled",
          "Cycles are not enabled for this account. The owner can enable them in Account → Cycles.",
        ),
      };
    }
    return { userId: auth.userId, keyId: auth.keyId, prefs };
  }

  server.registerTool(
    "minddy_get_cycle",
    {
      title: "Get cycle",
      description:
        "Read the key owner's cycle: their PERSONAL, CROSS-PROJECT week/fortnight " +
        "('what am I working on right now'), identified by its dates. Returns the " +
        "cycle (dates, intensity, capacity target and filled points, completion %), " +
        "the issues in it (with identifiers, across all projects), and the best " +
        "next candidates from their assigned pool (reco-scored, `blocks` relations " +
        "respected). Points are an internal capacity unit: talk to humans in " +
        "effort sizes or percentages, never raw points. The timezone resolves " +
        "cycle boundaries in the owner's local calendar. Reading also reconciles " +
        "the timeline (cycle creation, rollover, one-shot auto-fill), only in " +
        "projects where the owner can still edit issues.",
      inputSchema: z.object({
        which: z
          .enum(["current", "next", "previous"])
          .optional()
          .describe("Which cycle to read. Default: current."),
        timezone: z
          .string()
          .refine(isKnownTimezone, "timezone must be a valid IANA name")
          .describe(
            "The owner's IANA timezone, such as 'Europe/Paris'. Never guess or substitute UTC.",
          ),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireCycle(extra);
      if ("error" in scope) return scope.error;
      const r = await getCycleOverview({
        service: getServiceClient(),
        userId: scope.userId,
        prefs: scope.prefs,
        which: args.which,
        today: todayInTz(args.timezone),
      });
      if (!r.ok) return fail("not_found", r.error);
      return ok(r.overview);
    },
  );

  server.registerTool(
    "minddy_fill_cycle",
    {
      title: "Fill cycle",
      description:
        "Top up the key owner's CURRENT cycle with the deterministic engine: it " +
        "picks from the issues assigned to them (no cycle yet, open status), by " +
        "priority + unblocked (`blocks` relations respected) + smallest first, " +
        "until the capacity target is reached. The optional weights steer the " +
        "scoring ('prioritize UI fixes' → keyword/category boosts): they bias " +
        "the same deterministic engine, they NEVER force a pick. Weights default " +
        "to 1; boosts are additive score points (10–100 = mild–strong).",
      inputSchema: z.object({
        priority_weight: z
          .number()
          .positive()
          .optional()
          .describe("Multiplier on the issue-priority component (default 1)."),
        unblocked_weight: z
          .number()
          .positive()
          .optional()
          .describe("Multiplier on the not-blocked bonus (default 1)."),
        small_first_weight: z
          .number()
          .positive()
          .optional()
          .describe("Multiplier on the smallest-first component (default 1)."),
        project_boosts: z
          .array(
            z.object({ project_id: z.string().uuid(), weight: z.number() }),
          )
          .optional()
          .describe("Additive boost per project id."),
        category_boosts: z
          .array(
            z.object({ category_id: z.string().uuid(), weight: z.number() }),
          )
          .optional()
          .describe("Additive boost per category id."),
        keyword_boosts: z
          .array(z.object({ keyword: z.string().min(1), weight: z.number() }))
          .optional()
          .describe(
            "Additive boost when the issue title contains the keyword.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireCycle(extra);
      if ("error" in scope) return scope.error;
      const service = getServiceClient();
      const ensured = await ensureCycles({
        service,
        userId: scope.userId,
        prefs: scope.prefs,
        today: todayISO(),
      });
      if (!ensured.current)
        return fail("not_found", "No current cycle exists yet.");

      const toBoostMap = (
        rows: Array<Record<string, unknown>> | undefined,
        idKey: string,
      ): Record<string, number> | undefined => {
        if (!rows?.length) return undefined;
        return Object.fromEntries(
          rows.map((r) => [r[idKey] as string, r.weight as number]),
        );
      };
      const { pickedIds, points } = await fillCycleForUser({
        service,
        userId: scope.userId,
        actorId: scope.userId,
        cycle: ensured.current,
        weights: {
          priority: args.priority_weight,
          unblocked: args.unblocked_weight,
          small: args.small_first_weight,
          projectBoost: toBoostMap(args.project_boosts, "project_id"),
          categoryBoost: toBoostMap(args.category_boosts, "category_id"),
          keywordBoost: args.keyword_boosts,
        },
      });
      return ok({
        added: pickedIds.length,
        added_ids: pickedIds,
        added_points: points,
        cycle_id: ensured.current.id,
      });
    },
  );

  server.registerTool(
    "minddy_add_to_cycle",
    {
      title: "Add to cycle",
      description:
        "Add issues (1–50) of a project to the key owner's CURRENT cycle. Adding " +
        "ASSIGNS each issue to the owner as a side-effect; it NEVER changes the " +
        "status (the cycle is orthogonal to status). An issue in TRIAGE is " +
        "refused ('triageCannotJoinCycle'): triage is undecided work, a cycle is " +
        "a commitment — move it out of triage first. Reassigning an issue to " +
        "someone else later silently drops it from the cycle, and so does moving " +
        "it back to triage. The cycle is cross-project: without project_id, one " +
        "call may add issues from several projects.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issues: z.array(ISSUE_REF).min(1).max(50),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireCycle(extra);
      if ("error" in scope) return scope.error;
      const issues = await resolveCycleIssues(scope.userId, args.project_id, args.issues);
      if ("error" in issues) return issues.error;
      const ensured = await ensureCycles({
        service: getServiceClient(),
        userId: scope.userId,
        prefs: scope.prefs,
        today: todayISO(),
      });
      if (!ensured.current)
        return fail("not_found", "No current cycle exists yet.");

      const added: string[] = [];
      const failed: Array<{ issue: string; error: string }> = [];
      const resolvedRefs = issues.resolved;
      for (const [index, ref] of args.issues.entries()) {
        const resolved = resolvedRefs[index];
        if ("error" in resolved) {
          failed.push({
            issue: ref,
            error: toolErrorMessage(resolved.error),
          });
          continue;
        }
        const r = await setIssueCycleForAgent({
          service: getServiceClient(),
          issueId: resolved.issue.id,
          actorId: scope.userId,
          currentCycleId: ensured.current.id,
          remove: false,
          mcpKeyId: scope.keyId,
        });
        if (r.ok) added.push(resolved.issue.identifier);
        else if ("failure" in r)
          failed.push({
            issue: resolved.issue.identifier,
            error: coreMessage(r.failure, "update failed"),
          });
      }
      return ok({ added, failed, cycle_id: ensured.current.id });
    },
  );

  server.registerTool(
    "minddy_move_to_cycle",
    {
      title: "Move between cycles",
      description:
        "Move issues (1–50) of a project between the key owner's CURRENT and " +
        "NEXT cycles. target_cycle is explicit: 'next' moves from current to " +
        "next; 'current' moves back from next. Each issue must still be open, " +
        "assigned to the owner, and in the expected source cycle. The action " +
        "revalidates each issue, NEVER changes status, and reports stale cycle " +
        "or assignment changes per item. Repeating a completed move is safe. " +
        "The timezone resolves cycle boundaries in the owner's local calendar.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issues: z.array(ISSUE_REF).min(1).max(50),
        target_cycle: z.enum(["current", "next"]),
        timezone: z
          .string()
          .refine(isKnownTimezone, "timezone must be a valid IANA name")
          .describe(
            "The owner's IANA timezone, such as 'Europe/Paris'. Never guess or substitute UTC.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireCycle(extra);
      if ("error" in scope) return scope.error;
      const issues = await resolveCycleIssues(scope.userId, args.project_id, args.issues);
      if ("error" in issues) return issues.error;

      const failed: Array<{ issue: string; code?: string; error: string }> = [];
      const identifiersById = new Map<string, string>();
      const resolvedRefs = issues.resolved;
      for (const [index, ref] of args.issues.entries()) {
        const resolved = resolvedRefs[index];
        if ("error" in resolved) {
          failed.push({
            issue: ref,
            code: issueFailureCode(resolved.error),
            error: toolErrorMessage(resolved.error),
          });
          continue;
        }
        identifiersById.set(resolved.issue.id, resolved.issue.identifier);
      }

      const move = await moveIssuesBetweenCycles({
        service: getServiceClient(),
        userId: scope.userId,
        actorId: scope.userId,
        prefs: scope.prefs,
        timezone: args.timezone,
        issueIds: [...identifiersById.keys()],
        targetCycle: args.target_cycle,
        mcpKeyId: scope.keyId,
      });
      if (!move.ok) return fail("not_found", move.error);

      const identifiers = (ids: string[]) =>
        ids.map((id) => identifiersById.get(id) ?? id);
      failed.push(
        ...move.result.failed.map((item) => ({
          issue: identifiersById.get(item.issue_id) ?? item.issue_id,
          code: item.code,
          error: item.error,
        })),
      );
      return ok({
        moved: identifiers(move.result.moved_ids),
        unchanged: identifiers(move.result.unchanged_ids),
        failed,
        source_cycle_id: move.result.source.id,
        target_cycle_id: move.result.target.id,
        status_changed: false,
        assigned_to_user_id: scope.userId,
        assignment_changed: identifiers(move.result.assignment_changed_ids),
      });
    },
  );

  server.registerTool(
    "minddy_remove_from_cycle",
    {
      title: "Remove from cycle",
      description:
        "Remove issues (1–50) of a project from the key owner's CURRENT cycle. " +
        "Assignment and status are untouched; the issues simply leave the cycle. " +
        "Issues that aren't in the owner's current cycle are reported in `failed`.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        issues: z.array(ISSUE_REF).min(1).max(50),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireCycle(extra);
      if ("error" in scope) return scope.error;
      const issues = await resolveCycleIssues(scope.userId, args.project_id, args.issues);
      if ("error" in issues) return issues.error;
      const service = getServiceClient();
      const ensured = await ensureCycles({
        service,
        userId: scope.userId,
        prefs: scope.prefs,
        today: todayISO(),
      });
      if (!ensured.current)
        return fail("not_found", "No current cycle exists yet.");

      const removed: string[] = [];
      const failed: Array<{ issue: string; error: string }> = [];
      const resolvedRefs = issues.resolved;
      for (const [index, ref] of args.issues.entries()) {
        const resolved = resolvedRefs[index];
        if ("error" in resolved) {
          failed.push({
            issue: ref,
            error: toolErrorMessage(resolved.error),
          });
          continue;
        }
        const r = await setIssueCycleForAgent({
          service,
          issueId: resolved.issue.id,
          actorId: scope.userId,
          currentCycleId: ensured.current.id,
          remove: true,
          mcpKeyId: scope.keyId,
        });
        if (r.ok) removed.push(resolved.issue.identifier);
        else if ("notInCurrentCycle" in r)
          failed.push({
            issue: resolved.issue.identifier,
            error: NOT_IN_CURRENT_CYCLE_TEXT,
          });
        else
          failed.push({
            issue: resolved.issue.identifier,
            error: coreMessage(r.failure, "update failed"),
          });
      }
      return ok({ removed, failed });
    },
  );

  // ── Feedback (user requests collected on the project's board / API) ──────
  server.registerTool(
    "minddy_list_feedback",
    {
      title: "List feedback",
      description:
        "List a project's feedback posts (user requests from the feedback board, its " +
        "API, or internal entry): id (the feedback_post_id other feedback tools " +
        `take), title, status (${FEEDBACK_POST_STATUSES.join("/")} — ` +
        "'spam' is a request the team or the AI review set aside, and it never " +
        "shows on the public board), vote_count, is_public, review_state, source, " +
        "category_ids, objective_id, and the linked tracking issue if any. Sorted by votes; " +
        "merged duplicates are excluded. A post is actually VISIBLE on the board " +
        "only when is_public AND review_state is 'published' AND status is not " +
        "'spam' — a 'pending' post is still in the AI review queue and nobody has " +
        "seen it yet, so don't tell the user their request is up.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        objective_id: z.string().uuid().nullable().optional().describe("Filter by objective; null means no objective. Omit for all."),
        status: z
          .array(z.enum(FEEDBACK_POST_STATUSES))
          .optional()
          .describe("Only these public statuses. Omit for all."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(200)
          .optional()
          .describe("Default 50."),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      // The filter goes INTO the query: listTeamFeedback caps at 500 after
      // sorting by votes, so filtering the returned window would give an empty
      // list for statuses without votes, `spam` first.
      const posts = await listTeamFeedback(scope.access.project.id, {
        statuses: args.status,
        objectiveId: args.objective_id,
      });
      const rows = posts.slice(0, args.limit ?? 50).map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        vote_count: p.vote_count,
        is_public: p.is_public,
        // Without it, a post still in the AI review queue is indistinguishable
        // from a published one (see the visibility rule in the description).
        review_state: p.review_state,
        source: p.source,
        category_ids: p.category_ids,
        objective_id: p.objective_id,
        linked_issue_id: p.issue_id,
      }));
      return ok({ feedback: rows });
    },
  );

  server.registerTool(
    "minddy_get_feedback",
    {
      title: "Get feedback",
      description:
        "Fetch one feedback post in full: title, body (the user's request), the raw " +
        "submitted text, status, vote_count, review_state, category_ids, objective_id, author " +
        "(real identity), the linked issue if any, and its whole comment thread. " +
        "Each comment carries a `visibility`: 'internal' is a team-only note, " +
        "'public' is read by everyone on the board — including the replies visitors " +
        "wrote there. When the request came in a language the team does not read, " +
        "the review TRANSLATES it: `translated_title` / `translated_body` sit BESIDE " +
        "the original (which stays as written, and is what the board shows), and " +
        "`translated_language` says which language they are in — read the " +
        "translation when it matches the team's, exactly as the team's own view " +
        "does. `source_language` is the language of the request itself.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const detail = await getTeamFeedbackDetail(
        scope.access.project.id,
        args.feedback_post_id,
      );
      if (!detail)
        return fail(
          "feedback_not_found",
          "Feedback post not found in this project.",
        );

      const thread = await readFeedbackThread({
        service: getServiceClient(),
        actorId: scope.userId,
        postId: args.feedback_post_id,
      });
      if (!thread.ok) return fail("database_error", "Unable to read feedback comments.");

      return okWithImages({
        feedback: {
          id: detail.id,
          title: detail.title,
          body: detail.body,
          objective_id: detail.objective_id,
          submitted_title: detail.submitted_title,
          submitted_body: detail.submitted_body,
          // The translation sits NEXT to the text, never in its place: the
          // public board always shows the original, and the team view prefers
          // the translation in the viewer's language. The MCP is a team
          // channel, so it gets both, with the language of each.
          source_language: detail.source_language,
          translated_title: detail.translated_title,
          translated_body: detail.translated_body,
          translated_language: detail.translated_language,
          status: detail.status,
          vote_count: detail.vote_count,
          is_public: detail.is_public,
          review_state: detail.review_state,
          category_ids: detail.category_ids,
          source: detail.source,
          author: detail.author
            ? { name: detail.author.name, email: detail.author.email }
            : null,
          linked_issue: detail.issue
            ? {
                id: detail.issue.id,
                identifier: issueIdentifier(
                  scope.access.project.key,
                  detail.issue.number,
                ),
                status: detail.issue.status,
              }
            : null,
          comments: thread.comments,
        },
      });
    },
  );

  server.registerTool(
    "minddy_add_feedback_comment",
    {
      title: "Add feedback comment",
      description:
        "Post an internal, team-only comment on a feedback post (never shown on the " +
        "public board), e.g. to leave triage notes. " +
        "KEEP IT SHORT — a triage note, not a memo: two or three sentences, or a " +
        "few one-line bullets, 1000 characters at most, no headings. " +
        "The timeline shows the agent as " +
        "the author (this API key's name with an '(mcp)' marker), not the key's owner. " +
        "To answer the person who submitted the request, where everyone reading it on " +
        "the board will see the reply, use minddy_respond_feedback instead.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
        body: z
          .string()
          .min(1)
          .describe(
            "Markdown, SHORT: two or three sentences, 1000 characters at most, " +
              "no headings." + MCP_IMAGES_IN_MARKDOWN,
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const ref = await resolveFeedbackPost(
        scope.access,
        args.feedback_post_id,
      );
      if ("error" in ref) return ref.error;

      const result = await addCommentToFeedbackPost({
        postId: ref.post.id,
        actorId: scope.userId,
        body: args.body,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({ comment: result.comment });
    },
  );

  server.registerTool(
    "minddy_update_feedback",
    {
      title: "Update feedback post",
      description:
        "Decide on a feedback post: set its `status` (the public answer the board " +
        "shows — open, planned, in_progress, shipped, declined, or spam for a " +
        "request set aside, which drops off the board entirely), its `is_public` " +
        "(false keeps the request for the team only), and its `review_state` " +
        "('published' pushes a post out of the AI review queue by hand, 'pending' " +
        "puts it back). Only the fields you send change. " +
        "The status of a post LINKED TO AN ISSUE is not its own — it is copied from " +
        "that issue on every transition — so setting it here is refused: move the " +
        "issue instead, with minddy_update_issues. To answer the person rather than " +
        "decide, use minddy_respond_feedback. Triaging a batch (mark these ten " +
        "as spam, publish the reviewed ones)? Put the other posts in " +
        "`feedback_post_ids`: they get the same changes in the same call.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
        feedback_post_ids: z
          .array(z.string().uuid())
          .min(1)
          .max(MAX_BULK_ISSUES - 1)
          .optional()
          .describe(
            "MORE posts that receive the same changes, after feedback_post_id. " +
              "The result then lists them in `updated` and the refused ones in " +
              "`failed`; one refusal does not stop the others.",
          ),
        status: z
          .enum(FEEDBACK_POST_STATUSES)
          .optional()
          .describe("Public status. Refused on a post linked to an issue."),
        is_public: z
          .boolean()
          .optional()
          .describe("false takes the request off the public board."),
        review_state: z
          .enum(FEEDBACK_REVIEW_STATES)
          .optional()
          .describe("Publication queue: 'pending' or 'published'."),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;

      const input: Record<string, unknown> = {};
      if (args.status !== undefined) input.status = args.status;
      if (args.is_public !== undefined) input.is_public = args.is_public;
      if (args.review_state !== undefined)
        input.review_state = args.review_state;
      if (Object.keys(input).length === 0) {
        return fail(
          "invalid_params",
          "Pass at least one of status, is_public, review_state.",
        );
      }

      const updateOne = async (
        postId: string,
      ): Promise<{ feedback: Record<string, unknown> } | { error: ToolResult }> => {
        const outcome = await decideFeedbackPostForAgent({
          projectId: scope.access.project.id,
          postId,
          actorId: scope.userId,
          input,
          mcpKeyId: scope.keyId,
        });
        if (outcome.ok) return { feedback: outcome.post };
        if (outcome.reason === "notFound") {
          return {
            error: fail("feedback_not_found", "Feedback post not found in this project."),
          };
        }
        if (outcome.reason === "statusFollowsIssue") {
          return {
            error: fail(
              "status_follows_issue",
              "This feedback post is linked to an issue: its public status is copied " +
                "from that issue on every transition, so it can't be set directly. " +
                "Move the issue instead (minddy_update_issues), or detach the post " +
                "with minddy_unlink_feedback first.",
            ),
          };
        }
        return { error: coreFail(outcome.failure) };
      };

      if (!args.feedback_post_ids) {
        const outcome = await updateOne(args.feedback_post_id);
        return "error" in outcome ? outcome.error : ok(outcome);
      }
      const postIds = [
        ...new Set([args.feedback_post_id, ...args.feedback_post_ids]),
      ];
      const outcomes = await mapWithConcurrency(
        postIds,
        BULK_WRITE_CONCURRENCY,
        updateOne,
      );
      const updated: Array<Record<string, unknown>> = [];
      const failed: Array<{ feedback_post_id: string; error: string }> = [];
      for (const [index, outcome] of outcomes.entries()) {
        if ("error" in outcome) {
          failed.push({
            feedback_post_id: postIds[index],
            error: toolErrorMessage(outcome.error),
          });
        } else updated.push(outcome.feedback);
      }
      return ok({ updated, failed });
    },
  );

  server.registerTool(
    "minddy_promote_feedback",
    {
      title: "Promote feedback to issue",
      description:
        "Turn a feedback post into a NEW backlog issue and link them: the issue " +
        "inherits the explicit feedback objective (including none) and categories. It " +
        "carries the request and its vote count, and the post's public status then " +
        "follows that issue automatically. Fails if the post is already linked or is " +
        "a merged duplicate. Use minddy_link_feedback instead when an issue already " +
        "tracks the request.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const ref = await resolveFeedbackPost(
        scope.access,
        args.feedback_post_id,
      );
      if ("error" in ref) return ref.error;

      const result = await promoteFeedbackPost({
        postId: ref.post.id,
        actorId: scope.userId,
        projectName: scope.access.project.name,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({
        issue: {
          ...result.issue,
          identifier: issueIdentifier(
            scope.access.project.key,
            result.issue.number as number,
          ),
        },
      });
    },
  );

  server.registerTool("minddy_link_feedback_objective", {
    title: "Link feedback to objective",
    description: "Set or clear a feedback post's objective ONLY when explicitly requested by the user. Never infer objectives during feedback review. Resolve the objective with minddy_list_objectives; it must be in the same project. Null removes the objective. An already linked issue is unchanged.",
    inputSchema: z.object({ project_id: PROJECT_ID, feedback_post_id: z.string().uuid(), objective_id: z.string().uuid().nullable() }),
    annotations: WRITE,
  }, async (args, extra) => {
    const scope = await requireProject(extra, args.project_id);
    if ("error" in scope) return scope.error;
    const ref = await resolveFeedbackPost(scope.access, args.feedback_post_id);
    if ("error" in ref) return ref.error;
    const result = await updateFeedbackPostFields({ postId: ref.post.id, actorId: scope.userId,
      input: { objective_id: args.objective_id }, mcpKeyId: scope.keyId });
    if (!result.ok) return fail(result.status === 400 ? "invalid_params" : "database_error", coreMessage(result, "Could not link feedback."));
    return ok({ feedback_post_id: ref.post.id, objective_id: result.post.objective_id });
  });

  server.registerTool("minddy_update_integration_objective", {
    title: "Update feedback integration objective",
    description: "Set or clear a feedback integration's default objective when explicitly requested. OWNER ONLY. New submissions inherit it; existing feedback keeps its objective. Resolve ids with minddy_list_integrations and minddy_list_objectives. Null clears the default.",
    inputSchema: z.object({ project_id: PROJECT_ID, integration_id: z.string().uuid(), objective_id: z.string().uuid().nullable() }),
    annotations: WRITE,
  }, async (args, extra) => {
    const scope = await requireProject(extra, args.project_id);
    if ("error" in scope) return scope.error;
    if (!scope.access.isOwner) return fail("forbidden", "Only the project owner can update an integration.");
    const result = await updateIntegrationObjective({ projectId: scope.access.project.id,
      integrationId: args.integration_id, objectiveId: args.objective_id });
    if (!result.ok) return fail(result.status === 400 ? "invalid_params" : "database_error", coreMessage(result, "Could not update integration."));
    return ok({ integration: result.integration });
  });

  server.registerTool(
    "minddy_link_feedback",
    {
      title: "Link feedback to issue",
      description:
        "Link a feedback post to an EXISTING issue (the work is already tracked). The " +
        "post's public status immediately reflects the issue and follows its " +
        "transitions. Fails if the post is already linked or merged.",
      inputSchema: z.object({
        project_id: ISSUE_PROJECT_ID,
        feedback_post_id: z.string().uuid(),
        issue: ISSUE_REF,
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProjectForIssues(extra, args.project_id, [args.issue]);
      if ("error" in scope) return scope.error;
      const ref = await resolveFeedbackPost(
        scope.access,
        args.feedback_post_id,
      );
      if ("error" in ref) return ref.error;
      const issueRef = await resolveIssueRef(scope.access, args.issue);
      if ("error" in issueRef) return issueRef.error;

      const result = await linkFeedbackIssue({
        postId: ref.post.id,
        issueId: issueRef.issue.id,
        actorId: scope.userId,
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({
        linked: true,
        feedback_post_id: ref.post.id,
        issue: issueRef.issue.identifier,
      });
    },
  );

  server.registerTool(
    "minddy_unlink_feedback",
    {
      title: "Unlink feedback",
      description:
        "Detach the issue currently linked to a feedback post (the post keeps its " +
        "last public status).",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const ref = await resolveFeedbackPost(
        scope.access,
        args.feedback_post_id,
      );
      if ("error" in ref) return ref.error;

      const okDone = await unlinkFeedbackIssue(
        ref.post.id,
        scope.userId,
        scope.keyId,
      );
      if (!okDone)
        return fail("database_error", "Could not unlink the feedback post.");
      return ok({ unlinked: true, feedback_post_id: ref.post.id });
    },
  );

  server.registerTool(
    "minddy_respond_feedback",
    {
      title: "Respond to feedback",
      description:
        "Reply PUBLICLY on a feedback post: the message is posted to the public " +
        "board thread, where everyone reading the request sees it, signed on behalf " +
        "of the team (never with a member's name). This is PUBLIC-facing and it is " +
        "not editable afterwards — post it once it says what the team means. " +
        "KEEP IT SHORT — the person wants to know where their request stands, not " +
        "read a report: two or three plain sentences, no headings, no roadmap " +
        "recap. " +
        "For a " +
        "triage note nobody outside the team should read, use " +
        "minddy_add_feedback_comment instead.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        feedback_post_id: z.string().uuid(),
        response: z
          .string()
          .min(1)
          .describe(
            "Public reply, shown on the board. SHORT: two or three sentences, " +
              "no headings.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const ref = await resolveFeedbackPost(
        scope.access,
        args.feedback_post_id,
      );
      if ("error" in ref) return ref.error;

      const result = await addCommentToFeedbackPost({
        postId: ref.post.id,
        actorId: scope.userId,
        body: args.response,
        visibility: "public",
        mcpKeyId: scope.keyId,
      });
      if (!result.ok) return coreFail(result);
      return ok({ feedback_post_id: ref.post.id, comment: result.comment });
    },
  );

  // ── Setup: the public board and the integration keys (MIN-106) ──────────
  // What the tools above cannot do: connect the user's own app TO minddy.
  // The agent reading this works in the customer's repository: it can write
  // a `.env` and code, which Numo in the chat cannot.

  server.registerTool(
    "minddy_get_feedback_board",
    {
      title: "Get feedback board setup",
      description:
        "Read the project's PUBLIC feedback board setup — call this before writing " +
        "any link, button or redirect that sends users to the board. Returns whether " +
        "the board exists and is enabled, its public_url, whether SSO pre-identification is configured, and the display " +
        "options. public_url is the /f/<token> URL on the application origin: use it VERBATIM — a board is reached by " +
        "an opaque token and its URL cannot be derived from the project. A Reader " +
        "receives the setup with public_url and token set to null.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const board = await getFeedbackBoardConfig(scope.access.project.id);
      return ok({ board: feedbackBoardForViewer(board, scope.access.canWrite) });
    },
  );

  server.registerTool(
    "minddy_configure_feedback_board",
    {
      title: "Configure feedback board",
      description:
        "Publish or unpublish the project's public feedback board, configure its " +
        "display options, and/or get its SSO secret. OWNER ONLY. enabled=true creates " +
        "the board if the project has " +
        "none; enabled=false only takes the public feedback pages down — the links " +
        "placed on the collaboration board keep their tabs, and collection through " +
        "the feedback API keeps working. generate_sso_secret=true returns the HS256 " +
        "secret used to pre-identify signed-in users: it NEVER rotates an existing " +
        "secret (that would break a live integration), it returns the current one or " +
        "creates the first. Put that secret in the app's server-side environment " +
        "(e.g. MINDDY_SSO_SECRET), never in client code, never in version control.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        enabled: z
          .boolean()
          .optional()
          .describe("true publishes the public board, false takes it down."),
        generate_sso_secret: z
          .boolean()
          .optional()
          .describe(
            "true returns the SSO secret, creating it if there is none.",
          ),
        allow_comments: z
          .boolean()
          .optional()
          .describe(
            "Let signed-in visitors reply publicly on a request. false leaves the " +
              "existing thread readable but closes it to new comments; the team can " +
              "still reply publicly. Needs an existing board.",
          ),
        show_categories: z
          .boolean()
          .optional()
          .describe("Show each post's categories on the public board."),
        show_views: z
          .boolean()
          .optional()
          .describe(
            "false takes every shared view off the collaboration board. true alone " +
              "changes nothing: pass visible_view_ids to choose the tabs.",
          ),
        visible_view_ids: z
          .array(z.string().uuid())
          .max(50)
          .optional()
          .describe(
            "Which shared view ids have a tab on the collaboration board. The list " +
              "replaces the current selection; non-shared or foreign-project views " +
              "are ignored. A password-protected link shows its name and asks for " +
              "its password when opened.",
          ),
        show_pages: z
          .boolean()
          .optional()
          .describe(
            "false takes every shared page and database off the collaboration " +
              "board. true alone changes nothing: pass visible_page_ids.",
          ),
        visible_page_ids: z
          .array(z.string().uuid())
          .max(50)
          .optional()
          .describe(
            "Which published page ids (pages and databases, from minddy_list_pages) have a tab on " +
              "the collaboration board. The list replaces the current selection; " +
              "pages without a link or from another project are ignored. A " +
              "password-protected link shows its name and asks for its password.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      if (!scope.access.isOwner) {
        return fail(
          "forbidden",
          "Only the project owner can configure the feedback board.",
        );
      }
      const result = await configureFeedbackBoard({
        projectId: scope.access.project.id,
        actorId: scope.userId,
        enabled: args.enabled,
        generateSso: args.generate_sso_secret === true,
        allowComments: args.allow_comments,
        showCategories: args.show_categories,
        showViews: args.show_views,
        visibleViewIds: args.visible_view_ids,
        showPages: args.show_pages,
        visiblePageIds: args.visible_page_ids,
      });
      if (!result.ok) {
        switch (result.errorKey) {
          case "noFieldsToUpdate":
            return fail(
              "invalid_params",
              "Pass enabled, show_categories, show_views, visible_view_ids, " +
                "show_pages, visible_page_ids, allow_comments and/or " +
                "generate_sso_secret.",
            );
          case "boardNotFound":
            return fail(
              "not_found",
              "This project has no feedback board yet — pass enabled: true to create it.",
            );
          default:
            return fail(
              "database_error",
              "Could not configure the feedback board.",
            );
        }
      }
      return ok({
        board: result.config,
        ...(result.sso_secret ? { sso_secret: result.sso_secret } : {}),
      });
    },
  );

  server.registerTool(
    "minddy_list_integrations",
    {
      title: "List integrations",
      description:
        "List the project's integrations — the API keys an external app uses to " +
        "push into this project server-to-server: id, name, kind ('issues' or " +
        "'feedback'), key_prefix, when it was created, when it was last used, " +
        "whether it is revoked, and its outgoing `webhook` (null when off, else " +
        "url, events, scope and the status of the last delivery). Call it before " +
        "creating one, to reuse the setup already in place instead of piling up " +
        "keys. Plaintext keys are NEVER listed — a key exists in clear only in the " +
        "minddy_create_integration result.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const rows = await listIntegrations(scope.access.project.id);
      if (!rows) return fail("database_error", "Could not list integrations.");
      return ok({
        integrations: rows.map((row) => ({
          id: row.id,
          name: row.name,
          kind: row.kind,
          objective_id: row.objective_id,
          key_prefix: row.key_prefix,
          created_at: row.created_at,
          last_used_at: row.last_used_at,
          revoked: row.revoked_at !== null,
          webhook: agentIntegrationWebhook(row),
        })),
      });
    },
  );

  server.registerTool(
    "minddy_create_integration",
    {
      title: "Create integration",
      description:
        "Create an API key the user's own application uses to push into this " +
        "project server-to-server, and get everything needed to wire it up. OWNER " +
        "ONLY. Pick the kind from what the app collects: 'feedback' submits end-user " +
        "requests to the feedback board (votes, public status, automatic " +
        "deduplication), 'issues' creates issues straight in triage. A key serves " +
        "one endpoint family only. The result carries the plaintext key ONCE — it is " +
        "never readable again, so write it to the project's server-side environment " +
        "(never client-side, never committed) before doing anything else — and a " +
        "`usage` object with the exact endpoints, payloads and error codes for that " +
        "kind: implement against THAT, not from memory. On an 'issues' key, " +
        "`usage.webhook` describes the OTHER direction — minddy calling the app " +
        "back when issues move; turn it on with minddy_configure_webhook rather " +
        "than polling. A 'feedback' key has none: what it submits lives on the " +
        "board, and it creates no issue.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        objective_id: z.string().uuid().nullable().optional().describe("Default objective for a feedback integration, explicitly chosen by the user. New submissions inherit it."),
        name: z
          .string()
          .min(1)
          .max(60)
          .describe(
            "Identifies the integration in the project's settings, e.g. 'Acme web app'.",
          ),
        kind: z
          .enum(["issues", "feedback"])
          .describe(
            "'feedback' = submit user requests to the feedback board; " +
              "'issues' = create issues in triage.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      if (!scope.access.isOwner) {
        return fail(
          "forbidden",
          "Only the project owner can create an integration.",
        );
      }
      const created = await createIntegration({
        projectId: scope.access.project.id,
        actorId: scope.userId,
        name: args.name,
        kind: args.kind,
        objectiveId: args.objective_id,
      });
      if (!created.ok) {
        return created.errorKey === "integrationNameRequired"
          ? fail("invalid_params", "name must be 1 to 60 characters.")
          : fail(created.status === 400 ? "invalid_params" : "database_error", coreMessage(created, "Could not create the integration."));
      }
      return ok({
        integration: {
          id: created.integration.id,
          name: created.integration.name,
          kind: created.integration.kind,
          objective_id: created.integration.objective_id,
        },
        key: created.key,
        usage: integrationUsage(args.kind, SITE_URL, publicReachability()),
      });
    },
  );

  server.registerTool(
    "minddy_configure_webhook",
    {
      title: "Configure integration webhook",
      description:
        "Tune an integration's outgoing webhook — the signed JSON minddy POSTs to " +
        "the user's app whenever a followed issue event happens, which is how the " +
        "app learns that a human triaged what it pushed. This is the answer to " +
        "'how do I know when the status changes' — never write a polling loop. " +
        "OWNER ONLY, and 'issues' keys ONLY — a 'feedback' key creates no issue, so " +
        "it has no webhook and this is refused on one. WHERE it delivers is NOT " +
        "settable here: the destination is chosen by the user in Settings → " +
        "Integrations, because it is a permanent outbound channel for everything " +
        "that happens on the project. Pass the url already in place to change the " +
        "events or the scope, or url: null to turn the webhook off. The result " +
        "carries the full receiver contract (headers, signature, payload, delivery " +
        "guarantees): implement the route against THAT. Read the current setup with " +
        "minddy_list_integrations.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        integration_id: z
          .string()
          .uuid()
          .describe("From minddy_list_integrations."),
        url: z
          .string()
          .nullable()
          .describe(
            "The endpoint ALREADY configured (read it with " +
              "minddy_list_integrations), or null to turn the webhook off. A new " +
              "or different destination is refused: the user sets it themselves in " +
              "Settings → Integrations.",
          ),
        events: z
          .array(z.enum(WEBHOOK_EVENTS))
          .min(1)
          .describe(
            "Which events to deliver: 'issue.created', 'issue.status_changed', " +
              "'issue.updated'. Ask for what the app actually reacts to — every " +
              "unused delivery is a request your endpoint has to answer anyway.",
          ),
        scope: z
          .enum(WEBHOOK_SCOPES)
          .describe(
            "'integration' = only the issues this key created (the usual choice " +
              "for an app that pushes its own reports); 'all' = every issue of the " +
              "project. A 'feedback' key creates no issue, so it needs 'all'.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      if (!scope.access.isOwner) {
        return fail(
          "forbidden",
          "Only the project owner can configure a webhook.",
        );
      }
      const result = await updateIntegrationWebhook({
        projectId: scope.access.project.id,
        integrationId: args.integration_id,
        input: {
          webhook_url: args.url,
          webhook_events: args.events,
          webhook_scope: args.scope,
        },
        actor: "agent",
      });
      if (!result.ok) {
        switch (result.errorKey) {
          case "webhookInvalidUrl":
            return fail(
              "invalid_params",
              "url must be an http(s) URL on a publicly reachable host, or null.",
            );
          case "webhookHumanOnly":
            return fail(
              "forbidden",
              "Choosing where a webhook delivers is the owner's own gesture, made " +
                "in Settings → Integrations — a destination cannot be set or moved " +
                "through this API. Relay that to the user as-is. Passing url: null " +
                "to turn the webhook off, or changing the events and scope of the " +
                "destination already in place, is still allowed.",
            );
          case "webhookInvalidConfig":
            return fail("invalid_params", "Unknown event or scope.");
          case "webhookIssuesOnly":
            return fail(
              "invalid_params",
              "That is a 'feedback' key: it creates no issue, so it has no " +
                "webhook. Only an 'issues' key can have one.",
            );
          case "integrationNotFound":
            return fail(
              "not_found",
              "No active integration with that id in this project.",
            );
          default:
            return fail("database_error", "Could not configure the webhook.");
        }
      }
      return ok({
        webhook: {
          url: result.integration.webhook_url,
          events: result.integration.webhook_events,
          scope: result.integration.webhook_scope,
          // Without a URL there is nothing to implement: the receiver contract
          // only comes with a URL.
          ...(result.integration.webhook_url
            ? { contract: integrationWebhookDoc() }
            : {}),
        },
      });
    },
  );

  // ── Routines (MIN-185) ──────────────────────────────────────────────
  //
  // The description of `minddy_create_routine` is what `catalog.ts` replays
  // in `/llms.txt`: it must stand alone and, above all, SAY WHAT A ROUTINE IS
  // NOT. A recurring issue and a routine look alike from a distance; without
  // that sentence a client creates the wrong one, and nobody notices until
  // it runs.
  server.registerTool(
    "minddy_list_routines",
    {
      title: "List routines",
      description:
        "List the project's ROUTINES — scheduled or event-triggered Numo conversations that use " +
        "Minddy tools directly. Each one gives its id, title, the instruction it " +
        "runs, its trigger (schedule, issue/feedback event or database arrival, including conditions and delay), " +
        "cadence fields for schedules (frequency + hour/minute + weekdays or days_of_month + " +
        "IANA timezone), spending cap, whether it is enabled, when it last ran, when " +
        "it runs next, and the code of the last missed occurrence. Call " +
        "it before creating one, to adjust what is already scheduled instead of " +
        "stacking a second routine doing the same job.",
      inputSchema: z.object({ project_id: PROJECT_ID }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const rows = await listProjectRoutinesForAgent(scope.userId, scope.access.project.id);
      return ok({ routines: rows.map(mcpRoutine) });
    },
  );

  server.registerTool(
    "minddy_create_routine",
    {
      title: "Create routine",
      description: CREATE_ROUTINE_DESCRIPTION,
      inputSchema: z.object({
        project_id: PROJECT_ID,
        trigger: ROUTINE_TRIGGER_SCHEMA.optional(),
        prompt: z
          .string()
          .min(1)
          .describe(
            "The instruction Numo receives at every occurrence, in the user's " +
              "language. Numo may use Minddy tools or pause for owner input.",
          ),
        frequency: z
          .enum(ROUTINE_FREQUENCIES).optional()
          .describe(
            "'daily', 'weekly' (then pass weekdays) or 'monthly' (then pass days_of_month).",
          ),
        hour: z
          .number()
          .int()
          .min(0)
          .max(23).optional()
          .describe("Hour of the run, 0–23, expressed IN `timezone`."),
        timezone: z
          .string()
          .describe(
            "IANA timezone the hour is expressed in ('Europe/Paris', " +
              "'America/New_York'). REQUIRED, and it must be the USER'S timezone: " +
              "pass the one their machine reports, never guess, never default to " +
              "UTC — a wrong timezone runs the routine hours off, every single " +
              "time, and nothing on screen says so. An unknown name is refused.",
          ),
        minute: z
          .number()
          .int()
          .min(0)
          .max(59)
          .optional()
          .describe("Minute, 0–59. Default 0."),
        weekdays: z
          .array(z.number().int().min(0).max(6))
          .optional()
          .describe(
            "Days of the week a 'weekly' routine runs on: 0 = Sunday, 1 = Monday … " +
              "6 = Saturday. SEVERAL are allowed — [1, 4] means every Monday AND " +
              "Thursday. At least one is required for 'weekly'; REFUSED on other " +
              "cadences.",
          ),
        days_of_month: z
          .array(z.number().int().min(1).max(31))
          .optional()
          .describe(
            "Days of the month a 'monthly' routine runs on, 1–31. SEVERAL are " +
              "allowed — [1, 15] means the 1st AND the 15th. On a shorter month a " +
              "day falls back to that month's last day (31 in February = the 28th), " +
              "never skipping a month. At least one is required for 'monthly'; " +
              "REFUSED on other cadences.",
          ),
        max_spend_percent: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            "Cap on what ONE occurrence may spend, as a percentage of the " +
              "owner's monthly usage budget. OMIT unless the user asks for a cap: " +
              "the default (15) lets a routine run all month without eating the " +
              "budget, and 100 removes the cap. Raise it for a routine that runs " +
              "rarely and must finish its job (a monthly security review at 50); " +
              "lower it for one that runs every day (an inventory at 5). It " +
              "does not apply to owners running on their own API key.",
          ),
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const result = await createRoutineForAgent({
        projectId: scope.access.project.id,
        actorId: scope.userId,
        prompt: args.prompt,
        trigger: args.trigger,
        maxSpendPercent: args.max_spend_percent ?? null,
        frequency: args.frequency,
        hour: args.hour,
        minute: args.minute,
        weekdays: args.weekdays ?? null,
        daysOfMonth: args.days_of_month ?? null,
        timezone: args.timezone,
      });
      if (!result.ok) return routineFailure(result);
      return ok({ routine: mcpRoutine(result.routine) });
    },
  );

  server.registerTool(
    "minddy_update_routine",
    {
      title: "Update routine",
      description: updateRoutineDescription("minddy_list_routines"),
      inputSchema: z.object({
        project_id: PROJECT_ID,
        trigger: ROUTINE_TRIGGER_SCHEMA.optional(),
        routine_id: z.string().uuid().describe("From minddy_list_routines."),
        prompt: z
          .string()
          .min(1)
          .optional()
          .describe(
            "REPLACES the current instruction. The title is rewritten from it — " +
              "there is no name to pass.",
          ),
        enabled: z
          .boolean()
          .optional()
          .describe(
            "false pauses the routine; true re-arms it on its next occurrence.",
          ),
        frequency: z.enum(ROUTINE_FREQUENCIES).optional(),
        hour: z.number().int().min(0).max(23).optional(),
        minute: z.number().int().min(0).max(59).optional(),
        weekdays: z
          .array(z.number().int().min(0).max(6))
          .optional()
          .describe("0 = Sunday … 6 = Saturday. Several allowed."),
        days_of_month: z.array(z.number().int().min(1).max(31)).optional(),
        timezone: z
          .string()
          .optional()
          .describe(
            "IANA timezone of the hour. Pass the user's, never a guess.",
          ),
        max_spend_percent: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe(
            "New cap on what ONE occurrence may spend, as a percentage of the owner's " +
              "monthly usage budget (100 = no cap of its own). This is what to " +
              "change when a run stopped on its cap and the user wants it to go " +
              "further — not the plan.",
          ),
      }),
      annotations: WRITE_IDEMPOTENT,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const result = await updateRoutineForAgent({
        routineId: args.routine_id,
        // The routine must belong to the project the call was authorized in.
        projectId: scope.access.project.id,
        trigger: args.trigger,
        actorId: scope.userId,
        ...(args.prompt !== undefined ? { prompt: args.prompt } : {}),
        ...(args.enabled !== undefined ? { enabled: args.enabled } : {}),
        ...(args.max_spend_percent !== undefined
          ? { maxSpendPercent: args.max_spend_percent }
          : {}),
        ...(args.frequency !== undefined ? { frequency: args.frequency } : {}),
        ...(args.hour !== undefined ? { hour: args.hour } : {}),
        ...(args.minute !== undefined ? { minute: args.minute } : {}),
        ...(args.weekdays !== undefined ? { weekdays: args.weekdays } : {}),
        ...(args.days_of_month !== undefined
          ? { daysOfMonth: args.days_of_month }
          : {}),
        ...(args.timezone !== undefined ? { timezone: args.timezone } : {}),
      });
      if (!result.ok) return routineFailure(result);
      return ok({ routine: mcpRoutine(result.routine) });
    },
  );

  server.registerTool(
    "minddy_delete_routine",
    {
      title: "Delete routine",
      description:
        "Move a routine to the TRASH. OWNER ONLY. It stops running at once and " +
        "leaves the list, but nothing is destroyed: its past executions stay with " +
        "it, and the user can restore it as it was — cadence, instruction, " +
        "next occurrence and history — from Trash in the app, for a few weeks. " +
        "After that the nightly sweep deletes it for good, executions included. " +
        "To simply stop it from running while keeping it in the list, pass " +
        "enabled: false to minddy_update_routine instead. Confirm with the user " +
        "before deleting one they did not just create by mistake.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        routine_id: z.string().uuid().describe("From minddy_list_routines."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const result = await deleteRoutineForAgent({
        routineId: args.routine_id,
        projectId: scope.access.project.id,
        actorId: scope.userId,
      });
      if (!result.ok) return routineFailure(result);
      return ok({ deleted: true, routine_id: args.routine_id });
    },
  );

  server.registerTool(
    "minddy_regenerate_integration_key",
    {
      title: "Regenerate integration key",
      description:
        "Replace an integration's API key, e.g. one that leaked or was lost. OWNER " +
        "ONLY. The old key stops working immediately, for every app still using it, " +
        "and cannot be restored: call it only when the user asks for it. The " +
        "integration keeps its name, issues, objective and webhook. The result " +
        "carries the new plaintext key ONCE — it is never readable again, so write " +
        "it to the server-side environment (`env_var` names the usual variable; " +
        "never client-side, never committed) before doing anything else, then have " +
        "the app redeployed. When `webhook` is not null, its signatures are now " +
        "computed with the new key, so the receiver needs it too. A revoked " +
        "integration cannot get a new key: create another one. Get the id from " +
        "minddy_list_integrations.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        integration_id: z
          .string()
          .uuid()
          .describe("From minddy_list_integrations."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      if (!scope.access.isOwner) {
        return fail(
          "forbidden",
          "Only the project owner can regenerate an integration key.",
        );
      }
      const result = await regenerateIntegrationKey({
        projectId: scope.access.project.id,
        integrationId: args.integration_id,
      });
      if (!result.ok) {
        return result.errorKey === "integrationNotFound"
          ? fail(
              "not_found",
              "No active integration with that id in this project.",
            )
          : fail("database_error", "Could not regenerate the integration key.");
      }
      const { integration, key } = result;
      return ok({
        integration: {
          id: integration.id,
          name: integration.name,
          kind: integration.kind,
        },
        key,
        env_var: INTEGRATION_ENV_VAR[integration.kind],
        webhook: agentIntegrationWebhook(integration),
      });
    },
  );

  server.registerTool(
    "minddy_revoke_integration",
    {
      title: "Revoke integration",
      description:
        "Revoke an integration's API key: it stops working immediately, for every " +
        "app still using it. OWNER ONLY and IRREVERSIBLE — there is no un-revoke, " +
        "and a new key means redeploying whatever held the old one. Use it to clean " +
        "up a key you just created by mistake; otherwise confirm with the user " +
        "first. Get the id from minddy_list_integrations.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        integration_id: z
          .string()
          .uuid()
          .describe("From minddy_list_integrations."),
      }),
      annotations: { ...WRITE, destructiveHint: true },
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      if (!scope.access.isOwner) {
        return fail(
          "forbidden",
          "Only the project owner can revoke an integration.",
        );
      }
      const result = await revokeIntegration({
        projectId: scope.access.project.id,
        integrationId: args.integration_id,
      });
      if (!result.ok) {
        return result.errorKey === "integrationNotFound"
          ? fail(
              "not_found",
              "No active integration with that id in this project.",
            )
          : fail("database_error", "Could not revoke the integration.");
      }
      return ok({ revoked: true, integration_id: args.integration_id });
    },
  );
}
