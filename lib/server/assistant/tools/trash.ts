import "server-only";
import { TRASH_ERROR_TEXTS } from "@/lib/server/agent/error-texts";
import { TRASH_RETENTION_DAYS, TRASH_TYPES, isTrashType, listTrashForUser, restoreItem, softDeleteItem } from "@/lib/server/trash";
import { toolError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

// ── Trash (MIN-133) ────────────────────────────────────────────────────
// The three tools delegate to lib/server/trash.ts, which runs its own access
// checks with the service client, as the /api/me/trash routes do: a project
// member trashes and restores its content, and only the owner a project.
//
// Permanent deletion is deliberately not exposed: it cannot be undone, and
// the nightly purge removes trashed items after 30 days anyway. Everything
// Numo does stays reversible.

async function executeTrashTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (toolName === "list_trash") {
    // Scoped by the user's own projects, not by the client: a background turn
    // runs with the service client, which RLS does not narrow (MIN-1106).
    const items = await listTrashForUser(ctx.userId);
    const type =
      typeof args.type === "string" && isTrashType(args.type)
        ? args.type
        : null;
    const limit =
      typeof args.limit === "number"
        ? Math.min(Math.max(1, args.limit), 200)
        : 50;
    const rows = items
      .filter((i) => !type || i.type === type)
      .slice(0, limit)
      .map((i) => ({
        type: i.type,
        id: i.id,
        title: i.title,
        identifier: i.identifier,
        project_name: i.project_name,
        deleted_at: i.deleted_at,
        deleted_by: i.deleted_by?.full_name ?? null,
      }));
    return {
      result: { items: rows, retention_days: TRASH_RETENTION_DAYS },
      success: true,
    };
  }

  const type =
    typeof args.type === "string" && isTrashType(args.type) ? args.type : null;
  const id = typeof args.id === "string" ? args.id.trim() : "";
  if (!type || !id) {
    return toolError(
      `Pass both type (${TRASH_TYPES.join(", ")}) and the item's id.`,
    );
  }

  // `kind: "agent"` (MIN-278): the action runs under the id of the account that
  // allowed it, but Numo performed it. Without it, the activity of a page the
  // agent trashed would name the human, the false attribution the identity
  // rule forbids and page writes already avoid.
  const result =
    toolName === "move_to_trash"
      ? await softDeleteItem(type, id, ctx.userId, "agent")
      : await restoreItem(type, id, ctx.userId, "agent");
  if (!result.ok) {
    return toolError(TRASH_ERROR_TEXTS[result.errorKey]);
  }
  return {
    result:
      toolName === "move_to_trash"
        ? { trashed: true, type, id, retention_days: TRASH_RETENTION_DAYS }
        : { restored: true, type, id },
    success: true,
  };
}
export const TRASH_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_trash",
    definition: {
      type: "function",
      function: {
        name: "list_trash",
        description:
          "List what the user can still recover: the issues, objectives, feedback posts, wiki pages, routines, workflows and projects deleted from their projects, newest first, with who deleted them and when. Deleted items stay here for a limited number of days (the result carries `retention_days`) and then go for good. Routines only show up for projects the user OWNS — nobody else can restore one. Call it to answer 'what did I delete?' and to get the ids restore_from_trash takes.",
        parameters: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: [...TRASH_TYPES],
              description: "Only items of this kind. Omit for all.",
            },
            limit: {
              type: "number",
              description: "Max rows (default 50, max 200).",
            },
          },
        },
      },
    },
    execute: async (args, ctx) => executeTrashTool("list_trash", args, ctx),
  }),
  defineNumoTool({
    name: "move_to_trash",
    definition: {
      type: "function",
      function: {
        name: "move_to_trash",
        description:
          "Move an issue, objective, feedback post, wiki page, routine, workflow or project to the trash — the app's own delete. It is REVERSIBLE (restore_from_trash brings it back exactly as it was, comments, attachments, sub-issues, links and a routine's past runs included) but it takes the item out of every board and list, so confirm with ask_user first. Deleting is NOT the same as canceling: 'canceled' is a status that stays on the board and says the work was dropped, the trash says the item should not have existed. Do what the user actually asked for. A project and a routine can only be trashed by the project's OWNER; trashing a project leaves its issues attached, so restoring it brings everything back. A trashed routine stops running — to merely pause one, use update_routine with enabled: false. Nothing cascades and nothing is detached.",
        parameters: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: [...TRASH_TYPES],
              description: "What kind of item to trash.",
            },
            id: {
              type: "string",
              description:
                "Id of the item (resolve it with list_issues / list_objectives / list_feedback / list_projects first).",
            },
          },
          required: ["type", "id"],
        },
      },
    },
    execute: async (args, ctx) => executeTrashTool("move_to_trash", args, ctx),
  }),
  defineNumoTool({
    name: "restore_from_trash",
    definition: {
      type: "function",
      function: {
        name: "restore_from_trash",
        description:
          "Bring an item back from the trash, exactly as it was — a routine comes back with its cadence, its instruction, its next occurrence and its past runs, a page with its subpages. Get the type and id from list_trash. Restoring an issue, objective, feedback, page or routine whose PROJECT is itself in the trash fails — restore the project first.",
        parameters: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: [...TRASH_TYPES],
              description: "The item's kind, as given by list_trash.",
            },
            id: {
              type: "string",
              description: "The item's id, from list_trash.",
            },
          },
          required: ["type", "id"],
        },
      },
    },
    execute: async (args, ctx) => executeTrashTool("restore_from_trash", args, ctx),
  }),
];
