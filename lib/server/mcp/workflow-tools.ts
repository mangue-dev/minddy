import "server-only";

import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { builtinWorkflowContent, builtinWorkflowContents } from "@/lib/server/builtin-workflows";
import {
  createProjectWorkflow, getProjectWorkflow, projectWorkflowsOf, updateProjectWorkflow, type WorkflowErrorKey, type WorkflowFailure,
} from "@/lib/server/project-workflows";
import { getServiceClient } from "@/lib/supabase-service";
import { locateIssueProject, resolveIssueRef } from "@/lib/server/issue-reads";
import { resolveMentionTargets } from "@/lib/server/mention-access";
import { resolveProjectPullRequest } from "@/lib/server/agent/pr-link";
import { routineWorkflowBrief } from "@/lib/server/routine-workflows";
import { projectLimit } from "@/lib/server/mcp/tool-capabilities";
import {
  fail, ok, READ_ONLY, requireProject, requireUser, resolveProject, WRITE, type ToolResult,
} from "@/lib/server/mcp/tool-helpers";
import { isUuid } from "@/lib/app-urls";
import { AUTHORING_INSTRUCTIONS, AUTHORING_WORKFLOW_ID } from "@/lib/workflows/authoring";
import { workflowBrief } from "@/lib/workflows/conduct";
import { RESULT_MAX_CHARS, workflowResultSchema, type ResultRecord } from "@/lib/workflows/result";
import {
  isBuiltinWorkflowId, workflowContentSchema, WORKFLOW_CATEGORIES, WORKFLOW_ICONS, workflowStepSchema, type ProjectWorkflow,
} from "@/lib/workflows/schema";

/**
 * Workflows on the MCP surface (MIN-1284): the methods the code agent follows
 * with a person, and the card each one ends with.
 *
 * A message only names its workflow (lib/workflow-prompt.ts); the agent reads
 * the method here, always current, instead of carrying it in the message.
 * minddy's own workflows need no project. A project's go through the caller's
 * access to it, whatever the reference: a connection limited to one project
 * finds no other.
 */

const PROJECT_ID = z.string().uuid().describe("Project UUID. Use minddy_list_projects to discover ids.");

const ERROR_TEXTS: Record<WorkflowErrorKey, [code: string, message: string]> = {
  projectNotFound: ["project_not_found", "Project not found or not accessible with this key."],
  workflowNotFound: ["workflow_not_found", "Workflow not found, or not in a project you can access. Use minddy_list_workflows."],
  readOnlyProject: ["forbidden", "Your role in this project is read-only (Reader): changing its workflows needs Member access."],
  workflowInvalid: ["invalid_params", "The workflow is not valid."],
  workflowStale: ["workflow_stale", "The workflow changed since the version you read. Read it again, then apply your change to it."],
  workflowNothingToUndo: ["conflict", "There is no change to undo."],
  workflowLimitReached: ["limit_reached", "This project has reached its number of workflows. Ask the user which one to delete."],
  databaseError: ["database_error", "A database error occurred."],
};

function workflowFailure(failure: WorkflowFailure): ToolResult {
  const [code, message] = ERROR_TEXTS[failure.errorKey];
  return fail(code, failure.detail ? `${message} ${failure.detail}` : message);
}

/** What a workflow is, without the method itself. */
const summaryOf = (workflow: ProjectWorkflow) => ({
  id: workflow.id, title: workflow.title, summary: workflow.summary, category: workflow.category,
  result: workflow.result, changes_code: workflow.changesCode, repeatable: workflow.repeatable, version: workflow.version,
});

const contentFields = {
  title: z.string().describe("Two to four words: the action."),
  summary: z.string().describe("One sentence: what it does for the person."),
  icon: z.enum(WORKFLOW_ICONS),
  category: z.enum(WORKFLOW_CATEGORIES),
  steps: z.array(workflowStepSchema).describe("What the person sees happen, two to five steps."),
  instructions: z.string().describe("Markdown the agent follows."),
  result: z.string().describe("What the person gets at the end, in a few words."),
  changes_code: z.boolean().describe("The agent edits the repository."),
  repeatable: z.boolean().describe("Doing it again every week or month makes sense."),
};

/** The tool's arguments under the names the workflow gives them. Unset ones stay out. */
function contentOf({ changes_code, repeatable, ...fields }: Record<string, unknown>): Record<string, unknown> {
  const content = { ...fields, changesCode: changes_code, repeatable };
  return Object.fromEntries(Object.entries(content)
    .filter(([key, value]) => value !== undefined && Object.hasOwn(workflowContentSchema.shape, key)));
}

type RecordRef = Pick<ResultRecord, "type" | "id" | "version">;

const recordProblem = (record: RecordRef, why: string) =>
  fail("record_not_found", `records: ${record.type} '${record.id}' ${why}`);

/** The record's UUID, from what an agent has at hand: an identifier, a number, a URL. */
async function recordId(record: RecordRef, userId: string, projectId: string | null): Promise<string | { error: ToolResult }> {
  if (isUuid(record.id)) return record.id.toLowerCase();
  if (record.type === "pull_request") {
    if (!projectId) return { error: recordProblem(record, "is not an id: pass project_id with its number or URL.") };
    const found = await resolveProjectPullRequest({ projectId, ref: record.id, userId });
    if ("pr" in found) return found.pr.id;
    return found.error === "ambiguous"
      ? { error: recordProblem(record, "is in several repositories of this project: give its URL as the id.") }
      : { error: recordProblem(record, "was not found in the repositories linked to this project. Leave it out of records and give its URL in your message.") };
  }
  if (record.type !== "issue") return { error: recordProblem(record, "is not an id minddy returned.") };
  let owner = projectId;
  if (!/^\d+$/.test(record.id)) {
    const located = await locateIssueProject(getServiceClient(), userId, record.id, projectLimit());
    if (!("projectId" in located)) return { error: recordProblem(record, "was not found in a project you can access.") };
    owner = located.projectId;
  }
  if (!owner) return { error: recordProblem(record, "names no project: use its full identifier, such as MIN-42.") };
  const scope = await resolveProject(userId, owner);
  if ("error" in scope) return { error: recordProblem(record, "was not found in a project you can access.") };
  const { project } = scope.access;
  const issue = await resolveIssueRef(getServiceClient(), { projectId: project.id, projectKey: project.key }, record.id);
  return "error" in issue ? { error: recordProblem(record, "was not found in a project you can access.") } : issue.issue.id;
}

/** Every record under its UUID, once checked that the person may open it. */
async function checkedRecords(records: readonly RecordRef[], userId: string, projectId: string | null):
  Promise<{ records: ResultRecord[] } | { error: ToolResult }> {
  const resolved: ResultRecord[] = [];
  for (const record of records) {
    const id = await recordId(record, userId, projectId);
    if (typeof id !== "string") return id;
    if (record.type === "workflow") {
      const found = await getProjectWorkflow(id, userId, projectLimit() ?? undefined);
      if (!found.ok) return { error: recordProblem(record, "was not found in a project you can access.") };
      // The version decides what the card can undo: only the current one makes sense.
      resolved.push({ type: "workflow", id, version: found.workflow.version, project_id: found.workflow.projectId });
    } else {
      resolved.push({ type: record.type, id });
    }
  }
  const mentions = resolved.flatMap(({ type, id }) => type === "workflow" ? [] : { type, id });
  const labels = await resolveMentionTargets(userId, mentions, undefined, undefined, undefined, undefined, undefined,
    undefined, undefined, undefined, undefined, projectLimit());
  const hidden = mentions.find(({ type, id }) => !labels.get(`${type}:${id}`));
  return hidden ? { error: recordProblem(hidden, "was not found in a project you can access.") } : { records: resolved };
}

export function registerWorkflowTools(server: McpServer): void {
  server.registerTool(
    "minddy_list_workflows",
    {
      title: "List workflows",
      description:
        "List the workflows a code agent can follow: the project's own when project_id is given, then minddy's. " +
        "A workflow is a method with a known result, such as challenging an idea or a security review. " +
        "Use it when the user asks which ones exist; minddy_get_workflow reads one.",
      inputSchema: z.object({ project_id: PROJECT_ID.optional() }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      let project: ReturnType<typeof summaryOf>[] = [];
      if (args.project_id) {
        const scope = await resolveProject(auth.userId, args.project_id);
        if ("error" in scope) return scope.error;
        try {
          project = (await projectWorkflowsOf(scope.access.project.id, auth.userId)).map(summaryOf);
        } catch {
          return fail("database_error", "Could not read the project's workflows.");
        }
      }
      return ok({
        project_workflows: project,
        minddy_workflows: builtinWorkflowContents().map(({ id, title, summary, category, result, changesCode, repeatable }) =>
          ({ id, title, summary, category, result, changes_code: changesCode, repeatable })),
      });
    },
  );

  server.registerTool(
    "minddy_get_workflow",
    {
      title: "Get workflow",
      description:
        "Read a workflow the user asked you to follow, then follow the `brief` it returns: " +
        "the method, how to work with the user, and the result card to end with. " +
        "With edit: true, returns its fields and version instead, to change it with minddy_update_workflow.",
      inputSchema: z.object({
        workflow: z.string().min(1).max(80).describe("The id given in the message, or from minddy_list_workflows."),
        edit: z.boolean().optional().describe("true: the fields to change, not a method to follow."),
        routine: z.string().uuid().optional().describe("Only when the message names a routine: its own version of the workflow."),
      }),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      if (args.routine) {
        try {
          const followed = await routineWorkflowBrief(args.routine, auth.userId, projectLimit() ?? undefined);
          return followed ? ok({ id: args.workflow, ...followed }) : workflowFailure({ ok: false, status: 404, errorKey: "workflowNotFound" });
        } catch {
          return fail("database_error", "Could not read the routine's workflow.");
        }
      }
      if (args.workflow === AUTHORING_WORKFLOW_ID) {
        return ok({
          id: AUTHORING_WORKFLOW_ID,
          brief: workflowBrief({
            id: null, title: "Create or change a workflow", instructions: AUTHORING_INSTRUCTIONS, result: "",
            changesCode: false, unattended: false,
          }),
        });
      }
      if (isBuiltinWorkflowId(args.workflow)) {
        const content = builtinWorkflowContent(args.workflow);
        if (args.edit) {
          return fail("forbidden", "minddy provides this workflow: it cannot be changed. Create one in the project with minddy_create_workflow.");
        }
        return ok({
          id: args.workflow, title: content.title,
          brief: workflowBrief({ ...content, id: args.workflow, unattended: false }),
        });
      }
      if (!isUuid(args.workflow)) return workflowFailure({ ok: false, status: 404, errorKey: "workflowNotFound" });
      const found = await getProjectWorkflow(args.workflow, auth.userId, projectLimit() ?? undefined);
      if (!found.ok) return workflowFailure(found);
      const { workflow } = found;
      return args.edit
        ? ok({
          ...summaryOf(workflow), project_id: workflow.projectId, icon: workflow.icon, steps: workflow.steps,
          instructions: workflow.instructions,
        })
        : ok({
          id: workflow.id, title: workflow.title, project_id: workflow.projectId, version: workflow.version,
          brief: workflowBrief({ ...workflow, unattended: false }),
        });
    },
  );

  server.registerTool(
    "minddy_publish_result",
    {
      title: "Publish workflow result",
      description:
        "End a workflow with its result card, shown to the user in the conversation. " +
        "Call it once, when the work is done, after minddy_get_workflow. The card is these arguments: nothing else is stored. " +
        "minddy adds the buttons and shows the linked records itself.",
      inputSchema: workflowResultSchema.extend({
        project_id: PROJECT_ID.optional().describe("Needed when a record is a pull request number or URL."),
      }).strict(),
      annotations: READ_ONLY,
    },
    async (args, extra) => {
      const auth = requireUser(extra);
      if ("error" in auth) return auth.error;
      if (JSON.stringify(args).length > RESULT_MAX_CHARS) {
        return fail("result_too_long", `The card is over ${RESULT_MAX_CHARS} characters. Shorten the details, or put the long part in a page.`);
      }
      let projectId: string | null = null;
      if (args.project_id) {
        const scope = await resolveProject(auth.userId, args.project_id);
        if ("error" in scope) return scope.error;
        projectId = scope.access.project.id;
      }
      try {
        const checked = await checkedRecords(args.records ?? [], auth.userId, projectId);
        if ("error" in checked) return checked.error;
        return ok({ published: true, records: checked.records });
      } catch {
        return fail("database_error", "Could not check the linked records.");
      }
    },
  );

  server.registerTool(
    "minddy_create_workflow",
    {
      title: "Create workflow",
      description:
        "Save a new workflow in a project: a method its members' code agents follow. " +
        "Read how to write one first, with minddy_get_workflow and workflow: \"" + AUTHORING_WORKFLOW_ID + "\". " +
        "Only when the user asks for a workflow.",
      inputSchema: z.object({ project_id: PROJECT_ID, ...contentFields }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const { project_id: _project, ...content } = args;
      const created = await createProjectWorkflow({
        projectId: scope.access.project.id, actorId: scope.userId, content: contentOf(content),
      });
      return created.ok ? ok({ created: true, ...summaryOf(created.workflow) }) : workflowFailure(created);
    },
  );

  server.registerTool(
    "minddy_update_workflow",
    {
      title: "Update workflow",
      description:
        "Change a project's workflow: only the fields you pass. Read it first with minddy_get_workflow and edit: true, " +
        "and pass the version it returned; fails with workflow_stale when it changed since. " +
        "The user can undo the last change. minddy's own workflows cannot be changed.",
      inputSchema: z.object({
        project_id: PROJECT_ID,
        workflow: z.string().min(1).max(80).describe("Workflow UUID, from minddy_list_workflows."),
        version: z.number().int().positive().describe("The version you read."),
        ...z.object(contentFields).partial().shape,
      }),
      annotations: WRITE,
    },
    async (args, extra) => {
      const scope = await requireProject(extra, args.project_id);
      if ("error" in scope) return scope.error;
      const { project_id: _project, workflow, version, ...changes } = args;
      if (isBuiltinWorkflowId(workflow)) {
        return fail("forbidden", "minddy provides this workflow: it cannot be changed. Create one in the project with minddy_create_workflow.");
      }
      if (!isUuid(workflow)) return workflowFailure({ ok: false, status: 404, errorKey: "workflowNotFound" });
      const updated = await updateProjectWorkflow({
        id: workflow, projectId: scope.access.project.id, actorId: scope.userId, version, changes: contentOf(changes),
      });
      return updated.ok ? ok({ updated: true, ...summaryOf(updated.workflow) }) : workflowFailure(updated);
    },
  );
}
