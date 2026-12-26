import "server-only";
import { numoToolRegistry } from "../tool-registry";
import { MCP_NUMO_TOOLS } from "./mcp";
import { PERSONAL_NUMO_TOOLS } from "./personal";
import { MEMORY_NUMO_TOOLS } from "./memory";
import { JOURNAL_NUMO_TOOLS } from "./journal";
import { WEB_SEARCH_NUMO_TOOLS } from "./web-search";
import { REMINDERS_NUMO_TOOLS } from "./reminders";
import { ROUTINES_NUMO_TOOLS } from "./routines";
import { SAVED_VIEWS_NUMO_TOOLS } from "./saved-views";
import { ACCOUNT_NUMO_TOOLS } from "./account";
import { TRASH_NUMO_TOOLS } from "./trash";
import { CYCLES_NUMO_TOOLS } from "./cycles";
import { NOTEBOOK_NUMO_TOOLS } from "./notebook";
import { ISSUE_READS_NUMO_TOOLS } from "./issue-reads";
import { ISSUE_WRITES_NUMO_TOOLS } from "./issue-writes";
import { ISSUE_COMMENTS_NUMO_TOOLS } from "./issue-comments";
import { ISSUE_RELATIONS_NUMO_TOOLS } from "./issue-relations";
import { OBJECTIVES_NUMO_TOOLS } from "./objectives";
import { PAGES_READ_NUMO_TOOLS } from "./pages-read";
import { PAGES_NUMO_TOOLS } from "./pages";
import { PAGE_DATABASES_NUMO_TOOLS } from "./page-databases";
import { FEEDBACK_NUMO_TOOLS } from "./feedback";
import { INTEGRATIONS_NUMO_TOOLS } from "./integrations";
import { COMMITS_NUMO_TOOLS } from "./commits";
import { PULL_REQUESTS_NUMO_TOOLS } from "./pull-requests";
import { AGENT_CONVERSATIONS_NUMO_TOOLS } from "./agent-conversations";
import { PROJECT_SETTINGS_NUMO_TOOLS } from "./project-settings";
import { PROJECT_SETUP_NUMO_TOOLS } from "./project-setup";

/**
 * The order the catalog has always sent its tools in, frozen by
 * `__snapshots__/numo-tool-catalog.json`: it is the prefix a provider's prompt
 * cache reuses. A new tool is not listed here and follows in policy order.
 */
const ASSISTANT_TOOL_ORDER = [
  "list_projects", "list_global_filter_options", "list_mcp_tools", "call_mcp_tool", "list_mcp_presets",
  "configure_mcp_connection", "get_help", "list_inbox", "list_issues", "search_issues", "get_issue",
  "list_members", "get_project_stats", "get_objective", "list_objectives", "list_conversation_attachments",
  "read_conversation_attachment", "create_file", "view_image", "embed_image", "add_resource",
  "list_categories", "list_integrations", "list_views", "create_issue", "propose_backlog", "update_issues",
  "append_to_plan", "update_plan_tasks", "edit_issue_text", "list_pages", "search_pages", "get_page",
  "create_page", "create_page_database", "update_page_database", "list_page_database_views",
  "update_page_database_views", "update_page", "append_to_page", "edit_page_text", "add_page_comment",
  "resolve_page_thread", "set_issue_categories", "link_issues", "add_comment", "delete_comment", "remember",
  "forget", "search_conversations", "read_conversation", "create_watch", "list_watches", "cancel_watch",
  "update_watch", "journal_write", "journal_close", "notify_me", "add_objective_comment", "create_view",
  "update_view", "create_objective", "update_objective", "create_category", "triage_decision",
  "get_feedback_board", "configure_feedback_board", "list_feedback", "get_feedback",
  "promote_feedback_to_issue", "link_feedback_to_objective", "update_integration_objective",
  "link_feedback_to_issue", "unlink_feedback", "add_feedback_comment", "update_feedback",
  "respond_to_feedback", "update_project", "invite_member", "remove_member", "update_member_role",
  "cancel_invitation", "update_category", "reorder_categories", "create_integration",
  "update_integration_webhook", "revoke_integration", "get_account_settings", "update_account_settings",
  "get_user_stats", "get_plan_usage", "list_trash", "move_to_trash", "restore_from_trash", "get_cycle",
  "fill_cycle", "add_issues_to_cycle", "move_issues", "remove_issues_from_cycle", "get_scratchpad",
  "add_scratchpad_tasks", "update_scratchpad_tasks", "set_scratchpad", "edit_scratchpad_text", "web_search",
  "ask_user", "create_routine", "list_routines", "update_routine", "list_routine_runs",
  "read_routine_occurrence", "list_pull_requests", "read_pull_request", "link_pull_request", "link_commit",
  "unlink_commit", "merge_pull_request", "update_pull_request", "post_pull_request_comment",
  "edit_own_pull_request_comment", "resolve_pull_request_threads",
] as const;

export const NUMO_TOOL_REGISTRY = numoToolRegistry(
  [
    ...MCP_NUMO_TOOLS,
    ...PERSONAL_NUMO_TOOLS,
    ...MEMORY_NUMO_TOOLS,
    ...JOURNAL_NUMO_TOOLS,
    ...WEB_SEARCH_NUMO_TOOLS,
    ...REMINDERS_NUMO_TOOLS,
    ...ROUTINES_NUMO_TOOLS,
    ...SAVED_VIEWS_NUMO_TOOLS,
    ...ACCOUNT_NUMO_TOOLS,
    ...TRASH_NUMO_TOOLS,
    ...CYCLES_NUMO_TOOLS,
    ...NOTEBOOK_NUMO_TOOLS,
    ...ISSUE_READS_NUMO_TOOLS,
    ...ISSUE_WRITES_NUMO_TOOLS,
    ...ISSUE_COMMENTS_NUMO_TOOLS,
    ...ISSUE_RELATIONS_NUMO_TOOLS,
    ...OBJECTIVES_NUMO_TOOLS,
    ...PAGES_READ_NUMO_TOOLS,
    ...PAGES_NUMO_TOOLS,
    ...PAGE_DATABASES_NUMO_TOOLS,
    ...FEEDBACK_NUMO_TOOLS,
    ...INTEGRATIONS_NUMO_TOOLS,
    ...COMMITS_NUMO_TOOLS,
    ...PULL_REQUESTS_NUMO_TOOLS,
    ...AGENT_CONVERSATIONS_NUMO_TOOLS,
    ...PROJECT_SETTINGS_NUMO_TOOLS,
    ...PROJECT_SETUP_NUMO_TOOLS,
  ],
  ASSISTANT_TOOL_ORDER,
);
