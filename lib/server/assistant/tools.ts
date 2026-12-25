import "server-only";
import { NUMO_TOOL_NAMES, NUMO_TOOL_POLICY, type NumoToolName } from "./tool-policy";
import { NUMO_TOOL_REGISTRY } from "./tools/index";
import type { AssistantToolDef } from "./tool-registry";

export type { AssistantToolDef };

/** Numo's tools as the model reads them, in the order of their cache prefix. */
export const ASSISTANT_TOOLS: AssistantToolDef<NumoToolName>[] = NUMO_TOOL_REGISTRY.definitions;

const VIEW_PROJECT_FILTER_PROPERTY = {
  type: "array",
  items: { type: "string" },
  description:
    "project ids (from list_projects) — keep only the issues of those projects. Global (cross-project) view only.",
} as const;

type ProjectOrPersonalToolName = {
  [Name in NumoToolName]: (typeof NUMO_TOOL_POLICY)[Name]["scope"] extends "project_or_personal" ? Name : never
}[NumoToolName];

/** What `project_id` means to each tool that may also act for the user alone (MIN-982). */
const PERSONAL_PROJECT_ID_DESCRIPTION: Record<ProjectOrPersonalToolName, string> = {
  create_watch: "The project the reminder belongs to (use list_projects to resolve one the user names), or null for a personal reminder that belongs to no project, such as a habit of the user's own (\"every day at 9:00, check the web for a concert by X\"). Only a date reminder can be personal: one on an issue or an objective names its project.",
  notify_me: "The project the note is about (use list_projects to resolve one the user names), or null for a personal note about no project, which takes no link. In a personal reminder's turn, pass null.",
  read_agent_conversation: "The project the conversation belongs to, or null for one of the user's own that belongs to no project.",
};

// Repeated on every project tool (MIN-1001): the resolution rule lives once,
// in the prompt's "Action targets" section, so each copy stays short.
const PROJECT_ID_DESCRIPTION =
  "The project's id. Resolve a project the user names with list_projects (see Action targets).";

const VIEW_PROJECT_ID_DESCRIPTION =
  "Explicit project ID, or null for the user's cross-project My issues view.";

function withProjectId<Name extends string>(
  tool: AssistantToolDef<Name>,
  projectId: { type: string | string[]; description: string },
): AssistantToolDef<Name> {
  const params = tool.function.parameters;
  return {
    ...tool,
    function: {
      ...tool.function,
      parameters: {
        ...params,
        properties: { project_id: projectId, ...params.properties },
        required: ["project_id", ...(params.required || [])],
      },
    },
  };
}

/** The project facet of a view's filters: the one filter the cross-project view has that a project view doesn't. */
function withProjectFilter<Name extends string>(tool: AssistantToolDef<Name>): AssistantToolDef<Name> {
  const params = tool.function.parameters;
  const filters = params.properties.filters as {
    properties: Record<string, unknown>;
  };
  return {
    ...tool,
    function: {
      ...tool.function,
      description: `${tool.function.description} On the global view, filters.project (project ids from list_projects) narrows it to a subset of projects.`,
      parameters: {
        ...params,
        properties: {
          ...params.properties,
          filters: {
            ...filters,
            properties: {
              ...filters.properties,
              project: VIEW_PROJECT_FILTER_PROPERTY,
            },
          },
        },
      },
    },
  };
}

/**
 * The project tools that name one issue by `issue_id` (MIN-952, the policy's
 * `projectFromIssue`): the issue already carries its project, so `project_id`
 * is optional there and the executor fills it from the issue
 * (`withIssueProject`).
 */
export const ISSUE_TARGETED_TOOLS: ReadonlySet<string> = new Set(
  NUMO_TOOL_NAMES.filter((name) => "projectFromIssue" in NUMO_TOOL_POLICY[name]),
);

const ISSUE_PROJECT_ID_DESCRIPTION =
  `${PROJECT_ID_DESCRIPTION} Optional when issue_id is given: the issue's own project is used.`;

function withOptionalProjectId<Name extends string>(
  tool: AssistantToolDef<Name>,
): AssistantToolDef<Name> {
  const params = tool.function.parameters;
  return {
    ...tool,
    function: {
      ...tool.function,
      parameters: {
        ...params,
        properties: {
          project_id: { type: "string", description: ISSUE_PROJECT_ID_DESCRIPTION },
          ...params.properties,
        },
      },
    },
  };
}

/** A tool as a conversation offers it: its `project_id` follows its scope. */
function conversationTool(tool: AssistantToolDef<NumoToolName>): AssistantToolDef<NumoToolName> {
  const name = tool.function.name;
  switch (NUMO_TOOL_POLICY[name].scope) {
    case "personal":
    case "per_item":
      return tool;
    case "project":
      return ISSUE_TARGETED_TOOLS.has(name)
        ? withOptionalProjectId(tool)
        : withProjectId(tool, { type: "string", description: PROJECT_ID_DESCRIPTION });
    case "project_or_personal":
      return withProjectId(tool, {
        type: ["string", "null"],
        description: PERSONAL_PROJECT_ID_DESCRIPTION[name as ProjectOrPersonalToolName],
      });
    case "view":
      return withProjectId(
        tool.function.parameters.properties.filters ? withProjectFilter(tool) : tool,
        { type: ["string", "null"], description: VIEW_PROJECT_ID_DESCRIPTION },
      );
  }
}

/** Every conversation uses the same tools; each project action names its target. */
export const CONVERSATION_ASSISTANT_TOOLS = ASSISTANT_TOOLS.map(conversationTool);
