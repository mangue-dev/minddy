import "server-only";
import { addScratchpadTasksForAgent, setScratchpadForAgent, updateScratchpadTaskStatesForAgent } from "@/lib/server/agent/scratchpad-operations";
import { getScratchpad, editScratchpadText, type ScratchpadTaskChange } from "@/lib/server/scratchpad";
import { splitScratchpadSections, MAX_SCRATCHPAD_LENGTH, type NewTask } from "@/lib/scratchpad";
import { isPlanTaskState, parsePlan, PLAN_TASK_STATES } from "@/lib/plan";
import { toolError, numoTextEdits } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { TEXT_EDITS_PROPERTY } from "./schemas";
import { defineNumoTool } from "../tool-registry";

// ── Scratchpad (the personal task notebook) ─────────────────────────────
// Personal and cross-project like the cycle: no project scope, addressed by the
// requesting user alone. Same cores as the MCP tools and /api/me/scratchpad
// (lib/server/scratchpad.ts), so the compare-and-swap on `rev`, the stats ledger
// and the realtime broadcast that refreshes an open editor all apply here too.
// Through the service client: the row is keyed by user_id, and in @Numo comment
// mode the RLS client isn't necessarily bound to the user we act for.

const scratchpadTaskList = (content: string) =>
  parsePlan(content).tasks.map((t) => ({
    index: t.index,
    text: t.text,
    state: t.state,
    // The list is flat: `depth` is the ONLY thing that says a task
    // belongs to the one before (0 = first level, without level limit).
    depth: t.depth,
  }));

const scratchpadSections = (content: string): string[] =>
  splitScratchpadSections(content)
    .map((s) => s.title)
    .filter((title): title is string => title !== null);

/** `expected_rev` when the model passed a usable one, else null (unconditional). */
function parseExpectedRev(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

const STALE_REV = (expected: number, actual: number, indices: boolean) =>
  `The notebook changed since rev ${expected} (it is now at rev ${actual}) — the user edited it meanwhile. Call get_scratchpad again${indices ? " for fresh task indices" : ", reapply your change onto the fresh content"}, then retry.`;

const CONCURRENT_EDIT =
  "The notebook is being edited right now; call get_scratchpad again and retry.";

async function executeScratchpadTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const db = ctx.service;

  if (toolName === "get_scratchpad") {
    const state = await getScratchpad(db, ctx.userId);
    return {
      result: {
        content: state.content,
        updated_at: state.updated_at,
        rev: state.rev,
        progress: state.progress,
        tasks: scratchpadTaskList(state.content),
        sections: scratchpadSections(state.content),
      },
      success: true,
    };
  }

  if (toolName === "add_scratchpad_tasks") {
    const raw = Array.isArray(args.tasks) ? args.tasks : null;
    if (!raw || raw.length === 0 || raw.length > 50) {
      return toolError("tasks must be a list of 1 to 50 tasks.");
    }
    const tasks: NewTask[] = [];
    for (const item of raw) {
      const row = item as Record<string, unknown>;
      const text = typeof row.text === "string" ? row.text.trim() : "";
      if (!text) return toolError("Every task needs a non-empty text.");
      const state = row.state;
      if (state !== undefined && !isPlanTaskState(state)) {
        return toolError(
          `Invalid task state "${String(state)}" — use pending, in_progress, completed or cancelled.`,
        );
      }
      const depth = row.depth;
      if (
        depth !== undefined &&
        (typeof depth !== "number" || !Number.isInteger(depth) || depth < 0)
      ) {
        return toolError(
          "depth must be a non-negative integer (0 = top level).",
        );
      }
      tasks.push({
        text: text.slice(0, 2000),
        state: isPlanTaskState(state) ? state : "pending",
        depth: typeof depth === "number" ? depth : 0,
      });
    }
    const section =
      typeof args.section === "string" && args.section.trim()
        ? args.section.trim()
        : undefined;

    const result = await addScratchpadTasksForAgent({ client: db, userId: ctx.userId, tasks, section });
    if (result.status === "sectionNotFound") {
      const current = await getScratchpad(db, ctx.userId);
      const known = scratchpadSections(current.content);
      return toolError(
        `Section "${section}" was not found. ${known.length > 0 ? `Existing sections: ${known.join(", ")}.` : "The notebook has no sections yet."} Omit "section" to add at the end, or create the heading with set_scratchpad first.`,
      );
    }
    if (result.status === "conflict") return toolError(CONCURRENT_EDIT);
    return {
      result: {
        added: tasks.length,
        rev: result.state.rev,
        progress: result.state.progress,
        tasks: scratchpadTaskList(result.state.content),
      },
      success: true,
    };
  }

  if (toolName === "update_scratchpad_tasks") {
    const raw = Array.isArray(args.tasks) ? args.tasks : null;
    if (!raw || raw.length === 0 || raw.length > 50) {
      return toolError("tasks must be a list of 1 to 50 task-state changes.");
    }
    const changes: ScratchpadTaskChange[] = [];
    for (const item of raw) {
      const row = item as Record<string, unknown>;
      const index = row.task_index;
      if (typeof index !== "number" || !Number.isInteger(index) || index < 0) {
        return toolError("task_index must be a non-negative integer.");
      }
      const state = row.state;
      if (!isPlanTaskState(state)) {
        return toolError(
          `Invalid task state "${String(state)}" — use pending, in_progress, completed or cancelled.`,
        );
      }
      changes.push({ task_index: index, state });
    }

    const expectedRev = parseExpectedRev(args.expected_rev);
    const outcome = await updateScratchpadTaskStatesForAgent({
      client: db,
      userId: ctx.userId,
      changes,
      expectedRev,
    });
    if (outcome.status === "stale") {
      return toolError(STALE_REV(expectedRev!, outcome.rev, true));
    }
    if (outcome.status === "outOfRange") {
      return toolError(
        `task_index ${outcome.index} is out of range — the notebook has ${outcome.total} task(s)${outcome.total > 0 ? ` (valid indices 0..${outcome.total - 1})` : ""}.`,
      );
    }
    if (outcome.status === "conflict") return toolError(CONCURRENT_EDIT);
    return {
      result: {
        updated: changes.length,
        rev: outcome.state.rev,
        progress: outcome.state.progress,
        tasks: scratchpadTaskList(outcome.state.content),
      },
      success: true,
    };
  }

  if (toolName === "edit_scratchpad_text") {
    const result = await editScratchpadText(db, ctx.userId, numoTextEdits(args), {
      read: "get_scratchpad",
      replaceWhole: "set_scratchpad",
    });
    if (result.status === "refused") return toolError(result.message);
    if (result.status === "conflict") return toolError(CONCURRENT_EDIT);
    return {
      result: {
        rev: result.state.rev,
        progress: result.state.progress,
        additions: result.additions,
        deletions: result.deletions,
        diff: result.diff,
        tasks: scratchpadTaskList(result.state.content),
      },
      success: true,
    };
  }

  // set_scratchpad — full rewrite of the notebook.
  const content = typeof args.content === "string" ? args.content : null;
  if (content === null) {
    return toolError(
      "content must be a string — the FULL new notebook markdown (call get_scratchpad first and keep what you are not changing).",
    );
  }
  if (content.length > MAX_SCRATCHPAD_LENGTH) {
    return toolError(
      `The notebook is capped at ${MAX_SCRATCHPAD_LENGTH} characters.`,
    );
  }
  const expectedRev = parseExpectedRev(args.expected_rev);
  const written = await setScratchpadForAgent({ client: db, userId: ctx.userId, content, expectedRev });
  if (written.status === "stale") {
    return toolError(STALE_REV(expectedRev!, written.rev, false));
  }
  if (written.status === "conflict") return toolError(CONCURRENT_EDIT);
  return {
    result: {
      rev: written.state.rev,
      progress: written.state.progress,
      tasks: scratchpadTaskList(written.state.content),
    },
    success: true,
  };
}
export const NOTEBOOK_NUMO_TOOLS = [
  defineNumoTool({
    name: "get_scratchpad",
    definition: {
      type: "function",
      function: {
        name: "get_scratchpad",
        description:
          "Read the user's TASK NOTEBOOK (scratchpad): their single personal, cross-project notes doc of quick things to do right now — not tied to any project, and not the backlog. Markdown with '##' section headings and the same checkbox tasks as an issue plan ('- [ ]' pending, '- [~]' in progress, '- [x]' done, '- [-]' dropped), prose allowed anywhere. Returns the raw markdown, the task progress, the flat task list with its 0-based index in document order (pass those indices to update_scratchpad_tasks) and its `depth` (0 at top level, 1 for a sub-task of the task above it, and so on with no limit — the list is flat, so `depth` is the only thing that says a task belongs to the one before it), the section titles (the values `section` takes in add_scratchpad_tasks; edit_scratchpad_text takes passages of this markdown), and `rev` — the version to pass back to a write so a concurrent edit by the user is never overwritten. ALWAYS call this before writing to the notebook.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (args, ctx) => executeScratchpadTool("get_scratchpad", args, ctx),
  }),
  defineNumoTool({
    name: "add_scratchpad_tasks",
    definition: {
      type: "function",
      function: {
        name: "add_scratchpad_tasks",
        description:
          "Append one or more NEW tasks to the task notebook without rewriting it — the tool for 'note ça dans mon carnet' / 'add this to my notes'. Each task defaults to 'pending' (unchecked) and must be a single short line. By default they land at the END of the notebook; pass `section` (the exact text of an existing '##' heading, see get_scratchpad) to append at the end of that section instead — an unknown section is rejected. Use `depth` to nest: a task at depth 1 becomes a sub-task of the task right before it. Notebook items are quick personal to-dos: never create an issue for them unless the user asks.",
        parameters: {
          type: "object",
          properties: {
            tasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: {
                    type: "string",
                    description: "The task text (single line).",
                  },
                  state: {
                    type: "string",
                    enum: [...PLAN_TASK_STATES],
                    description: "Initial state (default: pending).",
                  },
                  depth: {
                    type: "number",
                    description:
                      "Nesting depth: 0 (default) for a top-level task, 1 to make it a sub-task of the task right before it, and so on.",
                  },
                },
                required: ["text"],
              },
              description: "The tasks to add, in order (1–50).",
            },
            section: {
              type: "string",
              description:
                "Exact text of a '##' section heading to append under. Omit to add at the end of the notebook.",
            },
          },
          required: ["tasks"],
        },
      },
    },
    execute: async (args, ctx) => executeScratchpadTool("add_scratchpad_tasks", args, ctx),
  }),
  defineNumoTool({
    name: "update_scratchpad_tasks",
    definition: {
      type: "function",
      function: {
        name: "update_scratchpad_tasks",
        description:
          "Flip the state of one or more EXISTING notebook tasks WITHOUT rewriting the doc — the precise way to tick items off. Tasks are 0-indexed in document order (the `tasks` array of get_scratchpad); each keeps its text, only its checkbox marker changes. To add tasks use add_scratchpad_tasks; to edit a task's text or remove lines use edit_scratchpad_text. Indices are validated all-or-nothing: a single out-of-range index rejects the whole call. Pass `expected_rev` (the `rev` of the get_scratchpad whose indices you are using) so a concurrent edit can't make you flip the wrong task.",
        parameters: {
          type: "object",
          properties: {
            tasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  task_index: {
                    type: "number",
                    description: "0-based task index, in document order.",
                  },
                  state: {
                    type: "string",
                    enum: [...PLAN_TASK_STATES],
                  },
                },
                required: ["task_index", "state"],
              },
              description: "The task-state changes to apply (1–50).",
            },
            expected_rev: {
              type: "number",
              description:
                "The `rev` from the get_scratchpad whose task indices you are using. If the notebook changed since, the indices may point elsewhere and the call is rejected — re-read for fresh indices and retry.",
            },
          },
          required: ["tasks"],
        },
      },
    },
    execute: async (args, ctx) => executeScratchpadTool("update_scratchpad_tasks", args, ctx),
  }),
  defineNumoTool({
    name: "set_scratchpad",
    definition: {
      type: "function",
      function: {
        name: "set_scratchpad",
        description: `Replace the ENTIRE task notebook markdown — it overwrites the whole doc, so call get_scratchpad FIRST and preserve everything you are not changing. Use it only for what the surgical tools cannot do: reordering sections, restructuring the whole note. To tick tasks off use update_scratchpad_tasks; to add tasks use add_scratchpad_tasks; to reword a task, remove lines or rename a section use edit_scratchpad_text. Checkbox convention: '- [ ]' to do, '- [~]' in progress, '- [x]' done, '- [-]' dropped. Max ${MAX_SCRATCHPAD_LENGTH} characters; an empty string clears the notebook (confirm with the user first — there is no undo and no history). Pass expected_rev (the \`rev\` from your get_scratchpad): a stale value is rejected instead of clobbering the user's concurrent edits — omitting it overwrites unconditionally.`,
        parameters: {
          type: "object",
          properties: {
            content: {
              type: "string",
              description:
                "The full new notebook markdown (replaces everything currently there).",
            },
            expected_rev: {
              type: "number",
              description:
                "The `rev` from the get_scratchpad you based this on. If it no longer matches (the user edited meanwhile) the write is rejected — re-read, reapply, retry.",
            },
          },
          required: ["content"],
        },
      },
    },
    execute: async (args, ctx) => executeScratchpadTool("set_scratchpad", args, ctx),
  }),
  defineNumoTool({
    name: "edit_scratchpad_text",
    definition: {
      type: "function",
      function: {
        name: "edit_scratchpad_text",
        description:
          "Rewrite passages of the task notebook IN PLACE, the way a code editor patches a file: old_string → new_string, copied VERBATIM from get_scratchpad, unique match (add the surrounding lines, or set replace_all). Every other byte is left alone. This is how a task gets reworded, a line REMOVED (empty new_string — e.g. a note promoted to an issue) or a section renamed, without resending the whole notebook through set_scratchpad. The match is made on the notebook as it is when you write, so the user's concurrent edits elsewhere are kept, and a passage they changed fails loudly. Several passages? Put the first in old_string/new_string and the others in edits: one call, one write, all or nothing.",
        parameters: {
          type: "object",
          properties: {
            old_string: {
              type: "string",
              description:
                "The exact passage to replace, copied VERBATIM from the content get_scratchpad returned — whitespace and line breaks included.",
            },
            new_string: {
              type: "string",
              description:
                "What replaces it. An empty string deletes the passage.",
            },
            replace_all: {
              type: "boolean",
              description:
                "Replace EVERY occurrence instead of requiring a unique match (default false).",
            },
            edits: TEXT_EDITS_PROPERTY,
          },
          required: ["old_string", "new_string"],
        },
      },
    },
    execute: async (args, ctx) => executeScratchpadTool("edit_scratchpad_text", args, ctx),
  }),
];
