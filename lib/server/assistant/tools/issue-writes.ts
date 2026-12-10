import "server-only";
import { materializePendingDescription } from "@/lib/server/description-collaboration";
import { issueStore } from "@/lib/server/issue-store";
import { createIssueForProject } from "@/lib/server/create-issue";
import { MAX_DESCRIPTION_LENGTH, updateIssueFields } from "@/lib/server/update-issue";
import { editIssueText, type IssueTextTools } from "@/lib/server/text-edit";
import { addCommentToIssue } from "@/lib/server/add-comment";
import { setIssueCategories } from "@/lib/server/set-issue-categories";
import { copyConversationAttachment } from "../conversation-attachments";
import { BULK_WRITE_CONCURRENCY, mapWithConcurrency } from "@/lib/map-with-concurrency";
import { attachPageOrLinkForAgent, checkResourceComment } from "@/lib/server/agent/resource-operations";
import { appendBlockToIssueText, applyPlanTaskChanges, statusKeptReason, updateIssueForAgent } from "@/lib/server/agent/issue-operations";
import { isPlanTaskState, parsePlan, MAX_PLAN_LENGTH, type PlanTaskState, PLAN_TASK_STATES } from "@/lib/plan";
import { assertIssueInProject, assertObjectiveInProject } from "@/lib/server/issue-reads";
import { issueIdentifier } from "@/lib/issue-constants";
import { isStatus, ISSUE_STATUSES, ISSUE_PRIORITIES, ISSUE_EFFORTS } from "@/lib/issue-validation";
import { MAX_BULK_ISSUES } from "@/lib/server/mcp/surface-limits";
import { RECURRENCE_CADENCES, RECURRENCE_MAX_INTERVAL } from "@/lib/recurrence";
import { toolError, libError, planTaskList, numoTextEdits } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { MENTIONS_IN_MARKDOWN, TEXT_EDITS_PROPERTY } from "./schemas";
import { defineNumoTool } from "../tool-registry";

const ISSUE_FIELD_PROPERTIES = {
  title: { type: "string", description: "Issue title." },
  description: {
    type: "string",
    description:
      "Issue description, markdown. Replaces it whole — to fix one sentence of a long description, edit_issue_text patches it in place instead." + MENTIONS_IN_MARKDOWN,
  },
  plan: {
    type: ["string", "null"],
    description:
      // When to write a plan and how not to overwrite one: the prompt's Plans
      // section, present in every conversation (MIN-1001).
      "Implementation plan, markdown, separate from the description; follow the Plans section. On an issue that already HAS a plan, this field REPLACES it whole (append_to_plan, edit_issue_text and update_plan_tasks change part of it). Tasks are checkbox lines: '- [ ]' pending, '- [~]' in progress, '- [x]' completed, '- [-]' cancelled; prose is allowed between task blocks. null clears the plan." + MENTIONS_IN_MARKDOWN,
  },
  status: {
    type: "string",
    enum: [...ISSUE_STATUSES],
    description:
      "Issue status. ONLY pass this when the user explicitly asked for a status change — never on your own initiative. 'triage' is the arrival zone (not on the kanban); 'duplicate' requires duplicate_of_id.",
  },
  priority: {
    type: "string",
    enum: [...ISSUE_PRIORITIES],
    description: "Issue priority.",
  },
  effort: {
    type: ["string", "null"],
    enum: [...ISSUE_EFFORTS, null],
    description: "Effort estimate (t-shirt size), or null to clear.",
  },
  assignee_id: {
    type: ["string", "null"],
    description:
      "user_id of the assignee (from list_members), or null to unassign.",
  },
  objective_id: {
    type: ["string", "null"],
    description: "Objective id (from list_objectives), or null to detach.",
  },
  parent_id: {
    type: ["string", "null"],
    description:
      "Parent issue id (sub-issues are max 1 level deep), or null to detach.",
  },
  due_date: {
    type: ["string", "null"],
    description: "Due date as an ISO 8601 timestamp, or null to clear.",
  },
  recurrence: {
    type: ["string", "null"],
    enum: [...RECURRENCE_CADENCES, null],
    description:
      "Recurrence cadence — the issue comes back at this rhythm ('every Monday', 'every 4th of the month', 'every year'). It NEEDS a due_date: pass one in the same call unless the issue already has one, otherwise the write is refused. That due date carries the FIRST occurrence and gives the rhythm its day (weekly + a Monday = every Monday, monthly + the 4th = every 4th); a date already past is moved forward to the next occurrence, so a recurring issue never starts overdue. It then runs on its own: setting the issue to 'done' creates the next occurrence in 'backlog' with the due date shifted by one step and moves the recurrence onto it — never create that next occurrence yourself. null stops the series (so do clearing the due_date and canceling the issue). For every N days, weeks, months or years, add recurrence_interval.",
  },
  recurrence_interval: {
    type: "integer",
    minimum: 1,
    maximum: RECURRENCE_MAX_INTERVAL,
    description:
      "How many cadences separate two occurrences: recurrence 'monthly' + 3 = every 3 months (quarterly), 'weekly' + 2 = every other week. Omitted with a recurrence, it is 1, so sending a recurrence alone resets it. Sent alone, it changes the step of the issue's current recurrence; refused on an issue that does not recur.",
  },
} as const;

/** The `fields` object of update_issues, shared by its two shapes. */
const ISSUE_UPDATE_FIELDS_SCHEMA = {
  type: "object",
  properties: {
    ...ISSUE_FIELD_PROPERTIES,
    duplicate_of_id: {
      type: ["string", "null"],
      description: "Canonical issue id when setting status='duplicate'.",
    },
  },
} as const;

const CREATE_ISSUE_FIELD_PROPERTIES = {
  ...ISSUE_FIELD_PROPERTIES,
  // Creation-only landing rule (mirrors the MCP create_issue): WHERE
  // the issue lands is an account setting, not a model choice. execute-tool
  // falls back to the user's configured Numo default when this field is left
  // out, so omitting it is always safe; forcing one is reserved for an
  // explicit user ask at creation. The shared `status` above stays on
  // update_issues, where a user-asked change is the norm.
  status: {
    type: "string",
    enum: [...ISSUE_STATUSES],
    description:
      "Landing status. LEAVE IT OUT by default: minddy files new issues in the user's chosen Numo landing status — an account setting, not your call. Pass one ONLY when the user explicitly asked for that status at creation ('crée-la directement en done'); 'duplicate' additionally requires duplicate_of_id.",
  },
  smart_fill: {
    type: "boolean",
    description:
      "Let Smart-fill infer priority, effort, categories and objective from the title and description when creating this issue.",
  },
} as const;

/** Numo's own tool names, so that a refused edit points to tools that exist in the chat (see IssueTextTools). */
const NUMO_TEXT_TOOLS: IssueTextTools = {
  read: "get_issue",
  appendToPlan: "append_to_plan",
  replaceWhole: {
    plan: "update_issues { fields: { plan } }",
    description: "update_issues { fields: { description } }",
  },
};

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
  type Outcome = { failure: { id: string; error: string } } | { kept: string | null };
  const outcomes = await mapWithConcurrency(
    entries,
    movesParents ? 1 : BULK_WRITE_CONCURRENCY,
    async ({ issueId, fields }): Promise<Outcome> => {
      if (Object.keys(fields).length === 0) {
        return { failure: { id: issueId, error: "fields must contain at least one field to change." } };
      }
      // Two entries for one issue would race each other.
      if (seen.has(issueId)) {
        return { failure: { id: issueId, error: "Listed more than once: merge its fields into one entry." } };
      }
      seen.add(issueId);
      const scoped = await assertIssueInProject(ctx.supabase, issueId, projectId);
      if (!scoped.ok) return { failure: { id: issueId, error: scoped.error } };
      const written = await updateIssueForAgent({
        issueId,
        actorId: ctx.userId,
        input: fields,
        reopen: args.reopen === true,
        viaAssistant: true,
      });
      const kept = written.statusKept ? issueId : null;
      if (!written.result || written.result.ok) return { kept };
      return {
        failure: {
          id: issueId,
          error: written.result.rawMessage ?? written.result.errorKey ?? "update failed",
        },
      };
    },
  );
  const failed = outcomes.flatMap((outcome) => ("failure" in outcome ? [outcome.failure] : []));
  // A status the rule kept is not a failure: the other fields were written.
  const statusKept = outcomes.flatMap((outcome) =>
    "kept" in outcome && outcome.kept ? [outcome.kept] : []);
  return {
    result: {
      updated: entries.length - failed.length,
      failed,
      ...(statusKept.length
        ? {
            status_kept: statusKept.map((id) => ({
              issue_id: id,
              status: "done",
              reason: statusKeptReason("This issue"),
            })),
          }
        : {}),
    },
    success: failed.length === 0,
  };
}
export const ISSUE_WRITES_NUMO_TOOLS = [
  defineNumoTool({
    name: "create_issue",
    definition: {
      type: "function",
      function: {
        name: "create_issue",
        description:
          "Create an issue. When the user asks to create one, call this directly — do NOT search for it first (search_issues finds issues that already exist; the one asked for does not yet), unless they asked you to check for duplicates. IMPORTANT: unless the user explicitly asked for a specific status, DO NOT pass status — minddy files new issues in the user's chosen Numo landing status (an account setting) on its own. Fill every other field you can: pass an estimated priority and effort (inferred from the description when not stated) unless smart_fill is true, and pass matching category_ids unless smart_fill is true. Resolve assignee/objective/category ids via the list_* tools first. When no project is attached to the conversation, resolve the project the user named (by key like 'MIN' or by name like 'minddy') to its id with list_projects BEFORE calling this — never guess an id, and never silently give up because the id was not attached.",
        parameters: {
          type: "object",
          properties: {
            ...CREATE_ISSUE_FIELD_PROPERTIES,
            category_ids: {
              type: "array",
              items: { type: "string" },
              description: "Category ids to attach (from list_categories).",
            },
          },
          required: ["title"],
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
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
    },
  }),
  defineNumoTool({
    name: "update_issues",
    definition: {
      type: "function",
      function: {
        name: "update_issues",
        description:
          "Update 1–50 issues in ONE call; use it for single edits too. issue_ids + fields applies the same changes to every listed issue (close these five, move them to an objective); updates adds issues that each get their OWN fields ([{ issue_id, fields }]) — triage a backlog, re-estimate a batch, assign each issue to a different person. Plan the whole change and send it once rather than one call per issue. Only pass the fields to change. Setting status to 'duplicate' requires fields.duplicate_of_id. Issues are written independently: check `failed` in the result.",
        parameters: {
          type: "object",
          properties: {
            issue_ids: {
              type: "array",
              items: { type: "string" },
              description: "Ids of the issues that all receive `fields`.",
            },
            fields: {
              ...ISSUE_UPDATE_FIELDS_SCHEMA,
              description: "The field changes applied to every issue of issue_ids.",
            },
            updates: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  issue_id: { type: "string", description: "The issue to update." },
                  fields: {
                    ...ISSUE_UPDATE_FIELDS_SCHEMA,
                    description: "This issue's own field changes.",
                  },
                },
                required: ["issue_id", "fields"],
              },
              description:
                "MORE issues in the same call, each with its OWN fields (the first one goes in issue_ids + fields). Each issue once across issue_ids and updates; 50 issues in all at most.",
            },
            reopen: {
              type: "boolean",
              description:
                "Move issues that their pushed or merged code completed out of done. Only when the user asked to reopen the work; without it their status stays done.",
            },
          },
          required: ["issue_ids", "fields"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executeUpdateIssues(args, ctx, projectId),
  }),
  defineNumoTool({
    name: "append_to_plan",
    definition: {
      type: "function",
      function: {
        name: "append_to_plan",
        description:
          "Add to an issue's implementation plan WITHOUT touching what is already there — the way to record a precision the user just gave, an extra task or a note on a plan that already exists. The block lands at the end of the plan (above its questions section when it has one), or at the end of a named section with `section`. Creates the plan when the issue has none. Prefer this to update_issues { fields: { plan } }, which rewrites the whole plan and drops anything you don't resend. Pass field 'description' to add the block to the issue's DESCRIPTION instead, the same way.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id." },
            field: {
              type: "string",
              enum: ["plan", "description"],
              description: "Which text of the issue to add to. Default: plan.",
            },
            markdown: {
              type: "string",
              description:
                "The block to ADD, markdown: checkbox task lines ('- [ ] …') and/or a short paragraph. Only what is new — everything already in the plan is kept as-is, so never repeat it here." + MENTIONS_IN_MARKDOWN,
            },
            section: {
              type: "string",
              description:
                "Title of an existing heading in the plan to append under (e.g. 'Questions' to park an open question). Omit to append at the end of the plan. Read the plan with get_issue first to know its headings — an unknown title is an error, not a new section.",
            },
          },
          required: ["issue_id", "markdown"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
      const appended = appendBlockToIssueText(current[field], field, markdown, section);
      if (!appended.ok && appended.reason === "sectionNotFound") {
        return toolError(
          `This ${field} has no "${section}" heading. Read it with get_issue to see its headings, or omit "section" to append at the end.`,
        );
      }
      if (!appended.ok) {
        return toolError(`The ${field} is capped at ${appended.cap} characters.`);
      }
      const next = appended.text;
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
    },
  }),
  defineNumoTool({
    name: "update_plan_tasks",
    definition: {
      type: "function",
      function: {
        name: "update_plan_tasks",
        description:
          "Flip the state of one or several tasks of an issue's implementation plan, leaving every other byte of the plan untouched. task_index and expected_rev come from get_issue — read it right before calling. This is how a task gets ticked off: never rewrite the whole plan for a state change.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id." },
            tasks: {
              type: "array",
              description: "The task state changes to apply (1–50).",
              items: {
                type: "object",
                properties: {
                  task_index: {
                    type: "integer",
                    description:
                      "0-based index of the task in get_issue's plan_tasks.",
                  },
                  state: {
                    type: "string",
                    enum: [...PLAN_TASK_STATES],
                    description: "The task's new state.",
                  },
                },
                required: ["task_index", "state"],
              },
            },
            expected_rev: {
              type: "string",
              description:
                "The plan_rev from the get_issue response whose plan_tasks indices are being used. A concurrent plan edit rejects the call.",
            },
          },
          required: ["issue_id", "tasks", "expected_rev"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
      const changed = applyPlanTaskChanges(current.plan, changes);
      if (!changed.ok) {
        return toolError(
          `No plan task at index(es) ${changed.invalid.join(", ")} — this plan has ${changed.taskCount} task(s). Call get_issue again for fresh plan_tasks.`,
        );
      }
      return writePlan(
        ctx,
        issueId,
        changed.plan,
        changes.length,
        current.updatedAt || undefined,
      );
    },
  }),
  defineNumoTool({
    name: "edit_issue_text",
    definition: {
      type: "function",
      function: {
        name: "edit_issue_text",
        description:
          "Rewrite passages of an issue's plan or description IN PLACE, the way a code editor patches a file: old_string → new_string, copied verbatim from get_issue, and the match must be unique (include the surrounding lines, or set replace_all). Every other byte is left alone. This is how you REWORD something already written — a decision that changed, a section to rephrase, a wrong sentence in a description — without re-emitting the whole document through update_issues, which would cost you the entire text and silently drop anything you didn't resend. A stale old_string fails loudly instead. To ADD to a plan use append_to_plan; to tick a task off, update_plan_tasks. Several passages to change? Put the first in old_string/new_string and the others in edits: one call, one write.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id." },
            field: {
              type: "string",
              enum: ["plan", "description"],
              description: "Which text of the issue to patch.",
            },
            old_string: {
              type: "string",
              description:
                "The exact passage to replace, copied VERBATIM from what get_issue returned — whitespace and line breaks included.",
            },
            new_string: {
              type: "string",
              description:
                "What replaces it. An empty string deletes the passage.",
            },
            replace_all: {
              type: "boolean",
              description:
                "Replace EVERY occurrence instead of requiring a unique match (default false) — for a term repeated throughout the text.",
            },
            edits: TEXT_EDITS_PROPERTY,
          },
          required: ["issue_id", "field", "old_string", "new_string"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
    },
  }),
  defineNumoTool({
    name: "set_issue_categories",
    definition: {
      type: "function",
      function: {
        name: "set_issue_categories",
        description:
          "Replace the full set of categories (labels) on an issue. Pass ALL category ids the issue should end up with.",
        parameters: {
          type: "object",
          properties: {
            issue_id: { type: "string", description: "Issue id." },
            category_ids: {
              type: "array",
              items: { type: "string" },
              description: "The complete new set of category ids.",
            },
          },
          required: ["issue_id", "category_ids"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
    },
  }),
  defineNumoTool({
    name: "triage_decision",
    definition: {
      type: "function",
      function: {
        name: "triage_decision",
        description:
          "Process an issue that sits in triage: accept it onto the board (→ backlog), decline it (→ canceled), or mark it as a duplicate of another issue. Optionally leaves a comment explaining the decision. ONLY call this when the user explicitly asked for that triage decision — never accept or decline triage issues on your own initiative.",
        parameters: {
          type: "object",
          properties: {
            issue_id: {
              type: "string",
              description: "The triage issue's id.",
            },
            decision: {
              type: "string",
              enum: ["accept", "decline", "duplicate"],
            },
            duplicate_of_id: {
              type: "string",
              description:
                "Required when decision='duplicate': the canonical issue's id.",
            },
            comment: {
              type: "string",
              description: "Optional comment explaining the decision.",
            },
          },
          required: ["issue_id", "decision"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
    },
  }),
  defineNumoTool({
    name: "add_resource",
    definition: {
      type: "function",
      function: {
        name: "add_resource",
        description:
          "Attach a link, a wiki page, or a file from this conversation to an issue, an objective or one of their comments. Send exactly one of url, page_id, attachment_id. Get attachment_id from list_conversation_attachments, or from create_file for a file you wrote; the file is copied into the destination project and retained independently of the chat. Name exactly one parent, issue_id or objective_id; comment_id optionally targets a comment belonging to that parent. A newly created comment's id comes from add_comment or add_objective_comment.",
        parameters: {
          type: "object",
          properties: {
            attachment_id: { type: "string", description: "FILE: exact reference from list_conversation_attachments or create_file. Exclusive with url and page_id." },
            comment_id: { type: "string", description: "Optional comment of the selected issue or objective to receive the resource." },
            url: {
              type: "string",
              description: "A LINK: its http(s) address. Exclusive with page_id and attachment_id.",
            },
            page_id: {
              type: "string",
              description:
                "A PAGE of this project's wiki: its id, from list_pages. Exclusive with url and attachment_id.",
            },
            issue_id: {
              type: "string",
              description: "Attach to this issue. Exclusive with objective_id.",
            },
            objective_id: {
              type: "string",
              description: "Attach to this objective. Exclusive with issue_id.",
            },
          },
          required: [],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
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
        const scoped = await assertObjectiveInProject(ctx.supabase, objectiveId, projectId);
        if (!scoped.ok) return toolError(scoped.error);
      }

      if (commentId) {
        const checked = await checkResourceComment({
          client: ctx.supabase,
          readerId: ctx.userId,
          commentId,
          parent: { issueId: issueId || null, objectiveId: objectiveId || null },
          actorId: ctx.userId,
        });
        if (checked !== "ok") {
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

      const attached = await attachPageOrLinkForAgent({
        client: ctx.supabase,
        projectId,
        actorId: ctx.userId,
        parent: { issueId: issueId || null, objectiveId: objectiveId || null },
        commentId: commentId || null,
        source: pageId ? { pageId } : { url },
      });
      if (!attached.ok) {
        switch (attached.reason) {
          case "pageNotFound":
            return toolError("Page not found in this project.");
          case "unreachableUrl":
            return toolError("That url can't be reached — it must be a public http(s) address.");
          default:
            return toolError(attached.message);
        }
      }
      const { row } = attached;
      return {
        result: {
          resource: pageId
            ? { id: row.id, kind: "page", page_id: row.page_id, title: row.file_name }
            : { id: row.id, kind: "link", url: row.url, title: row.file_name },
        },
        success: true,
      };
    },
  }),
];
