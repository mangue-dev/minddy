"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Activity01Icon, AiAutoRotateIcon, AiBrain01Icon, BotIcon, CalendarClockIcon, FileImportIcon, GiftIcon, ArrowRight01Icon, Book01Icon, Book02Icon, BookOpen01Icon, Cancel01Icon, DashboardSpeedIcon, Delete02Icon, FileAddIcon as FilePlus2, FileEditIcon as FilePen, FileSearchIcon, FileStackIcon as FileStack, FilterIcon, Folder01Icon, FolderAddIcon, GitBranchIcon, GitCommitIcon, GitMergeIcon, GitPullRequestIcon, GlobeIcon, Image01Icon, InboxIcon, LayoutGridIcon, Link02Icon, ListIcon, MailRemove01Icon, Message01Icon, MessageCircleQuestionMarkIcon as MessageCircleQuestion, MessageMultiple01Icon, Notebook01Icon, NotebookIcon, Plug01Icon, Search01Icon, Settings02Icon, SlidersHorizontalIcon, SparklesIcon, Tag01Icon, TagsIcon, Target01Icon, TaskDone01Icon, CheckIcon, Undo02Icon, UserAdd01Icon, UserGroupIcon, UserIcon, UserMinus01Icon, UserSettings01Icon } from "@hugeicons/core-free-icons";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { COARSE_HIT_AREA, COARSE_TOUCH_ACTION } from "@/components/ui/touch-target";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";
import { matchAskUserAnswers, parseAskUserQuestions } from "@/lib/ask-user";
import { AgentOrb, type AgentOrbState } from "@/components/agent-orb";
import { AppIcon } from "@/components/icon";
import { SeedProposalCard } from "./seed-proposal-card";
import { WatchProposalCard, watchProposalOf } from "./watch-proposal-card";
import { liveSecretOf, SecretCallout } from "./secret-callout";
import { resultObject, resultRecord, seedProposalFields } from "@/lib/numo-tool-results";
import { useGroupedActions } from "./grouped-actions-context";
import type { MessageKey } from "@/lib/i18n-keys";
import { isNumoReadTool, type NumoToolName } from "@/lib/server/assistant/tool-policy";
import type { SeedProposal } from "@/lib/seed/types";
import {
  WAITS_FOR_USER_TOOL_NAMES,
  type ToolCallFamily,
  type ToolCallItem,
  type ToolCallLabelResolver,
} from "@/lib/tool-call-view";
import { useToolCallPresenter, type ToolCallPresenter } from "./tool-call-presenter";
import { AGENTS_ICON, ROUTINE_ICON } from "@/components/feature-icons";
import { useOptionalPullRequestPanelActions } from "@/lib/pull-request-panel-context";
import { agentSessionHref, issueHref, objectiveHref, pagePath, projectHref, pullRequestHref, recordRef, routineHref, withQuery } from "@/lib/app-urls";
import { McpServiceLogo } from "@/components/mcp-service-logo";
import { useAuthOptional } from "@/lib/auth-context";
import { mcpServiceForUrl } from "@/lib/mcp-catalog";
import { useMcpConnections } from "@/lib/use-mcp-connections";

interface ToolCallListProps {
  items: ToolCallItem[];
  /**
   * Hides the ask_user lines in this group: the host draws the open question
   * in place of the composer (MIN-86), and the thread only shows past
   * questions, as folded tool lines.
   */
  askUserHidden?: boolean;
  /**
   * The user's answer to this message's ask_user questions (the next user
   * message, hidden from the thread), shown in the line's details.
   */
  askUserAnswer?: string | null;
  /**
   * Whether this message carries the seed proposal (MIN-173) that still waits
   * for the user. It then shows as a card to review and create; proposals
   * from earlier turns stay lines.
   */
  seedLive?: boolean;
  /** The proposal's tickets were just created (how many). */
  onSeedCreated?: (created: number) => void;
  /** Draws a reminder's approval card under its line. Off where the host
   *  draws it under the turn's answer instead. */
  watchProposals?: boolean;
}

/** The proposal a `propose_backlog` result carries, unless it was lost on the
 * way (an older result format, a truncated message). */
function seedProposalOf(
  result: unknown,
): { projectId: string; proposal: SeedProposal } | null {
  const fields = seedProposalFields(result);
  return fields ? { projectId: fields.projectId, proposal: fields.proposal as unknown as SeedProposal } : null;
}

/** The `ToolCall` translator that `useTranslations` and `getTranslations`
 * return. A hand-written `(key: string, values?: any)` signature would accept
 * any key, including a placeholder key called without its values. */
type TranslateFn = ReturnType<typeof useTranslations<"ToolCall">>;

type ToolCallKey = MessageKey<"ToolCall">;

/** A line whose label reads the call's arguments or result. */
interface ToolLabelFn {
  icon: AppIcon;
  /** The label reads a count or a field of the result: a call that completed
   *  with no result (a journal reader whose result was cut) shows the generic
   *  done label instead of an invented zero (MIN-1109). */
  needsResult?: true;
  getLabel: (
    args: Record<string, unknown>,
    result: Record<string, unknown> | undefined,
    success: boolean,
    status: ToolCallItem["status"],
    t: TranslateFn,
  ) => string;
}

/**
 * A line that only depends on the call's state: one message while running,
 * one once done, and one on failure. Without `failure`, a failed call keeps
 * the done message. `count` passes the length of a result list, or a number
 * field of the result, to the done message.
 */
interface ToolLabelKeys {
  icon: AppIcon;
  running: ToolCallKey;
  success: ToolCallKey;
  failure?: ToolCallKey;
  count?: { list: string } | { number: string };
}

type ToolMeta = ToolLabelFn | ToolLabelKeys;

function safeParseArgs(args?: string): Record<string, unknown> {
  if (!args) return {};
  try {
    return JSON.parse(args);
  } catch {
    return {};
  }
}

function queryLabel(args: Record<string, unknown>): string {
  const raw = typeof args.query === "string" ? args.query.trim() : "";
  if (!raw) return "…";
  return raw.length > 40 ? `${raw.slice(0, 40)}…` : raw;
}

function resultCount(
  result: Record<string, unknown> | undefined,
  key: string,
): number {
  const rows = result?.[key] as Array<unknown> | undefined;
  return rows?.length ?? 0;
}

function resultNumber(result: Record<string, unknown> | undefined, key: string): number {
  const value = result?.[key];
  return typeof value === "number" ? value : 0;
}

function metaLabel(
  meta: ToolMeta,
  args: Record<string, unknown>,
  result: Record<string, unknown> | undefined,
  success: boolean,
  status: ToolCallItem["status"],
  t: TranslateFn,
): string {
  if ("getLabel" in meta) return meta.getLabel(args, result, success, status, t);
  if (status === "running") return t(meta.running);
  if (!success && meta.failure) return t(meta.failure);
  if (!meta.count) return t(meta.success);
  const count = "list" in meta.count
    ? resultCount(result, meta.count.list)
    : resultNumber(result, meta.count.number);
  return t(meta.success, { count });
}

/** Reading a wiki page, or a database page's views. */
const PAGE_READ_META: ToolMeta = {
  icon: Book02Icon,
  getLabel: (_args, result, success, status, t) => {
    if (status === "running") return t("loadingPage");
    if (!success) return t("pageNotFound");
    const title = typeof result?.title === "string" ? result.title.trim() : "";
    return title ? t("pageLoadedWithTitle", { title }) : t("pageLoaded");
  },
};

/**
 * Each tool's line in the thread. Every Numo tool has one (a missing entry
 * does not compile); the instance administration tools are listed too.
 */
const TOOL_META: Record<NumoToolName, ToolMeta> & Record<string, ToolMeta | undefined> = {
  get_help: { icon: MessageCircleQuestion, running: "readingProductHelp", success: "productHelpRead", failure: "readProductHelpFailed" },
  list_projects: { icon: LayoutGridIcon, running: "loadingProjects", success: "foundProjects", count: { list: "projects" } },
  list_inbox: { icon: InboxIcon, running: "loadingInbox", success: "foundInboxNotifications", count: { list: "notifications" } },
  list_issues: { icon: ListIcon, running: "loadingIssues", success: "foundIssues", count: { list: "issues" } },
  search_issues: {
    icon: Search01Icon,
    needsResult: true,
    getLabel: (args, result, success, status, t) => {
      if (status === "running")
        return t("searchingIssues", { query: queryLabel(args) });
      if (!success) return t("readFailed");
      return t("foundIssues", { count: resultCount(result, "issues") });
    },
  },
  get_issue: {
    icon: FileSearchIcon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("loadingIssue");
      if (!success) return t("issueNotFound");
      const issue = resultObject(result, "issue");
      const identifier =
        typeof issue?.identifier === "string" ? issue.identifier : null;
      return identifier
        ? t("issueLoadedWithId", { identifier })
        : t("issueLoaded");
    },
  },
  list_members: { icon: UserGroupIcon, running: "loadingMembers", success: "foundMembers", count: { list: "members" } },
  get_project_stats: { icon: Activity01Icon, running: "loadingProjectStats", success: "projectStatsLoaded", failure: "loadProjectStatsFailed" },
  get_objective: {
    icon: Target01Icon,
    needsResult: true,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("loadingObjectives");
      if (!success) return t("readFailed");
      return t("foundObjectives", { count: result?.objective ? 1 : 0 });
    },
  },
  list_objectives: { icon: Target01Icon, running: "loadingObjectives", success: "foundObjectives", count: { list: "objectives" } },
  list_categories: { icon: TagsIcon, running: "loadingCategories", success: "foundCategories", count: { list: "categories" } },
  list_views: { icon: SlidersHorizontalIcon, running: "loadingViews", success: "foundViews", count: { list: "views" } },
  create_issue: {
    icon: FilePlus2,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("creatingIssue");
      if (!success) return t("createIssueFailed");
      const issue = resultObject(result, "issue");
      const identifier =
        typeof issue?.identifier === "string" ? issue.identifier : null;
      return identifier
        ? t("issueCreatedWithId", { identifier })
        : t("issueCreated");
    },
  },
  // Starting a project through conversation (MIN-173). The proposal that
  // still waits shows as a card (see `ToolCallList`); this line is what
  // remains once the conversation moves on.
  propose_backlog: {
    icon: SparklesIcon,
    needsResult: true,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("proposingBacklog");
      if (!success) return t("proposeBacklogFailed");
      const count = typeof result?.issues === "number" ? result.issues : 0;
      return t("backlogProposed", { count });
    },
  },
  update_issues: {
    icon: FilePen,
    getLabel: (args, result, success, status, t) => {
      const ids =
        (Array.isArray(args.issue_ids) ? args.issue_ids.length : 0) +
          (Array.isArray(args.updates) ? args.updates.length : 0) || 1;
      if (status === "running") return t("updatingIssues", { count: ids });
      if (!success) return t("updateIssuesFailed");
      const updated =
        typeof result?.updated === "number" ? result.updated : ids;
      return t("issuesUpdated", { count: updated });
    },
  },
  append_to_plan: {
    icon: TaskDone01Icon,
    getLabel: (args, _result, success, status, t) => {
      if (args.field === "description") {
        if (status === "running") return t("appendingToDescription");
        return success ? t("descriptionAppended") : t("appendToDescriptionFailed");
      }
      if (status === "running") return t("appendingToPlan");
      return success ? t("planAppended") : t("appendToPlanFailed");
    },
  },
  update_plan_tasks: {
    icon: TaskDone01Icon,
    getLabel: (args, result, success, status, t) => {
      if (status === "running") return t("updatingPlanTasks");
      if (!success) return t("updatePlanTasksFailed");
      const updated =
        typeof result?.updated === "number"
          ? result.updated
          : Array.isArray(args.tasks)
            ? args.tasks.length
            : 0;
      return t("planTasksUpdated", { count: updated });
    },
  },
  edit_issue_text: {
    icon: FilePen,
    getLabel: (args, _result, success, status, t) => {
      // The plan and the description sit in different places on screen, so
      // the line names the one that changed.
      const plan = args.field !== "description";
      if (status === "running")
        return plan ? t("editingPlanText") : t("editingDescriptionText");
      if (!success) return t("editIssueTextFailed");
      return plan ? t("planTextEdited") : t("descriptionTextEdited");
    },
  },
  // Pages: the project wiki (MIN-273).
  list_pages: { icon: BookOpen01Icon, running: "loadingPages", success: "foundPages", count: { list: "pages" } },
  search_pages: {
    icon: BookOpen01Icon,
    needsResult: true,
    getLabel: (args, result, success, status, t) => {
      const query = typeof args.query === "string" ? args.query.trim() : "";
      if (status === "running")
        return query ? t("searchingPagesFor", { query }) : t("searchingPages");
      if (!success) return t("readFailed");
      return t("pagesFound", { count: resultCount(result, "pages") });
    },
  },
  get_page: PAGE_READ_META,
  create_page: {
    icon: Book01Icon,
    getLabel: (args, result, success, status, t) => {
      const title = typeof args.title === "string" ? args.title.trim() : "";
      if (status === "running") return t("creatingPage");
      if (Array.isArray(result?.pages)) {
        return result.pages.length > 0
          ? t("pagesCreated", { count: result.pages.length })
          : t("createPageFailed");
      }
      if (!success) return t("createPageFailed");
      return title ? t("pageCreatedWithTitle", { title }) : t("pageCreated");
    },
  },
  create_page_database: {
    icon: Book01Icon,
    getLabel: (args, result, success, status, t) => {
      const title = typeof args.title === "string" ? args.title.trim() : "";
      if (status === "running") return t("creatingDatabase");
      // A refused row leaves the database itself created: the label says so.
      const created = success || typeof result?.page_id === "string";
      if (!created) return t("createDatabaseFailed");
      return title ? t("databaseCreatedWithTitle", { title }) : t("pageCreated");
    },
  },
  update_page_database: { icon: Book02Icon, running: "updatingPage", success: "pageUpdated", failure: "updatePageFailed" },
  list_page_database_views: PAGE_READ_META,
  update_page_database_views: { icon: Book02Icon, running: "updatingPage", success: "pageUpdated", failure: "updatePageFailed" },
  update_page: { icon: Book02Icon, running: "updatingPage", success: "pageUpdated", failure: "updatePageFailed" },
  append_to_page: { icon: Book01Icon, running: "appendingToPage", success: "pageAppended", failure: "appendToPageFailed" },
  edit_page_text: { icon: FilePen, running: "editingPageText", success: "pageTextEdited", failure: "editPageTextFailed" },
  add_page_comment: { icon: Message01Icon, running: "addingComment", success: "commentAdded", failure: "addCommentFailed" },
  resolve_page_thread: {
    icon: CheckIcon,
    getLabel: (args, _result, success, status, t) => {
      const reopen = args.resolved === false;
      if (status === "running") return t(reopen ? "reopeningPageThread" : "resolvingPageThread");
      if (!success) return t("resolvePageThreadFailed");
      return t(reopen ? "pageThreadReopened" : "pageThreadResolved");
    },
  },
  set_issue_categories: { icon: TagsIcon, running: "settingCategories", success: "categoriesSet", failure: "setCategoriesFailed" },
  add_comment: { icon: Message01Icon, running: "addingComment", success: "commentAdded", failure: "addCommentFailed" },
  delete_comment: { icon: Delete02Icon, running: "deletingComment", success: "commentDeleted", failure: "deleteCommentFailed" },
  // Numo's memory (MIN-915): the thread says that a memory changed; Numo's
  // reply says which.
  remember: {
    icon: AiBrain01Icon,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("savingMemory");
      if (!success) return t("memoryFailed");
      return args.replaces ? t("memoryUpdated") : t("memorySaved");
    },
  },
  forget: { icon: AiBrain01Icon, running: "deletingMemory", success: "memoryDeleted", failure: "memoryFailed" },
  // Numo's search in earlier conversations (MIN-956).
  search_conversations: {
    icon: MessageMultiple01Icon,
    needsResult: true,
    getLabel: (args, result, success, status, t) => {
      const query = typeof args.query === "string" ? args.query.trim() : "";
      if (status === "running")
        return query ? t("searchingConversationsFor", { query }) : t("searchingConversations");
      if (!success) return t("searchConversationsFailed");
      return t("conversationsFound", { count: resultCount(result, "conversations") });
    },
  },
  read_conversation: { icon: MessageMultiple01Icon, running: "readingConversation", success: "conversationRead", failure: "readConversationFailed" },
  // Numo's reminders (MIN-923): set and cancelled at the user's request.
  create_watch: {
    icon: CalendarClockIcon,
    getLabel: (args, result, success, status, t) => {
      if (status === "running") return t("settingWatch");
      if (!success) return t("watchFailed");
      // With permissions, nothing is saved until the user confirms the card.
      if (result?.confirmation_required === true) return t("watchNeedsConfirmation");
      return args.replaces ? t("watchUpdated") : t("watchSet");
    },
  },
  update_watch: { icon: CalendarClockIcon, running: "updatingWatch", success: "watchUpdated", failure: "watchUpdateFailed" },
  list_watches: { icon: CalendarClockIcon, running: "listingWatches", success: "watchesListed", failure: "watchesListFailed" },
  cancel_watch: { icon: CalendarClockIcon, running: "cancelingWatch", success: "watchCanceled", failure: "watchCancelFailed" },
  // Numo's journal (MIN-927): the entry itself reaches the user on the home
  // page, so the thread only says that one was written or closed.
  journal_write: { icon: Activity01Icon, running: "writingJournal", success: "journalWritten", failure: "journalFailed" },
  journal_close: { icon: TaskDone01Icon, running: "closingJournal", success: "journalClosed", failure: "journalFailed" },
  notify_me: {
    icon: InboxIcon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("sendingNumoMessage");
      if (!success) return t("sendNumoMessageFailed");
      const reason = result?.reason;
      if (reason === "muted") return t("numoMessageMuted");
      if (reason === "duplicate") return t("numoMessageDuplicate");
      return t("numoMessageSent");
    },
  },
  add_objective_comment: { icon: Message01Icon, running: "addingComment", success: "commentAdded", failure: "addCommentFailed" },
  list_conversation_attachments: { icon: FileStack, running: "listingConversationFiles", success: "conversationFilesListed", failure: "listConversationFilesFailed" },
  read_conversation_attachment: { icon: FileSearchIcon, running: "readingConversationFile", success: "conversationFileRead", failure: "readConversationFileFailed" },
  create_file: {
    icon: FilePlus2,
    getLabel: (_a, result, success, status, t) => {
      if (status === "running") return t("creatingFile");
      if (!success) return t("createFileFailed");
      return typeof result?.file_name === "string"
        ? t("fileCreatedWithName", { name: result.file_name })
        : t("fileCreated");
    },
  },
  view_image: { icon: Image01Icon, running: "viewingImage", success: "imageViewed", failure: "viewImageFailed" },
  embed_image: { icon: Image01Icon, running: "embeddingImage", success: "imageEmbedded", failure: "embedImageFailed" },
  add_resource: { icon: Link02Icon, running: "addingResource", success: "resourceAdded", failure: "addResourceFailed" },
  create_view: {
    icon: SlidersHorizontalIcon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("creatingView");
      if (!success) return t("createViewFailed");
      const view = resultObject(result, "view");
      const name = typeof view?.name === "string" ? view.name : null;
      return name ? t("viewCreatedWithName", { name }) : t("viewCreated");
    },
  },
  update_view: { icon: SlidersHorizontalIcon, running: "updatingView", success: "viewUpdated", failure: "updateViewFailed" },
  create_objective: {
    icon: Target01Icon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("creatingObjective");
      if (!success) return t("createObjectiveFailed");
      const objective = resultObject(result, "objective");
      const name = typeof objective?.name === "string" ? objective.name : null;
      return name
        ? t("objectiveCreatedWithName", { name })
        : t("objectiveCreated");
    },
  },
  update_objective: { icon: Target01Icon, running: "updatingObjective", success: "objectiveUpdated", failure: "updateObjectiveFailed" },
  create_category: {
    icon: Tag01Icon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("creatingCategory");
      if (!success) return t("createCategoryFailed");
      const category = resultObject(result, "category");
      const name = typeof category?.name === "string" ? category.name : null;
      return name
        ? t("categoryCreatedWithName", { name })
        : t("categoryCreated");
    },
  },
  triage_decision: {
    icon: FilterIcon,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("applyingTriage");
      if (!success) return t("triageFailed");
      const decision = typeof args.decision === "string" ? args.decision : "";
      if (decision === "accept") return t("triageAccepted");
      if (decision === "decline") return t("triageDeclined");
      if (decision === "duplicate") return t("triageDuplicate");
      return t("triageApplied");
    },
  },
  update_project: { icon: Settings02Icon, running: "updatingProject", success: "projectUpdated", failure: "updateProjectFailed" },
  set_project_icon: { icon: Image01Icon, running: "updatingProjectIcon", success: "projectIconUpdated", failure: "updateProjectIconFailed" },
  create_project: { icon: FolderAddIcon, running: "creatingProject", success: "projectCreated", failure: "createProjectFailed" },
  list_repositories: { icon: GitBranchIcon, running: "loadingRepositories", success: "foundRepositories", failure: "loadRepositoriesFailed", count: { number: "total" } },
  link_repository: { icon: GitBranchIcon, running: "linkingRepository", success: "repositoryLinked", failure: "linkRepositoryFailed" },
  unlink_repository: { icon: GitBranchIcon, running: "unlinkingRepository", success: "repositoryUnlinked", failure: "unlinkRepositoryFailed" },
  link_project_folder: { icon: Folder01Icon, running: "linkingFolder", success: "folderLinked", failure: "linkFolderFailed" },
  invite_member: { icon: UserAdd01Icon, running: "invitingMember", success: "memberInvited", failure: "inviteMemberFailed" },
  remove_member: { icon: UserMinus01Icon, running: "removingMember", success: "memberRemoved", failure: "removeMemberFailed" },
  update_member_role: { icon: UserSettings01Icon, running: "updatingMemberRole", success: "memberRoleUpdated", failure: "updateMemberRoleFailed" },
  cancel_invitation: { icon: MailRemove01Icon, running: "cancellingInvitation", success: "invitationCancelled", failure: "cancelInvitationFailed" },
  update_category: { icon: Tag01Icon, running: "updatingCategory", success: "categoryUpdated", failure: "updateCategoryFailed" },
  reorder_categories: { icon: TagsIcon, running: "reorderingCategories", success: "categoriesReordered", failure: "reorderCategoriesFailed" },
  create_integration: { icon: Plug01Icon, running: "creatingIntegration", success: "integrationCreated", failure: "createIntegrationFailed" },
  update_integration_webhook: { icon: Plug01Icon, running: "updatingWebhook", success: "webhookUpdated", failure: "updateWebhookFailed" },
  update_integration_objective: { icon: Plug01Icon, running: "updatingIntegrationObjective", success: "integrationObjectiveUpdated", failure: "updateIntegrationObjectiveFailed" },
  revoke_integration: { icon: Plug01Icon, running: "revokingIntegration", success: "integrationRevoked", failure: "revokeIntegrationFailed" },
  get_feedback_board: { icon: GlobeIcon, running: "loadingFeedbackBoard", success: "feedbackBoardLoaded" },
  configure_feedback_board: {
    icon: GlobeIcon,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("configuringFeedbackBoard");
      if (!success) return t("configureFeedbackBoardFailed");
      // Publishing is the only effect visible from outside, so the line names it.
      if (args.enabled === true) return t("feedbackBoardPublished");
      if (args.enabled === false) return t("feedbackBoardUnpublished");
      return t("feedbackBoardConfigured");
    },
  },
  list_integrations: { icon: Plug01Icon, running: "loadingIntegrations", success: "foundIntegrations", count: { list: "integrations" } },
  link_issues: {
    icon: Link02Icon,
    getLabel: (args, _result, success, status, t) => {
      const removing = args.remove === true;
      if (status === "running")
        return removing ? t("unlinkingIssues") : t("linkingIssues");
      if (!success)
        return removing ? t("unlinkIssuesFailed") : t("linkIssuesFailed");
      return removing ? t("issuesUnlinked") : t("issuesLinked");
    },
  },
  list_feedback: { icon: MessageMultiple01Icon, running: "loadingFeedback", success: "foundFeedback", count: { list: "feedback" } },
  get_feedback: { icon: MessageMultiple01Icon, running: "loadingFeedbackPost", success: "feedbackPostLoaded", failure: "feedbackPostNotFound" },
  promote_feedback_to_issue: {
    icon: FilePlus2,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("promotingFeedback");
      if (!success) return t("promoteFeedbackFailed");
      const issue = resultObject(result, "issue");
      const identifier =
        typeof issue?.identifier === "string" ? issue.identifier : null;
      return identifier
        ? t("feedbackPromotedWithId", { identifier })
        : t("feedbackPromoted");
    },
  },
  link_feedback_to_issue: { icon: Link02Icon, running: "linkingFeedback", success: "feedbackLinked", failure: "linkFeedbackFailed" },
  link_feedback_to_objective: {
    icon: Link02Icon,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("updatingFeedbackObjective");
      if (!success) return t("updateFeedbackObjectiveFailed");
      return args.objective_id === null ? t("feedbackObjectiveCleared") : t("feedbackObjectiveLinked");
    },
  },
  update_feedback: { icon: MessageMultiple01Icon, running: "updatingFeedback", success: "feedbackStatusUpdated", failure: "updateFeedbackFailed" },
  unlink_feedback: { icon: Link02Icon, running: "unlinkingFeedback", success: "feedbackUnlinked", failure: "unlinkFeedbackFailed" },
  add_feedback_comment: { icon: MessageMultiple01Icon, running: "addingFeedbackComment", success: "feedbackCommentAdded", failure: "addFeedbackCommentFailed" },
  respond_to_feedback: {
    icon: MessageMultiple01Icon,
    getLabel: (args, _result, success, status, t) => {
      // An empty public response removes the published one: the line says
      // it was cleared, not answered.
      const clearing =
        typeof args.response === "string" && !args.response.trim();
      if (status === "running")
        return clearing
          ? t("clearingFeedbackResponse")
          : t("respondingToFeedback");
      if (!success) return t("respondToFeedbackFailed");
      return clearing ? t("feedbackResponseCleared") : t("feedbackResponded");
    },
  },
  // Routines (MIN-185).
  create_routine: {
    icon: ROUTINE_ICON,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("creatingRoutine");
      if (!success) return t("createRoutineFailed");
      // The title comes from the result: the tool has no name argument, and
      // minddy writes the title from the instruction.
      const routine = resultObject(result, "routine");
      const title = typeof routine?.title === "string" ? routine.title : "";
      return title ? t("routineCreatedNamed", { title }) : t("routineCreated");
    },
  },
  list_routines: { icon: ROUTINE_ICON, running: "loadingRoutines", success: "foundRoutines", count: { list: "routines" } },
  update_routine: {
    icon: ROUTINE_ICON,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("updatingRoutine");
      if (!success) return t("updateRoutineFailed");
      // Turning a routine on or off is the change people look for: name it.
      if (args.enabled === false) return t("routineDisabled");
      if (args.enabled === true) return t("routineEnabled");
      return t("routineUpdated");
    },
  },
  // Routine runs (MIN-589).
  list_routine_runs: { icon: ROUTINE_ICON, running: "loadingRoutineRuns", success: "foundRoutineRuns", count: { list: "runs" } },
  read_routine_occurrence: { icon: ROUTINE_ICON, running: "loadingRoutineOccurrence", success: "routineOccurrenceLoaded", failure: "routineOccurrenceNotFound" },
  list_pull_requests: { icon: GitPullRequestIcon, running: "loadingPullRequests", success: "foundPullRequests", failure: "listPullRequestsFailed", count: { list: "pull_requests" } },
  list_agent_conversations: { icon: AGENTS_ICON, running: "loadingAgentConversations", success: "foundAgentConversations", failure: "listAgentConversationsFailed", count: { list: "conversations" } },
  start_agent_conversation: {
    icon: AGENTS_ICON,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("startingAgentConversation");
      if (!success) return t("startAgentConversationFailed");
      const agent = stringField(resultObject(result, "conversation"), "agent");
      return agent ? t("agentConversationStartedNamed", { agent }) : t("agentConversationStarted");
    },
  },
  read_agent_conversation: { icon: AGENTS_ICON, running: "readingAgentConversation", success: "agentConversationRead", failure: "readAgentConversationFailed" },
  read_pull_request: {
    icon: GitPullRequestIcon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("loadingPullRequest");
      if (!success) return t("pullRequestNotFound");
      const number = typeof result?.number === "number" ? result.number : null;
      return number != null
        ? t("pullRequestLoadedWithNumber", { number })
        : t("pullRequestLoaded");
    },
  },
  link_pull_request: { icon: GitPullRequestIcon, running: "linkingPullRequest", success: "pullRequestLinked", failure: "linkPullRequestFailed" },
  link_commit: { icon: GitCommitIcon, running: "linkingCommit", success: "commitLinked", failure: "linkCommitFailed" },
  unlink_commit: { icon: GitCommitIcon, running: "unlinkingCommit", success: "commitUnlinked", failure: "unlinkCommitFailed" },
  // Pull request management without touching the code (MIN-550).
  merge_pull_request: {
    icon: GitMergeIcon,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("mergingPullRequest");
      if (!success) return t("mergePullRequestFailed");
      // A pull request that was already merged (the pre-check caught it) is
      // not a merge: the line says so.
      if (result?.note) return t("pullRequestAlreadyMerged");
      return t("pullRequestMerged");
    },
  },
  update_pull_request: { icon: FilePen, running: "updatingPullRequest", success: "pullRequestUpdated", failure: "updatePullRequestFailed" },
  post_pull_request_comment: { icon: Message01Icon, running: "postingPrComment", success: "prCommentPosted", failure: "prCommentFailed" },
  edit_own_pull_request_comment: { icon: MessageMultiple01Icon, running: "editingPrComment", success: "prCommentEdited", failure: "editPrCommentFailed" },
  resolve_pull_request_threads: {
    icon: CheckIcon,
    needsResult: true,
    getLabel: (_args, result, success, status, t) => {
      if (status === "running") return t("resolvingPrConversations");
      if (!success) return t("resolvePrConversationsFailed");
      // The result sorts the threads: changed, already in that state, failed.
      const changed = Array.isArray(result?.changed) ? result.changed.length : 0;
      const unchanged = Array.isArray(result?.unchanged)
        ? result.unchanged.length
        : 0;
      const failed = Array.isArray(result?.failed) ? result.failed.length : 0;
      if (failed > 0) {
        if (changed > 0) {
          return t("prConversationsPartiallyResolved", { changed, failed });
        }
        return t("resolvePrConversationsFailed");
      }
      if (changed > 0) return t("prConversationsResolved", { count: changed });
      if (unchanged > 0) {
        return t("prConversationsAlreadyResolved", { count: unchanged });
      }
      return t("resolvePrConversationsFailed");
    },
  },
  // Trash (MIN-133).
  list_trash: { icon: Delete02Icon, running: "loadingTrash", success: "foundTrashItems", count: { list: "items" } },
  move_to_trash: { icon: Delete02Icon, running: "movingToTrash", success: "movedToTrash", failure: "moveToTrashFailed" },
  restore_from_trash: { icon: Undo02Icon, running: "restoringFromTrash", success: "restoredFromTrash", failure: "restoreFromTrashFailed" },
  list_global_filter_options: { icon: SlidersHorizontalIcon, running: "loadingFilterOptions", success: "filterOptionsLoaded" },
  get_account_settings: { icon: UserIcon, running: "loadingAccountSettings", success: "accountSettingsLoaded" },
  get_user_stats: { icon: Activity01Icon, running: "loadingUserStats", success: "userStatsLoaded", failure: "loadUserStatsFailed" },
  // Instance administration (MIN-829), offered only to an admin session.
  admin_get_instance_models: { icon: BotIcon, running: "loadingInstanceModels", success: "instanceModelsLoaded", failure: "loadInstanceModelsFailed" },
  admin_get_costs: { icon: DashboardSpeedIcon, running: "loadingInstanceCosts", success: "instanceCostsLoaded", failure: "loadInstanceCostsFailed" },
  admin_update_instance_models: { icon: BotIcon, running: "updatingInstanceModels", success: "instanceModelsUpdated", failure: "updateInstanceModelsFailed" },
  admin_import_instance_models: {
    icon: FileImportIcon,
    getLabel: (args, _result, success, status, t) => {
      if (status === "running") return t("importingInstanceModels");
      if (!success) return t("importInstanceModelsFailed");
      return args.apply === true ? t("instanceModelsImported") : t("instanceModelsImportPreviewed");
    },
  },
  admin_find_account: { icon: Search01Icon, running: "findingAccount", success: "accountFound", failure: "findAccountFailed" },
  admin_get_account: { icon: UserIcon, running: "loadingAccount", success: "accountLoaded", failure: "loadAccountFailed" },
  admin_set_account_plan: { icon: GiftIcon, running: "settingAccountPlan", success: "accountPlanSet", failure: "setAccountPlanFailed" },
  // Usage plans of a self-hosted instance (MIN-864).
  admin_get_usage_plans: { icon: DashboardSpeedIcon, running: "loadingUsagePlans", success: "usagePlansLoaded", failure: "loadUsagePlansFailed" },
  admin_set_usage_plan: { icon: DashboardSpeedIcon, running: "settingUsagePlan", success: "usagePlanSet", failure: "setUsagePlanFailed" },
  get_plan_usage: { icon: DashboardSpeedIcon, running: "loadingPlanUsage", success: "planUsageLoaded", failure: "loadPlanUsageFailed" },
  update_account_settings: { icon: UserSettings01Icon, running: "updatingAccountSettings", success: "accountSettingsUpdated", failure: "updateAccountSettingsFailed" },
  get_cycle: { icon: AiAutoRotateIcon, running: "loadingCycle", success: "cycleLoaded", failure: "loadCycleFailed" },
  fill_cycle: { icon: AiAutoRotateIcon, running: "fillingCycle", success: "cycleFilled", failure: "fillCycleFailed", count: { number: "added" } },
  add_issues_to_cycle: { icon: AiAutoRotateIcon, running: "addingToCycle", success: "addedToCycle", failure: "addToCycleFailed", count: { number: "added" } },
  move_issues: { icon: AiAutoRotateIcon, running: "movingBetweenCycles", success: "movedBetweenCycles", failure: "moveBetweenCyclesFailed", count: { number: "moved" } },
  remove_issues_from_cycle: { icon: AiAutoRotateIcon, running: "removingFromCycle", success: "removedFromCycle", failure: "removeFromCycleFailed", count: { number: "removed" } },
  get_scratchpad: { icon: NotebookIcon, running: "loadingScratchpad", success: "scratchpadLoaded", failure: "loadScratchpadFailed" },
  add_scratchpad_tasks: {
    icon: Notebook01Icon,
    getLabel: (args, result, success, status, t) => {
      if (status === "running") return t("addingScratchpadTasks");
      if (!success) return t("addScratchpadTasksFailed");
      const added =
        typeof result?.added === "number"
          ? result.added
          : Array.isArray(args.tasks)
            ? args.tasks.length
            : 0;
      return t("scratchpadTasksAdded", { count: added });
    },
  },
  update_scratchpad_tasks: {
    icon: TaskDone01Icon,
    getLabel: (args, result, success, status, t) => {
      if (status === "running") return t("updatingScratchpadTasks");
      if (!success) return t("updateScratchpadTasksFailed");
      const updated =
        typeof result?.updated === "number"
          ? result.updated
          : Array.isArray(args.tasks)
            ? args.tasks.length
            : 0;
      return t("scratchpadTasksUpdated", { count: updated });
    },
  },
  set_scratchpad: { icon: Notebook01Icon, running: "updatingScratchpad", success: "scratchpadUpdated", failure: "updateScratchpadFailed" },
  edit_scratchpad_text: { icon: Notebook01Icon, running: "updatingScratchpad", success: "scratchpadUpdated", failure: "updateScratchpadFailed" },
  list_mcp_tools: { icon: Plug01Icon, running: "listingMcpTools", success: "mcpToolsListed", failure: "listMcpToolsFailed" },
  list_mcp_presets: { icon: Plug01Icon, running: "listingMcpPresets", success: "mcpPresetsListed", failure: "listMcpPresetsFailed" },
  configure_mcp_connection: { icon: Plug01Icon, running: "configuringMcpConnection", success: "mcpConnectionConfigured", failure: "configureMcpConnectionFailed" },
  call_mcp_tool: {
    icon: Plug01Icon,
    getLabel: (args, _result, success, status, t) => {
      // The wrapper tool carries the REAL MCP tool in its arguments
      // (`lib/mcp-client-tools.ts`): naming it is the whole point of the
      // line — “MCP tool completed” says nothing about WHAT ran.
      const tool = typeof args.tool === "string" && args.tool.trim() ? args.tool.trim() : null;
      // The arguments travel with it: a compact single-line JSON preview,
      // truncated here because the row truncates again with CSS — this bound
      // only keeps a 4 KB payload out of the label string.
      let preview = "";
      if (tool && args.arguments != null) {
        try {
          const json = JSON.stringify(args.arguments);
          preview = json.length > 80 ? `${json.slice(0, 80)}…` : json;
        } catch { /* Non-serializable payload: the name alone still says it. */ }
      }
      const withArgs = (label: string) => (preview ? `${label} ${preview}` : label);
      if (!tool) {
        // Absent arguments (running label without context, replay): the
        // generic wording still reads.
        if (status === "running") return t("callingMcpTool");
        return success ? t("mcpToolCalled") : t("callMcpToolFailed");
      }
      if (status === "running") return withArgs(t("callingMcpToolNamed", { tool }));
      return withArgs(
        success ? t("mcpToolCalledNamed", { tool }) : t("callMcpToolFailedNamed", { tool }),
      );
    },
  },
  web_search: {
    icon: GlobeIcon,
    needsResult: true,
    getLabel: (args, result, success, status, t) => {
      const query = queryLabel(args);
      if (status === "running") return t("searchingWeb", { query });
      if (!success) return t("webSearchFailed");
      return t("webSearched", {
        query,
        count: resultCount(result, "sources"),
      });
    },
  },
  // Answered by the loop, not a minddy tool: Numo loads the tools it was
  // not sent yet (MIN-1001).
  search_tools: { icon: FileStack, running: "loadingTools", success: "toolsLoaded", failure: "loadToolsFailed", count: { list: "loaded" } },
  // Not a tool Numo calls: the server compacts the context (MIN-954) and
  // shows it as a step of the turn.
  compact_context: { icon: FileStack, running: "compactingContext", success: "contextCompacted", failure: "contextCompactionFailed" },
  ask_user: {
    icon: MessageCircleQuestion,
    getLabel: (args, _result, _success, status, t) => {
      if (status === "running") return t("askingUser");
      const questions = parseAskUserQuestions(args);
      if (questions.length > 1)
        return t("questionsAsked", { count: questions.length });
      return questions[0]?.question || t("questionAsked");
    },
  },
};

const DEFAULT_ICON = LayoutGridIcon;

function getDefaultLabel(status: ToolCallItem["status"], t: TranslateFn): string {
  if (status === "running") return t("processing");
  return t("done");
}

/** Localized "running" label for a tool (used by the @Numo live comment to
    show the current step). `t` = useTranslations("ToolCall"). */
export function toolRunningLabel(name: string, t: TranslateFn): string {
  const meta = TOOL_META[name];
  if (!meta) return t("processing");
  return metaLabel(meta, {}, undefined, true, "running", t);
}

/**
 * A call's line. A resolver, when the thread injects one, labels the tools
 * it knows before the Numo table does: a CLI tool may share a Numo tool's
 * name without its arguments.
 */
export function toolCallLabel(item: ToolCallItem, t: TranslateFn, resolver?: ToolCallLabelResolver | null): string {
  const resolved = resolver?.label(item);
  if (resolved) return resolved;
  const meta = TOOL_META[item.name];
  if (!meta) return getDefaultLabel(item.status, t);
  const success = item.success ?? true;
  if (item.status === "complete") {
    if (success && item.result == null && labelReadsResult(meta)) return t("done");
    if (!success && !("getLabel" in meta) && !meta.failure && isNumoReadTool(item.name)) {
      return t("readFailed");
    }
  }
  const resultObj = resultRecord(item.result);
  return metaLabel(meta, safeParseArgs(item.arguments), resultObj, success, item.status, t);
}

/** The result field a label reads to count what it found. */
const COUNTED_RESULT: Record<string, string> = { get_objective: "objective", search_pages: "pages" };

/**
 * The line of a minddy tool called by another agent, over MCP, once its call
 * is described with Numo's tool name. Null when the table has no wording for
 * it, or when its label would count a result this one does not carry.
 */
export function minddyToolLabel(item: ToolCallItem, t: TranslateFn): string | null {
  const meta = TOOL_META[item.name];
  if (!meta) return null;
  if (item.status === "complete") {
    if (item.success === false && !("getLabel" in meta) && !meta.failure) return null;
    if (item.success !== false && labelReadsResult(meta)) {
      const field = "getLabel" in meta ? COUNTED_RESULT[item.name]
        : meta.count && ("list" in meta.count ? meta.count.list : meta.count.number);
      if (!field || resultRecord(item.result)?.[field] == null) return null;
    }
  }
  return toolCallLabel(item, t);
}

function labelReadsResult(meta: ToolMeta): boolean {
  return "getLabel" in meta ? meta.needsResult === true : meta.count !== undefined;
}

export function toolCallIcon(name: string): AppIcon {
  return TOOL_META[name]?.icon ?? DEFAULT_ICON;
}

/** A call's icon, the thread's presenter first. */
export function toolCallItemIcon(item: ToolCallItem, presenter?: ToolCallPresenter | null): AppIcon {
  return presenter?.icon?.(item) ?? toolCallIcon(item.name);
}

/** The MCP tools whose arguments name one connection. */
const MCP_CONNECTION_TOOLS = new Set(["list_mcp_tools", "call_mcp_tool"]);

/** The connection an MCP tool line acts on, when its arguments name one. */
export function toolCallMcpConnectionId(item: Pick<ToolCallItem, "name" | "arguments">): string | null {
  if (!MCP_CONNECTION_TOOLS.has(item.name)) return null;
  return stringField(safeParseArgs(item.arguments), "connection_id");
}

/** The figure of an MCP line: the connection's own logo (its catalog mark or
 * its site's favicon, MIN-1036), the plug while connections load or when the
 * connection is gone. */
export function McpToolCallFigure({ connectionId }: { connectionId: string }) {
  const userId = useAuthOptional()?.user?.id;
  const { data } = useMcpConnections(userId);
  const connection = data?.connections.find((candidate) => candidate.id === connectionId);
  return (
    <McpServiceLogo
      service={connection ? mcpServiceForUrl(connection.url) : undefined}
      // The plug takes the line's ink, red included, like every tool glyph.
      className={cn(TOOL_ICON_CLASS, "text-current")}
    />
  );
}

/** The orb of a running call: a search or a read looks around, the rest works. */
function toolCallOrbState(item: ToolCallItem, presenter: ToolCallPresenter | null): AgentOrbState | null {
  if (item.status !== "running") return null;
  const own = presenter?.orb?.(item);
  if (own !== undefined) return own;
  if (item.name === "compact_context") return "compacting";
  const kind = actionKind(item, presenter);
  return kind === "search" || kind === "lookup" ? "searching" : "working";
}

/** The figure of a tool line and of the heading of its group: an orb while the
 * call runs, then its icon. */
export function ToolCallFigure({ item }: { item: ToolCallItem }) {
  const presenter = useToolCallPresenter();
  const orb = toolCallOrbState(item, presenter);
  if (orb) return <AgentOrb state={orb} />;
  const connectionId = toolCallMcpConnectionId(item);
  if (connectionId) return <McpToolCallFigure connectionId={connectionId} />;
  const figure = presenter?.figure?.(item);
  if (figure) return figure;
  return <AppIcon icon={toolCallItemIcon(item, presenter)} className={TOOL_ICON_CLASS} />;
}

const toolSet = (...names: NumoToolName[]): ReadonlySet<string> => new Set(names);
const ISSUE_TOOLS = toolSet("create_issue", "get_issue", "promote_feedback_to_issue");
const PAGE_TOOLS = toolSet(
  "create_page",
  "create_page_database",
  "get_page",
  "update_page",
  "update_page_database",
  "append_to_page",
  "edit_page_text",
  "add_page_comment",
  "resolve_page_thread",
);
const OBJECTIVE_TOOLS = toolSet("create_objective", "get_objective", "update_objective");

const stringField = (record: Record<string, unknown> | undefined, key: string) =>
  typeof record?.[key] === "string" && record[key] ? (record[key] as string) : null;

/** The pull request a finished read names: it opens in the side panel. */
function toolCallPullRequestId(item: ToolCallItem): string | null {
  if (item.name !== "read_pull_request" || item.status !== "complete" || item.success === false) return null;
  return stringField(resultRecord(item.result), "id");
}

/**
 * Where the object a completed action touched lives, so its line opens it:
 * the ticket it created, read or promoted, the page it wrote, the objective
 * it set, the routine, the view or the pull request it produced.
 * Built with `lib/app-urls.ts` (short codes, never titles). `null` when the
 * action has no single object, failed, or its result lacks the ids.
 */
export function toolCallTarget(item: ToolCallItem): string | null {
  if (item.status !== "complete" || item.success === false) return null;
  const args = safeParseArgs(item.arguments);
  const result = resultRecord(item.result);
  const argProject = stringField(args, "project_id");

  if (ISSUE_TOOLS.has(item.name)) {
    const issue = resultObject(result, "issue");
    const id = stringField(issue, "id");
    const projectId = stringField(issue, "project_id") ?? argProject;
    if (!id || !projectId) return null;
    const number = typeof issue?.number === "number" ? issue.number : null;
    return issueHref(projectId, { id, number, project_id: projectId });
  }
  if (PAGE_TOOLS.has(item.name)) {
    const pageId = stringField(result, "page_id") ?? stringField(args, "page_id");
    const projectId = stringField(result, "project_id") ?? argProject;
    return pageId && projectId ? pagePath(projectId, pageId) : null;
  }
  if (OBJECTIVE_TOOLS.has(item.name)) {
    const objective = resultObject(result, "objective");
    const objectiveId = stringField(objective, "id") ?? stringField(args, "objective_id");
    const projectId = stringField(objective, "project_id") ?? argProject;
    return objectiveId && projectId ? objectiveHref(projectId, objectiveId) : null;
  }
  if (item.name === "create_routine") {
    const routineId = stringField(resultObject(result, "routine"), "id");
    return routineId ? routineHref(routineId, argProject) : null;
  }
  const pullRequestId = toolCallPullRequestId(item);
  if (pullRequestId) return pullRequestHref(pullRequestId);
  if (item.name === "read_agent_conversation" || item.name === "start_agent_conversation") {
    const conversationId = stringField(resultObject(result, "conversation"), "id");
    return conversationId ? agentSessionHref(conversationId) : null;
  }
  if (item.name === "create_view") {
    const viewId = stringField(resultObject(result, "view"), "id");
    if (!viewId) return null;
    // A personal view lives on the cross-project board.
    return argProject
      ? projectHref(argProject, undefined, { view: recordRef(viewId) })
      : withQuery("/all", { view: recordRef(viewId) });
  }
  return null;
}

// Summary of a group of actions. A finished group is described by what it
// did, per family ("2 lookups, 1 update"), not by its last action. Families
// are coarse on purpose: the summary fits on one line, and the detail is one
// click away.

type ActionKind = ToolCallFamily;

/** The order of families in the summary; failures come last. */
const ACTION_ORDER: readonly ActionKind[] = ["search", "lookup", "update", "other"];

/** Lower-case messages: they are joined into one sentence whose first letter
 * alone is capitalized (see `summarizeToolCalls`). */
const SUMMARY_KEYS: Record<ActionKind, MessageKey<"ToolCall">> = {
  search: "summarySearch",
  lookup: "summaryLookup",
  update: "summaryUpdate",
  other: "summaryOther",
};

/** The tools whose family the policy does not give. */
const ACTION_KIND: Record<string, ActionKind> = {
  call_mcp_tool: "other",
  web_search: "search",
  compact_context: "other",
  search_tools: "other",
};

function actionKind(item: ToolCallItem, resolver?: ToolCallLabelResolver | null): ActionKind {
  const resolved = resolver?.family?.(item);
  if (resolved) return resolved;
  const { name } = item;
  const known = ACTION_KIND[name];
  if (known) return known;
  // A question or a seed proposal writes nothing: it waits for the user.
  if (WAITS_FOR_USER_TOOL_NAMES.has(name)) return "other";
  if (isNumoReadTool(name)) return "lookup";
  // A tool the thread does not know (since removed) is counted without
  // claiming what it did.
  return name in TOOL_META ? "update" : "other";
}

/** The action a group of calls is doing right now: the latest one still running. */
export function runningToolCall(items: readonly ToolCallItem[]): ToolCallItem | undefined {
  return items.findLast((item) => item.status === "running");
}

/**
 * The heading of a group of two or more actions, folded or open: the running
 * action's own line while the group works, the summary of what it did once it
 * is done. The heading never turns red; the summary counts the failures and
 * the failed lines show red once the group opens.
 */
export function toolGroupLabel(items: ToolCallItem[], t: TranslateFn, resolver?: ToolCallLabelResolver | null): string {
  const running = runningToolCall(items);
  return running ? toolCallLabel(running, t, resolver) : summarizeToolCalls(items, t, resolver);
}

/** "4 lookups, 2 updates, 1 failure". */
export function summarizeToolCalls(items: ToolCallItem[], t: TranslateFn, resolver?: ToolCallLabelResolver | null): string {
  const counts = new Map<ActionKind, number>();
  let failed = 0;
  for (const item of items) {
    const kind = actionKind(item, resolver);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    if (item.success === false) failed++;
  }

  const parts = ACTION_ORDER.filter((kind) => counts.get(kind)).map((kind) =>
    t(SUMMARY_KEYS[kind], { count: counts.get(kind)! }),
  );
  // The summary covers the whole group, so a failure is not shown by the
  // line's color: it is counted at the end of the sentence.
  if (failed > 0) parts.push(t("summaryFailed", { count: failed }));

  const line = parts.join(", ");
  return line.charAt(0).toLocaleUpperCase() + line.slice(1);
}

/**
 * A past question, as a foldable tool line: opening it shows the questions
 * and the answers given. The user's answer has no bubble of its own in the
 * thread; it is shown here.
 */
function AskUserSummaryRow({
  item,
  answer,
  t,
}: {
  item: ToolCallItem;
  answer?: string | null;
  t: TranslateFn;
}) {
  const [open, setOpen] = useState(false);
  // Reads the current `{questions: [...]}` form and the legacy single
  // `{question, suggestions}` form of older stored messages.
  const questions = parseAskUserQuestions(safeParseArgs(item.arguments));
  if (questions.length === 0) return null;

  const entries = matchAskUserAnswers(questions, answer);
  const matched = entries.some((e) => e.answer !== null);
  const label = answer
    ? t("askUserAnsweredLine")
    : questions.length > 1
      ? t("questionsAsked", { count: questions.length })
      : t("questionAsked");

  return (
    <div className="flex flex-col">
      <ToolLineToggle
        open={open}
        onToggle={() => setOpen((o) => !o)}
        figure={<AppIcon icon={MessageCircleQuestion} className={TOOL_ICON_CLASS} />}
        label={label}
      />
      {open && (
        <div className="ml-6 flex flex-col gap-1.5 py-1">
          {entries.map((e, i) => (
            <div key={i} className="flex flex-col text-sm">
              <span className="text-muted-foreground">{e.question}</span>
              {matched && e.answer && (
                <span className="text-foreground">{e.answer}</span>
              )}
            </div>
          ))}
          {/* An answer that matches no question (skipped, or free text): shown whole. */}
          {answer && !matched && (
            <div className="text-sm text-foreground">{answer}</div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Work lines read at the size of the answer, only greyed (MIN-918): an
 * action is something the reader checks, not a footnote.
 */
export const TOOL_LINE_CLASS = "flex items-center gap-2 py-0.5 text-sm leading-relaxed";
export const TOOL_ICON_CLASS = "size-4 shrink-0";

/**
 * A work line that unfolds. It is a line of text and not a `Button`, which on a
 * phone takes the height and padding of one and never shrinks: a long label
 * then pushed the images at the end of the line out of the thread (MIN-1432).
 */
function ToolLineToggle({
  open,
  onToggle,
  figure,
  label,
  running = false,
  failed = false,
}: {
  open: boolean;
  onToggle: () => void;
  figure: ReactNode;
  label: string;
  running?: boolean;
  failed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={oncePerPress(onToggle)}
      className={cn(
        TOOL_LINE_CLASS,
        COARSE_HIT_AREA,
        COARSE_TOUCH_ACTION,
        "relative w-fit min-w-0 max-w-full text-left outline-hidden transition-colors hover:text-foreground",
        failed ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {figure}
      <span className={cn("min-w-0 truncate", running && "text-shimmer")}>{label}</span>
      <HugeiconsIcon icon={ArrowRight01Icon} className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")} />
    </button>
  );
}

function ToolCallRow({ item, t }: { item: ToolCallItem; t: TranslateFn }) {
  const presenter = useToolCallPresenter();
  const drawn = presenter?.render?.(item);
  if (drawn) return <>{drawn}</>;
  const details = presenter?.details?.(item);
  if (details) return <ToolCallDetailsRow item={item} t={t} presenter={presenter}>{details}</ToolCallDetailsRow>;
  return <ToolCallLine item={item} t={t} presenter={presenter} />;
}

/** A line that unfolds what the presenter adds under it, such as a command's output. */
function ToolCallDetailsRow({
  item,
  t,
  presenter,
  children,
}: {
  item: ToolCallItem;
  t: TranslateFn;
  presenter: ToolCallPresenter | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isError = item.status === "complete" && item.success === false;
  const trailing = presenter?.trailing?.(item);
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex min-w-0 items-center gap-2">
        <ToolLineToggle
          open={open}
          onToggle={() => setOpen((o) => !o)}
          figure={<ToolCallFigure item={item} />}
          label={toolCallLabel(item, t, presenter)}
          running={item.status === "running"}
          failed={isError}
        />
        {trailing}
      </div>
      {open ? <div className="ml-6 min-w-0 py-1">{children}</div> : null}
    </div>
  );
}

function ToolCallLine({
  item,
  t,
  presenter,
}: {
  item: ToolCallItem;
  t: TranslateFn;
  presenter: ToolCallPresenter | null;
}) {
  const label = toolCallLabel(item, t, presenter);
  const isError = item.status === "complete" && item.success === false;
  const href = toolCallTarget(item);
  const pullRequestId = toolCallPullRequestId(item);
  const pullRequestPanel = useOptionalPullRequestPanelActions();

  return (
    <div
      className={cn(
        TOOL_LINE_CLASS,
        isError ? "text-destructive" : "text-muted-foreground",
      )}
    >
      <ToolCallFigure item={item} />
      {/* A running action shows its orb and a shimmering label. A
          completed action that touched one object opens it. */}
      {href ? (
        <Link
          href={href}
          onNavigate={pullRequestId && pullRequestPanel ? (event) => {
            event.preventDefault();
            pullRequestPanel.openPullRequest(pullRequestId);
          } : undefined}
          className="min-w-0 truncate underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          {label}
        </Link>
      ) : (
        <span
          className={cn(
            "min-w-0 truncate",
            item.status === "running" && "text-shimmer",
          )}
        >
          {label}
        </span>
      )}
      {isError ? <HugeiconsIcon icon={Cancel01Icon} className={TOOL_ICON_CLASS} /> : null}
      {presenter?.trailing?.(item)}
    </div>
  );
}

export function ToolCallList({
  items,
  askUserHidden = false,
  askUserAnswer,
  seedLive = false,
  onSeedCreated,
  watchProposals = true,
}: ToolCallListProps) {
  const t = useTranslations("ToolCall");
  const grouped = useGroupedActions();
  const presenter = useToolCallPresenter();
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) return null;

  // ask_user (complete) renders as an interactive callout outside the list.
  const askUserCallouts = items.filter(
    (i) => i.name === "ask_user" && i.status === "complete",
  );
  // The seed proposal that still waits replaces its line: it is something to
  // review, not a past action.
  const seedCallouts =
    seedLive && onSeedCreated
      ? items.filter(
          (i) =>
            i.name === "propose_backlog" &&
            i.status === "complete" &&
            i.success !== false &&
            seedProposalOf(i.result),
        )
      : [];
  const calloutIds = new Set(
    [...askUserCallouts, ...seedCallouts].map((i) => i.id),
  );
  const rowItems = items.filter((i) => !calloutIds.has(i.id));

  const renderRows = () => {
    if (rowItems.length === 0) return null;
    if (grouped) {
      return rowItems.map((item) => <ToolCallRow key={item.id} item={item} t={t} />);
    }

    // A single action is its own line, shimmering while it runs.
    if (rowItems.length === 1) return <ToolCallRow item={rowItems[0]} t={t} />;

    const running = runningToolCall(rowItems);
    const label = toolGroupLabel(rowItems, t, presenter);

    return (
      <div className="flex flex-col">
        <div className="flex min-w-0 items-center gap-2">
          <ToolLineToggle
            open={expanded}
            onToggle={() => setExpanded((o) => !o)}
            figure={<ToolCallFigure item={running ?? rowItems[rowItems.length - 1]} />}
            label={label}
            running={Boolean(running)}
          />
          {presenter?.groupTrailing?.(rowItems)}
        </div>
        {expanded && (
          <div className="ml-2 flex flex-col border-l border-border py-1 pl-4">
            {rowItems.map((item) => (
              <ToolCallRow key={item.id} item={item} t={t} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      {renderRows()}
      {!askUserHidden &&
        askUserCallouts.map((item) => (
          <AskUserSummaryRow
            key={item.id}
            item={item}
            answer={askUserAnswer}
            t={t}
          />
        ))}
      {/* A credential the result just returned (MIN-343) shows under the
          action line, live only: a reloaded thread holds `[redacted]`. */}
      {items.map((item) => {
        const secret =
          item.status === "complete" && item.success !== false
            ? liveSecretOf(item.name, item.result)
            : null;
        return secret ? (
          <SecretCallout key={`secret-${item.id}`} envLine={secret.envLine} />
        ) : null;
      })}
      {watchProposals && items.map((item) => {
        // A recurring reminder with permissions waits for the user here,
        // unless the host draws the card under the turn's answer.
        const proposal =
          item.name === "create_watch" && item.status === "complete" && item.success !== false
            ? watchProposalOf(item.result)
            : null;
        return proposal ? <WatchProposalCard key={`watch-${item.id}`} proposal={proposal} /> : null;
      })}
      {seedCallouts.map((item) => {
        const seed = seedProposalOf(item.result)!;
        return (
          <SeedProposalCard
            key={item.id}
            projectId={seed.projectId}
            proposal={seed.proposal}
            onCreated={onSeedCreated!}
          />
        );
      })}
    </div>
  );
}
