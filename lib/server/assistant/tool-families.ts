import { NUMO_TOOL_NAMES, numoToolPolicy, type NumoToolFamily, type NumoToolName } from "./tool-policy";

/**
 * Numo's tool families (MIN-1001): which tools every turn sends, and the line
 * the "More tools" catalog gives the others. A tool names its family in its
 * policy row (`tool-policy.ts`, `family`), so a family's members come from
 * there; this table holds what a family says about itself. The prompt gives a
 * family's rule (`prompt.ts`) only in a turn that offers one of its tools, and
 * `search_tools` loads a family by its catalog name (`tool-loading.ts`), so
 * both read their members here.
 */
interface ToolFamilyMeta {
  /**
   * The members a prompt rule names, in the order it names them; the other
   * members follow in policy order.
   */
  ruleOrder?: readonly NumoToolName[];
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

const FAMILY_META = {
  routines: {
    ruleOrder: ["create_routine", "list_routines", "update_routine", "list_routine_runs", "read_routine_occurrence"],
    alwaysSent: ["list_routines"],
    catalog: { name: "Routines", summary: "work the whole PROJECT shares, run on a schedule or triggered by project events (every member sees it): create, change and read their runs" },
  },
  reminders: {
    ruleOrder: ["create_watch", "list_watches", "update_watch", "cancel_watch"],
    catalog: { name: "Reminders", summary: "watch something for the user and act or notify when it happens: an issue reaching a status, a new comment on an issue, an objective reaching a status, a date (\"tell me when MIN-42 is done\", \"remind me on Friday\"), and the user's own recurring habits" },
  },
  // Its rule asks for silent use, so it stays sent wherever it is offered.
  journal: {
    alwaysSent: "all",
  },
  webSearch: {
    alwaysSent: "all",
  },
  savedViews: {
    catalog: { name: "Saved views", summary: "kanban views of a project or the cross-project board" },
  },
  objectivesAndCategories: {
    catalog: { name: "Objectives and categories", summary: "create and edit objectives and their comments, create, rename and order categories" },
  },
  issueComments: {
    catalog: { name: "Issue comments", summary: "delete one of the user's own comments on an issue" },
  },
  issueRelations: {
    catalog: { name: "Issue relations and backlog", summary: "link issues (blocks, relates, duplicates) and propose a starting backlog" },
  },
  cycles: {
    catalog: { name: "Cycles", summary: "the user's personal planning cycle: read, fill, add, move and remove issues" },
  },
  notebook: {
    catalog: { name: "Task notebook", summary: "tick, rewrite or replace tasks of the user's notebook" },
  },
  pages: {
    catalog: { name: "Pages and databases", summary: "create and edit wiki pages, databases, their entries and views, and the calculations under their number columns; answer and resolve a page's comment threads" },
  },
  feedback: {
    catalog: { name: "Feedback", summary: "the public feedback board: read posts, answer, link, promote and configure it" },
  },
  integrations: {
    catalog: { name: "Integrations", summary: "API integrations and webhooks of a project" },
  },
  commits: {
    catalog: { name: "Commits", summary: "link a commit pushed without a pull request to an issue, or unlink it" },
  },
  pullRequestActions: {
    catalog: { name: "Pull request actions", summary: "merge, edit, comment on and resolve threads of a pull request" },
  },
  projectSettings: {
    catalog: { name: "Projects, settings and members", summary: "create a project, change its icon, link its GitHub or GitLab repository or its folder on a computer, project settings and statistics, invitations, roles and members" },
  },
  codeAgents: {
    catalog: { name: "Code agents", summary: "start the user's code agent (Claude Code, Codex and others) on one of their computers, only when the user asks for an agent or for code to be written or fixed" },
  },
  mcpConnections: {
    catalog: { name: "MCP connections", summary: "set up a connection to another service's MCP server" },
  },
  account: {
    catalog: { name: "Account and usage", summary: "the user's settings, statistics and AI usage" },
  },
  trash: {
    catalog: { name: "Trash", summary: "list what was deleted and restore it" },
  },
} as const satisfies Record<NumoToolFamily, ToolFamilyMeta>;

function membersOf(family: NumoToolFamily, ruleOrder: readonly NumoToolName[] = []): readonly NumoToolName[] {
  const members = NUMO_TOOL_NAMES.filter((name) => numoToolPolicy(name)?.family === family);
  return [...ruleOrder, ...members.filter((name) => !ruleOrder.includes(name))];
}

type FamilyMeta = typeof FAMILY_META;

export const TOOL_FAMILIES = Object.fromEntries(
  Object.entries(FAMILY_META).map(([family, meta]) => [
    family,
    { ...meta, tools: membersOf(family as NumoToolFamily, "ruleOrder" in meta ? meta.ruleOrder : []) },
  ]),
) as { [Family in keyof FamilyMeta]: FamilyMeta[Family] & { tools: readonly NumoToolName[] } };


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
