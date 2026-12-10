import type { NumoToolName } from "./tool-policy";

/**
 * Numo's tools by family (MIN-1001), in one table: which tools form a family,
 * which of them every turn sends, and the line the "More tools" catalog gives
 * the others. The prompt gives a family's rule (`prompt.ts`) only in a turn
 * that offers one of its tools, and `search_tools` loads a family by its
 * catalog name (`tool-loading.ts`), so both read their members here.
 */
interface ToolFamily {
  /** Its members, in the order its prompt rule names them. */
  tools: readonly NumoToolName[];
  /**
   * The members every turn sends, with the core tools that belong to no
   * family (`tool-loading.ts`); `"all"` for a family sent whole.
   */
  alwaysSent?: "all" | readonly NumoToolName[];
  /**
   * The family as the catalog and `search_tools` name it, and what it is
   * for in one line: the model reads it to know a tool exists. Every family
   * with a member behind `search_tools` has one.
   */
  catalog?: { name: string; summary: string };
}

export const TOOL_FAMILIES = {
  routines: {
    tools: ["create_routine", "list_routines", "update_routine", "list_routine_runs", "read_routine_occurrence"],
    alwaysSent: ["list_routines"],
    catalog: { name: "Routines", summary: "work the whole PROJECT shares, run on a schedule or triggered by project events (every member sees it): create, change and read their runs" },
  },
  reminders: {
    tools: ["create_watch", "list_watches", "update_watch", "cancel_watch"],
    catalog: { name: "Reminders", summary: "watch something for the user and act or notify when it happens: an issue reaching a status, a new comment on an issue, an objective reaching a status, a date (\"tell me when MIN-42 is done\", \"remind me on Friday\"), and the user's own recurring habits" },
  },
  // Its rule asks for silent use, so it stays sent wherever it is offered.
  journal: {
    tools: ["journal_write", "journal_close"],
    alwaysSent: "all",
  },
  webSearch: {
    tools: ["web_search"],
    alwaysSent: "all",
  },
  savedViews: {
    tools: ["list_views", "create_view", "update_view", "list_global_filter_options"],
    catalog: { name: "Saved views", summary: "kanban views of a project or the cross-project board" },
  },
  objectivesAndCategories: {
    tools: ["create_objective", "update_objective", "add_objective_comment", "create_category", "update_category", "reorder_categories"],
    catalog: { name: "Objectives and categories", summary: "create and edit objectives and their comments, create, rename and order categories" },
  },
  issueComments: {
    tools: ["delete_comment"],
    catalog: { name: "Issue comments", summary: "delete one of the user's own comments on an issue" },
  },
  issueRelations: {
    tools: ["link_issues", "propose_backlog"],
    catalog: { name: "Issue relations and backlog", summary: "link issues (blocks, relates, duplicates) and propose a starting backlog" },
  },
  cycles: {
    tools: ["get_cycle", "fill_cycle", "add_issues_to_cycle", "move_issues", "remove_issues_from_cycle"],
    catalog: { name: "Cycles", summary: "the user's personal planning cycle: read, fill, add, move and remove issues" },
  },
  notebook: {
    tools: ["update_scratchpad_tasks", "set_scratchpad", "edit_scratchpad_text"],
    catalog: { name: "Task notebook", summary: "tick, rewrite or replace tasks of the user's notebook" },
  },
  pages: {
    tools: [
      "create_page", "create_page_database", "update_page", "append_to_page", "edit_page_text",
      "update_page_database", "update_page_database_views", "list_page_database_views",
      "add_page_comment", "resolve_page_thread",
    ],
    catalog: { name: "Pages and databases", summary: "create and edit wiki pages, databases, their entries and views, and the calculations under their number columns; answer and resolve a page's comment threads" },
  },
  feedback: {
    tools: [
      "get_feedback_board", "list_feedback", "get_feedback", "add_feedback_comment", "promote_feedback_to_issue",
      "link_feedback_to_objective", "link_feedback_to_issue", "unlink_feedback", "update_feedback", "respond_to_feedback",
      "configure_feedback_board",
    ],
    catalog: { name: "Feedback", summary: "the public feedback board: read posts, answer, link, promote and configure it" },
  },
  integrations: {
    tools: ["list_integrations", "create_integration", "update_integration_objective", "update_integration_webhook", "revoke_integration"],
    catalog: { name: "Integrations", summary: "API integrations and webhooks of a project" },
  },
  commits: {
    tools: ["link_commit", "unlink_commit"],
    catalog: { name: "Commits", summary: "link a commit pushed without a pull request to an issue, or unlink it" },
  },
  pullRequestActions: {
    tools: [
      "merge_pull_request", "update_pull_request", "post_pull_request_comment", "edit_own_pull_request_comment",
      "resolve_pull_request_threads",
    ],
    catalog: { name: "Pull request actions", summary: "merge, edit, comment on and resolve threads of a pull request" },
  },
  projectSettings: {
    tools: ["update_project", "get_project_stats", "invite_member", "remove_member", "update_member_role", "cancel_invitation"],
    catalog: { name: "Project settings and members", summary: "project settings and statistics, invitations, roles and members" },
  },
  mcpConnections: {
    tools: ["list_mcp_presets", "configure_mcp_connection"],
    catalog: { name: "MCP connections", summary: "set up a connection to another service's MCP server" },
  },
  account: {
    tools: ["get_account_settings", "update_account_settings", "get_user_stats", "get_plan_usage"],
    catalog: { name: "Account and usage", summary: "the user's settings, statistics and AI usage" },
  },
  trash: {
    tools: ["list_trash", "restore_from_trash"],
    catalog: { name: "Trash", summary: "list what was deleted and restore it" },
  },
} as const satisfies Record<string, ToolFamily>;

/**
 * The instance administration tools (MIN-829) are a registry of their own
 * (`admin-tools.ts`), outside the Numo policy: the catalog matches them by
 * their `admin_` prefix.
 */
export const ADMIN_TOOL_CATALOG = {
  name: "Instance administration",
  summary: "the instance's AI models, costs and accounts (administrators only)",
};

/** The members of a family every turn sends. */
export function alwaysSentTools<Name extends string>(
  family: { tools: readonly Name[]; alwaysSent?: "all" | readonly Name[] },
): readonly Name[] {
  if (family.alwaysSent === "all") return family.tools;
  return family.alwaysSent ?? [];
}
