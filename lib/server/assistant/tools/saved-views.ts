import "server-only";
import { categoryStore } from "@/lib/server/category-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { decodeView } from "@/lib/server/view-content";
import { getProjectAccess } from "@/lib/server/project-access";
import { createView, updateView, VIEW_SORTS } from "@/lib/server/views";
import { READ_ONLY_PROJECT_MESSAGE } from "@/lib/server/agent/error-texts";
import { decodeIntegrationField } from "@/lib/server/integration-content";
import { ISSUE_STATUSES, ISSUE_PRIORITIES, ISSUE_EFFORTS } from "@/lib/issue-validation";
import { toolError, libError, accessibleProjects } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

// The saved-view filter schema, shared by create_view and update_view so both
// advertise exactly what sanitizeViewConfig accepts. `project` is absent here
// on purpose: it only means something on the cross-project global view (a
// project board is single-project), so `withProjectFilter` adds it.
const VIEW_FILTER_PROPERTIES = {
  status: {
    type: "array",
    items: { type: "string", enum: [...ISSUE_STATUSES] },
    description:
      "Status values to KEEP, copied VERBATIM from this enum — never paraphrase or invent one.",
  },
  priority: {
    type: "array",
    items: { type: "string", enum: [...ISSUE_PRIORITIES] },
    description:
      "Priority values to KEEP, copied VERBATIM from this enum — never paraphrase or invent one.",
  },
  effort: {
    type: "array",
    items: { type: ["string", "null"], enum: [...ISSUE_EFFORTS, null] },
    description:
      "Effort values to KEEP, copied VERBATIM from this enum — never paraphrase or invent one. null = effort not set.",
  },
  assignee: {
    type: "array",
    items: { type: ["string", "null"] },
    description:
      "user_ids to KEEP, resolved via list_members / list_global_filter_options FIRST — never guess or fabricate an id. null = unassigned; '@me' (this exact sentinel) = assigned to the viewing user (dynamic).",
  },
  objective: {
    type: "array",
    items: { type: ["string", "null"] },
    description:
      "objective ids to KEEP, resolved via list_objectives / list_global_filter_options FIRST. null = no objective.",
  },
  category: {
    type: "array",
    items: { type: "string" },
    description:
      "category ids to KEEP, resolved via list_categories / list_global_filter_options FIRST.",
  },
  integration: {
    type: "array",
    items: { type: ["string", "null"] },
    description:
      "integration ids (from list_integrations) to KEEP; null = not created by an integration.",
  },
} as const;

/** create_view / update_view on a project's views, or on the user's personal
    cross-project views when `projectId` is null. */
async function executeViewTool(
  toolName: "create_view" | "update_view",
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string | null,
): Promise<ToolExecution> {
  const shape = (r: {
    view: Record<string, unknown>;
    invalid: string[];
  }): ToolExecution => ({
    result: {
      view: {
        id: r.view.id,
        name: r.view.name,
        kind: r.view.kind,
      },
      // Anything sanitizeViewConfig dropped — lets the model self-correct.
      ...(r.invalid.length > 0 ? { invalid: r.invalid } : {}),
    },
    success: true,
  });

  if (toolName === "create_view") {
    const result = await createView({
      projectId,
      actorId: ctx.userId,
      input: args,
    });
    return result.ok ? shape(result) : libError(result);
  }
  const viewId = typeof args.view_id === "string" ? args.view_id : "";
  if (!viewId) return toolError("view_id is required.");
  if (projectId) {
    const { data, error } = await ctx.supabase
      .from("views")
      .select("id")
      .eq("id", viewId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (error) return toolError(error.message);
    if (!data) return toolError("View not found in the targeted project.");
  }
  const result = await updateView({ viewId, actorId: ctx.userId, input: args });
  return result.ok ? shape(result) : libError(result);
}

/** list_views: a project's views, or the user's personal cross-project views
    when `projectId` is null. RLS scopes both: a cross-project view is only
    ever visible to its owner. */
async function listViews(
  ctx: ToolContext,
  projectId: string | null,
): Promise<ToolExecution> {
  // Durable automation has no browser session, so its read client is the
  // service client. Keep the ownership rule in this query as well as in RLS:
  // global views are personal, while project views are shared or the actor's.
  const base = ctx.service
    .from("views")
    .select("*");
  const { data, error } = await (
    projectId
      ? base.eq("project_id", projectId).or(`user_id.is.null,user_id.eq.${ctx.userId}`)
      // The cross-project board keeps the system view alone (MIN-1154).
      : base.is("project_id", null).eq("user_id", ctx.userId).eq("kind", "my")
  ).order("position", { ascending: true });
  if (error) return toolError(error.message);
  const plain = await Promise.all((data ?? []).map((row) =>
    decodeView(row, ctx.userId)));
  const views = plain.map((v) => ({
    id: v.id,
    name: v.name,
    kind: v.kind,
    shared: v.user_id === null,
    filters: v.filters,
    sort: v.sort,
    display: v.display,
  }));
  return { result: { views }, success: true };
}

/** Cross-project category/objective/integration options for global-mode view
    filters — grouped by name so the same label across projects collapses into
    one entry carrying every matching id. */
async function listGlobalFilterOptions(
  ctx: ToolContext,
): Promise<ToolExecution> {
  const visible = await accessibleProjects(ctx);
  if (visible.error) return toolError(visible.error);
  const projectIds = visible.projects.map((project) => project.id);
  if (projectIds.length === 0) {
    return { result: { categories: [], objectives: [], integrations: [] }, success: true };
  }

  const [catsRes, objsRes] = await Promise.all([
    categoryStore(ctx.service).select("id, name").in("project_id", projectIds).order("position"),
    objectiveStore(ctx.service).select("id, name").in("project_id", projectIds).is("deleted_at", null),
  ]);
  if (catsRes.error) return toolError(catsRes.error.message);
  if (objsRes.error) return toolError(objsRes.error.message);

  // Integrations aren't readable under the user's RLS — service client, scoped
  // to the projects the user can access (mirrors GET /api/me/board).
  const { data: intRows } = projectIds.length
      ? await ctx.service
        .from("integrations")
        .select("id, project_id, name")
        .in("project_id", projectIds)
    : { data: [] as { id: string; project_id: string; name: string }[] };

  const group = (rows: { id: string; name: string }[]) => {
    const byName = new Map<string, string[]>();
    for (const r of rows) {
      const ids = byName.get(r.name);
      if (ids) ids.push(r.id);
      else byName.set(r.name, [r.id]);
    }
    return [...byName.entries()].map(([name, ids]) => ({ name, ids }));
  };

  return {
    result: {
      categories: group((catsRes.data ?? []) as { id: string; name: string }[]),
      objectives: group((objsRes.data ?? []) as { id: string; name: string }[]),
      integrations: group(await Promise.all((intRows ?? []).map(async (row) => ({
        id:row.id,name:(await decodeIntegrationField(row,"name",row.name))!,
      })))),
    },
    success: true,
  };
}

const GLOBAL_VIEW_RETIRED_MESSAGE =
  "The cross-project My issues board has no views of its own: create the view on a project board (project_id), or update the My issues view (kind 'my', from list_views with project_id null).";

async function runSavedViewTool(
  toolName: "list_views" | "create_view" | "update_view",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (args.project_id !== null &&
      (typeof args.project_id !== "string" || !args.project_id.trim())) {
    return toolError("Specify project_id, or null for the cross-project My issues view.");
  }
  const projectId = typeof args.project_id === "string" ? args.project_id.trim() : null;
  const viewAccess = projectId
    ? await getProjectAccess(ctx.userId, projectId)
    : null;
  if (projectId && !viewAccess) {
    return toolError("Project not found or not accessible.");
  }
  if (toolName === "list_views") return listViews(ctx, projectId);
  if (toolName === "create_view" && projectId === null) {
    return toolError(GLOBAL_VIEW_RETIRED_MESSAGE);
  }
  // A personal view is the user's own bookkeeping; a shared view changes
  // the project (MIN-693). The view core enforces the same rule on update.
  if (
    toolName === "create_view" &&
    viewAccess &&
    !viewAccess.canWrite &&
    args.personal !== true
  ) {
    return toolError(READ_ONLY_PROJECT_MESSAGE);
  }
  return executeViewTool(toolName, args, ctx, projectId);
}

export const SAVED_VIEWS_NUMO_TOOLS = [
  defineNumoTool({
    name: "list_views",
    definition: {
      type: "function",
      function: {
        name: "list_views",
        description:
          "List the saved views of the ISSUE BOARD (the kanban of issues), never the views of a database page — those are list_page_database_views. Lists the saved kanban views that project_id selects — that project's views for a project id, or for null the cross-project My issues board, whose only view is the user's kind 'my' system view — with their id, name, kind, shared, filters, sort, display. Call it BEFORE update_view: the `filters` argument of update_view replaces the whole config, so you must read the current one and resend every key you want to keep. kind 'my' is the user's system view (its name is localized — \"My issues\" in English, \"Mes tickets\" in French): its name and its assignee filter (locked to [\"@me\"], the dynamic 'assigned to me' value) can never change, and it cannot be deleted — other filters/sort/display remain editable.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (args, ctx) => runSavedViewTool("list_views", args, ctx),
  }),
  defineNumoTool({
    name: "create_view",
    definition: {
      type: "function",
      function: {
        name: "create_view",
        description:
          "Create a saved view of the ISSUE BOARD (the kanban of issues). Never use it for a database page: when the user is on a database page, or asks for a view of a database, table or tracker, use update_page_database_views operation=create instead. It needs a project id and is shared with the whole project. The cross-project My issues board (project_id null) has no views of its own: there, change the filters of its kind 'my' view with update_view instead. The kanban ALWAYS groups by status — a view only filters, sorts and optionally hides done issues. STRICT ID RULE: filter values are IDS or enum values, never names or free text — resolve member/category/objective/integration names through list_members / list_categories / list_objectives / list_integrations (or list_global_filter_options for a cross-project view) BEFORE calling, and copy status/priority/effort verbatim from their enums. null inside effort/assignee/objective/integration means 'effort not set'/'unassigned'/'no objective'/'not from an integration'; '@me' inside assignee means 'assigned to the viewing user' (dynamic). Omitting a filter key means 'do not filter on it' — a view with NO filters shows everything.",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "View name." },
            filters: {
              type: "object",
              properties: { ...VIEW_FILTER_PROPERTIES },
              description: "Filter config. Omit a key to not filter on it.",
            },
            sort: {
              type: "string",
              enum: [...VIEW_SORTS],
              description:
                "Sort order (default smart: priority, lifted by imminent due dates and open blockers).",
            },
            display: {
              type: "object",
              properties: {
                hideDone: { type: "boolean" },
                hideRecurring: { type: "boolean" },
                sortDirection: {
                  type: "string",
                  enum: ["asc", "desc"],
                  description:
                    "Direction of the sort (default asc) — only meaningful for the priority/created/updated/due sorts; smart and manual ignore it.",
                },
              },
              description: "Display options.",
            },
          },
          required: ["name"],
        },
      },
    },
    execute: async (args, ctx) => runSavedViewTool("create_view", args, ctx),
  }),
  defineNumoTool({
    name: "update_view",
    definition: {
      type: "function",
      function: {
        name: "update_view",
        description:
          "Update a saved view of the ISSUE BOARD (the kanban of issues) — never a database page's view, which is update_page_database_views. Same filter shape and ID rules as create_view (IDS and enum values only, resolved through the list_* tools first). Get view ids via list_views. DANGER: `filters` REPLACES the whole filter config — read the view with list_views first and resend EVERY key you want to keep, otherwise you silently drop the user's existing filters. On the kind='my' system view the name and the assignee filter are locked (assignee stays [\"@me\"]); everything else is editable.",
        parameters: {
          type: "object",
          properties: {
            view_id: { type: "string", description: "View id." },
            name: { type: "string" },
            filters: {
              type: "object",
              properties: { ...VIEW_FILTER_PROPERTIES },
              description:
                "The COMPLETE new filter config (replaces the current one). Omit a key to not filter on it.",
            },
            sort: {
              type: "string",
              enum: [...VIEW_SORTS],
            },
            display: {
              type: "object",
              properties: {
                hideDone: { type: "boolean" },
                hideRecurring: { type: "boolean" },
                sortDirection: {
                  type: "string",
                  enum: ["asc", "desc"],
                  description:
                    "Direction of the sort (default asc) — only meaningful for the priority/created/updated/due sorts; smart and manual ignore it.",
                },
              },
            },
          },
          required: ["view_id"],
        },
      },
    },
    execute: async (args, ctx) => runSavedViewTool("update_view", args, ctx),
  }),
  defineNumoTool({
    name: "list_global_filter_options",
    definition: {
      type: "function",
      function: {
        name: "list_global_filter_options",
        description:
          "List the category, objective and integration filter options across ALL the user's projects, grouped by name. Each entry gives { name, ids } — the ids to drop into a GLOBAL view's filters.category / filters.objective / filters.integration. Use this before filtering the cross-project global view by category, objective or integration. For filters.project, take the ids from list_projects.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx) => listGlobalFilterOptions(ctx),
  }),
];
