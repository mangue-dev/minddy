import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import type { ProjectCapability } from "@/lib/server/project-access";

/**
 * The project capability every MCP tool needs (MIN-693,
 * docs/security/project-roles.md).
 *
 * Classified by ACTUAL effect, not by annotation: a tool that reads
 * reader-sensitive data (integration summaries) needs `write`, and a tool
 * annotated read-only that reconciles content would need `write` too.
 *
 * - `user`: personal tools (inbox, scratchpad, the personal cycle) that take
 *   no project; they must not call `requireProject`/`resolveProject`.
 * - `read`: anyone with access, readers included.
 * - `comment`: members, owners, and readers allowed to comment.
 * - `write`: owners and members.
 * - `admin`: the project owner only.
 *
 * Enforcement cannot drift: `registerMinddyTools` refuses to register a tool
 * missing from this table, and runs each handler inside the declared
 * capability, which `requireProject`/`resolveProject` enforce.
 *
 * Surface gaps (MIN-1114): Numo and the MCP deliberately differ in what they
 * offer. MCP-only on purpose: `minddy_get_project`, `minddy_get_resource`,
 * `minddy_trash_page` and `minddy_delete_routine` (Numo trashes a page or a
 * routine through `move_to_trash`). `update_feedback` exists on both, and so do
 * creating a project and linking its repository or folder (MIN-1309), except
 * that an MCP client links a folder of the computer minddy started it on, and
 * Numo one of the computers the user names. `minddy_create_secret` is MCP-only:
 * Numo has no shell to send a value from. Numo-only tools, such as project
 * settings, members and reminders, stay inside the app.
 */
export type McpToolCapability = ProjectCapability | "user";

export const MCP_TOOL_CAPABILITIES = {
  // Personal, cross-project.
  minddy_list_projects: "user",
  // A new project belongs to the caller; the repositories are those of the
  // accounts they connected (MIN-1309). A limited connection has neither.
  minddy_create_project: "user",
  minddy_list_repositories: "user",
  // Static text: the agent setup (MIN-1101), the same for every account.
  minddy_get_setup_guide: "user",
  // The caller's own connections to other services (MIN-1365), for an agent
  // minddy runs on their own computer. Personal, so a limited connection has
  // neither.
  minddy_list_mcp_tools: "user",
  minddy_call_mcp_tool: "user",
  minddy_list_inbox: "user",
  minddy_get_scratchpad: "user",
  minddy_set_scratchpad: "user",
  minddy_update_scratchpad_task: "user",
  minddy_add_scratchpad_tasks: "user",
  minddy_edit_scratchpad_text: "user",
  // The cycle core only reconciles and fills projects where the user can
  // still write, so the personal cycle tools stay open to everyone.
  minddy_get_cycle: "user",
  minddy_fill_cycle: "user",
  // The trash core (lib/server/trash.ts) checks each item: a member restores
  // what is in the projects they write in, the owner alone a project or a
  // routine. Restoring a project cannot go through its own project_id.
  minddy_list_trash: "user",
  minddy_restore_from_trash: "user",

  // Reads.
  minddy_get_project: "read",
  minddy_list_issues: "read",
  minddy_get_issue: "read",
  minddy_get_pull_request: "read",
  minddy_list_agent_conversations: "read",
  minddy_get_agent_conversation: "read",
  minddy_list_members: "read",
  minddy_get_project_stats: "read",
  minddy_list_categories: "read",
  minddy_list_objectives: "read",
  minddy_get_objective: "read",
  minddy_get_resource: "read",
  // A notebook image is the caller's own (requireUser); a project image needs read.
  minddy_get_image: "read",
  minddy_list_feedback: "read",
  minddy_get_feedback: "read",
  // Readers get the board settings without its public URL and token.
  minddy_get_feedback_board: "read",
  minddy_list_routines: "read",
  minddy_list_pages: "read",
  minddy_search_pages: "read",
  minddy_get_page: "read",
  minddy_list_page_database_views: "read",
  // minddy's own workflows need no project (MIN-1284); a project's, and the
  // records of a result card, are checked against the caller's access.
  minddy_list_workflows: "read",
  minddy_get_workflow: "read",
  // Stores nothing: the card is the call itself, in the conversation.
  minddy_publish_result: "read",

  // Internal comments.
  minddy_add_comment: "comment",
  // The core also requires the caller to be the comment's author (MIN-1049).
  minddy_delete_comment: "comment",
  minddy_add_objective_comment: "comment",
  minddy_add_feedback_comment: "comment",
  minddy_add_page_comment: "comment",
  minddy_resolve_page_thread: "comment",
  // An image for a text: whoever may comment may illustrate their comment,
  // like the browser's upload route (MIN-1030).
  minddy_upload_image: "comment",

  // Content writes.
  minddy_link_pull_request: "write",
  minddy_link_commit: "write",
  minddy_unlink_commit: "write",
  minddy_create_issue: "write",
  minddy_update_issues: "write",
  minddy_update_plan_task: "write",
  minddy_append_to_plan: "write",
  minddy_edit_issue_text: "write",
  minddy_add_resource: "write",
  minddy_link_issues: "write",
  // Only for an agent minddy runs on the caller's own computer (MIN-1292).
  minddy_link_project_folder: "write",
  minddy_create_objective: "write",
  minddy_update_objective: "write",
  minddy_reorder_categories: "write",
  minddy_add_to_cycle: "write",
  minddy_move_to_cycle: "write",
  minddy_remove_from_cycle: "write",
  minddy_update_feedback: "write",
  minddy_promote_feedback: "write",
  minddy_link_feedback_objective: "write",
  minddy_link_feedback: "write",
  minddy_unlink_feedback: "write",
  // A public reply signed by the team.
  minddy_respond_feedback: "write",
  // Read-only, but integration summaries (webhook URLs, key prefixes) are
  // hidden from readers.
  minddy_list_integrations: "write",
  // Whoever may write also needs access to the project's secrets, checked by
  // the tool; a limited connection has none (MIN-1277).
  minddy_create_secret: "write",
  minddy_create_workflow: "write",
  minddy_update_workflow: "write",
  minddy_create_page: "write",
  minddy_update_page_database: "write",
  minddy_update_page_database_views: "write",
  minddy_update_page: "write",
  minddy_append_to_page: "write",
  minddy_edit_page_text: "write",
  minddy_trash_page: "write",

  // Owner-only administration.
  minddy_update_integration_objective: "admin",
  minddy_configure_feedback_board: "admin",
  minddy_create_integration: "admin",
  minddy_configure_webhook: "admin",
  minddy_create_routine: "admin",
  minddy_update_routine: "admin",
  minddy_delete_routine: "admin",
  minddy_regenerate_integration_key: "admin",
  minddy_revoke_integration: "admin",
  minddy_link_repository: "admin",
  minddy_unlink_repository: "admin",
  minddy_set_project_icon: "admin",
} as const satisfies Record<string, McpToolCapability>;

type McpToolName = keyof typeof MCP_TOOL_CAPABILITIES;

export function mcpToolCapability(name: string): McpToolCapability | null {
  return Object.hasOwn(MCP_TOOL_CAPABILITIES, name)
    ? MCP_TOOL_CAPABILITIES[name as McpToolName]
    : null;
}

const currentCapability = new AsyncLocalStorage<McpToolCapability>();

export function runWithToolCapability<T>(
  capability: McpToolCapability,
  run: () => T
): T {
  return currentCapability.run(capability, run);
}

/**
 * The one project a limited connection reaches (MIN-1215): the token of a
 * teammate's conversation on a shared runner. `resolveProject` refuses every
 * other project, and a personal tool runs only when it is listed below.
 */
const currentProjectLimit = new AsyncLocalStorage<string | null>();

/** The personal tools a limited connection keeps: the setup text, and the project list cut to its project. */
export const PROJECT_LIMITED_USER_TOOLS: ReadonlySet<string> = new Set([
  "minddy_get_setup_guide",
  "minddy_list_projects",
]);

export function runWithProjectLimit<T>(projectId: string | null, run: () => T): T {
  return currentProjectLimit.run(projectId, run);
}

/** The project the running call is limited to, null when it has the person's whole access. */
export function projectLimit(): string | null {
  return currentProjectLimit.getStore() ?? null;
}

/**
 * The project capability the running tool declared. Outside a declared tool,
 * or for a personal tool that reaches a project anyway, it fails closed to
 * `admin`.
 */
export function declaredProjectCapability(): ProjectCapability {
  const capability = currentCapability.getStore();
  return capability === undefined || capability === "user" ? "admin" : capability;
}
