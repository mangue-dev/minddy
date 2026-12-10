import "server-only";
import { getToolResultCharLimit } from "../tool-result-serialization";
import { parsePlan, type ParsedPlan } from "@/lib/plan";
import { getIssue, listIssues, searchIssues } from "@/lib/server/issue-reads";
import { ISSUE_STATUSES } from "@/lib/issue-validation";
import { toolError, readCtx, planTaskList } from "./helpers";
import { defineNumoTool } from "../tool-registry";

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
export const ISSUE_READS_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_issues",
    definition: {
      type: "function",
      function: {
        name: "list_issues",
        description:
          "List the project's issues (compact rows: id, identifier, title, status, priority, effort, assignee_id, objective_id, due_date, recurrence, parent_id, category_ids). Filterable. Use this to resolve which issues the user means before editing.",
        parameters: {
          type: "object",
          properties: {
            status: {
              type: "array",
              items: { type: "string", enum: [...ISSUE_STATUSES] },
              description: "Only these statuses. Omit for all.",
            },
            assignee_id: {
              type: ["string", "null"],
              description:
                "Only issues assigned to this user_id; null = unassigned only.",
            },
            objective_id: {
              type: "string",
              description: "Only issues attached to this objective.",
            },
            category_id: {
              type: "string",
              description: "Only issues carrying this category.",
            },
            integration_id: {
              type: ["string", "null"],
              description:
                "Only issues created by this integration; null = only issues NOT created by an integration.",
            },
            include_done: {
              type: "boolean",
              description:
                "Include done/canceled/duplicate issues (default false).",
            },
            limit: {
              type: "number",
              description: "Max rows (default 50, max 200).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      const r = await listIssues(readCtx(ctx, projectId, access), args);
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    },
  }),
  defineNumoTool({
    name: "search_issues",
    definition: {
      type: "function",
      function: {
        name: "search_issues",
        description:
          "Find issues that already exist in the project, by text (matches title/description, and exact identifiers like 'MIND-42' or bare numbers). Not a step before create_issue: to create an issue the user asked for, call create_issue directly. Text matches come first; a descriptive query may add issues found by meaning, marked match: \"semantic\" — check them before relying on them.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search text." },
            limit: { type: "number", description: "Max rows (default 20)." },
          },
          required: ["query"],
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      const r = await searchIssues(readCtx(ctx, projectId, access), args);
      return "error" in r ? toolError(r.error) : { result: r, success: true };
    },
  }),
  defineNumoTool({
    name: "get_issue",
    definition: {
      type: "function",
      function: {
        name: "get_issue",
        description:
          "Get one issue in full: all fields, categories, comments (with author names), its resources — files, links AND pages of the project's wiki (kind, then file name/type/size, url, or page_id + live title; on the issue and per comment) —, sub-issues (a summary each: identifier, title, status, priority, assignee, plan progress; call get_issue on one to read its text), its relations to other issues (blocks / blocked_by / related, each with the other issue's identifier, title and status — read them before saying an issue is ready to start), the duplicate target if any (as a summary), and linked_feedback: the user requests from the feedback board this issue implements (title, status, vote_count, comment_count). Those are the WHY behind the work, in the users' own words — when an issue carries one, read it with get_feedback before deciding what to build, especially if it has comments. It also carries code_work when commits or branches name the issue: each commit's sha, title, url, authors, whether it closes the issue and whether a pull request carries it; a commit there means work was pushed even when the status says otherwise. Pass issue_id when known, or number (the N of KEY-N).",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id (uuid)." },
            number: {
              type: "number",
              description: "Issue number (the N in KEY-N).",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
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
    },
  }),
];
