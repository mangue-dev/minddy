import "server-only";
import { listFeedbackForObjective } from "@/lib/server/feedback/team-queries";
import { getObjectiveForecast } from "@/lib/server/objective-forecast";
import { categoryStore } from "@/lib/server/category-store";
import { objectiveStore } from "@/lib/server/objective-store";
import { readObjective } from "@/lib/server/objective-read";
import { createObjective } from "@/lib/server/objectives";
import { addObjectiveCommentForAgent, groupObjectiveResources, selectObjectiveResourceRows, updateObjectiveForAgent } from "@/lib/server/agent/objective-operations";
import { createCategory, reorderCategories, updateCategory } from "@/lib/server/categories";
import { OBJECTIVE_STATUS_VALUES } from "@/lib/objective-validation";
import { toolError, libError, settingsError, UUID_PATTERN, numoTextEditList } from "./helpers";
import { MENTIONS_IN_MARKDOWN, IMAGES_IN_MARKDOWN, TEXT_EDITS_PROPERTY } from "./schemas";
import { defineNumoTool } from "../tool-registry";


export const OBJECTIVES_NUMO_TOOLS = [
  defineNumoTool({
    name: "get_objective",
    definition: {
      type: "function",
      function: {
        name: "get_objective",
        description:
          "Read an objective's id, name, description, status, lead_user_id and target_date, its comment thread (comments, with their resources), plus linked_feedback (requests associated with the objective) and its relations to issues and objectives (blocks, blocked_by, related). Also returns forecast, the estimated finish date shown in its Momentum panel: estimated_finish_date (ISO instant), estimated_days from now, and basis ('contributors' = from the assignees' activity and allocation across their projects, 'objective' = from the objective's own pace). forecast is null when there is nothing to estimate (no open work, canceled) or too little history. It is an estimate, not a deadline: compare it with target_date to say whether the objective is on track. Use list_objectives to find its UUID, then read its dependencies before linking or declaring it ready.",
        parameters: {
          type: "object",
          properties: {
            objective_id: {
              type: "string",
              description: "Objective UUID from list_objectives, in the selected project.",
            },
          },
          required: ["objective_id"],
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      const objectiveId = typeof args.objective_id === "string" ? args.objective_id.trim() : "";
      if (!UUID_PATTERN.test(objectiveId)) {
        return toolError("objective_id must be an objective UUID from list_objectives.");
      }
      const read = await readObjective(
        ctx.supabase,
        ctx.service,
        {
          projectId,
          projectKey: access.project.key,
          objectiveId,
          actorId: ctx.userId,
          columns: "id, name, description, status, lead_user_id, target_date",
        },
        // The Momentum panel's estimated finish date (MIN-977), from the
        // same server forecast and in the user's zone, so both agree. It is a
        // best-effort extra: a failure leaves the rest of the read.
        (objective) => getObjectiveForecast(ctx.userId, objective.id as string, { timeZone: ctx.timezone || "UTC" })
          .then((value) => value?.forecastDate
            ? {
                estimated_finish_date: value.forecastDate,
                estimated_days: value.forecastDays,
                basis: value.basis,
              }
            : null)
          .catch((error: unknown) => {
            console.error("[numo] objective forecast failed:", (error as Error).message);
            return null;
          }),
      );
      if (!read.ok) {
        return toolError(read.reason === "database_error"
          ? read.message
          : read.reason === "not_found"
            ? "Objective not found in this project."
            : "Unable to read objective comments.");
      }
      return {
        result: {
          objective: read.objective,
          forecast: read.extras,
          comments: read.comments,
          linked_feedback: await listFeedbackForObjective(projectId, objectiveId),
          relations: read.relations,
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "list_objectives",
    definition: {
      type: "function",
      function: {
        name: "list_objectives",
        description:
          "List the project's objectives (issue groups): id, name, status, lead_user_id, target_date, plus their resources when they carry any — files, links AND pages of the project's wiki (kind, then file name/type/size, url, or page_id + live title). Read dependencies with get_objective. Attach one with add_resource.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx, projectId) => {
      // Resources come with each objective, as the tool description promises
      // (MIN-275): without them Numo could not see an objective's spec page
      // and pasted Markdown links into descriptions instead.
      //
      // Read with the session client, so under `pages_select`: a trashed page
      // comes back as `page: null` and its pill stays inert, with no trash
      // check here (lib/server/resource-select.ts).
      const [{ data, error }, { data: attachmentRows }] = await Promise.all([
        objectiveStore(ctx.supabase)
          .select("id, name, status, lead_user_id, target_date")
          .is("deleted_at", null)
          .eq("project_id", projectId)
          .order("created_at", { ascending: true }),
        selectObjectiveResourceRows(ctx.supabase, projectId),
      ]);
      if (error) return toolError(error.message);

      const resourcesByObjective = await groupObjectiveResources(attachmentRows, projectId, ctx.userId);

      return {
        result: {
          objectives: (data ?? []).map((objective) => {
            const resources = resourcesByObjective.get(
              objective.id as string,
            );
            return resources ? { ...objective, resources } : objective;
          }),
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "create_objective",
    definition: {
      type: "function",
      function: {
        name: "create_objective",
        description:
          "Create an objective (a group of issues with a common goal). Attach issues afterwards with update_issues { objective_id }.",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "Objective name." },
            description: { type: "string", description: "Markdown." + MENTIONS_IN_MARKDOWN },
            status: {
              type: "string",
              enum: [...OBJECTIVE_STATUS_VALUES],
              description: "Default planned.",
            },
            lead_user_id: {
              type: ["string", "null"],
              description: "user_id of the lead (from list_members).",
            },
            target_date: {
              type: ["string", "null"],
              description: "ISO 8601 target date.",
            },
            color: { type: "string", description: "Hex color like #7c5cff." },
          },
          required: ["name"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await createObjective({
        projectId,
        actorId: ctx.userId,
        input: args,
        viaAssistant: true,
      });
      if (!result.ok) return libError(result);
      return { result: { objective: result.objective }, success: true };
    },
  }),
  defineNumoTool({
    name: "update_objective",
    definition: {
      type: "function",
      function: {
        name: "update_objective",
        description: "Update an objective's fields. Get ids via list_objectives. description REPLACES the whole text: to fix part of it, pass description_edits instead (old_string → new_string copied verbatim from get_objective, applied in order, all or nothing), like edit_issue_text on an issue, and/or description_append to add a block at its end. Both are refused, rather than applied, if the objective changed meanwhile.",
        parameters: {
          type: "object",
          properties: {
            objective_id: { type: "string", description: "Objective id." },
            name: { type: "string" },
            description: { type: "string", description: "The WHOLE new description; replaces the current one." + MENTIONS_IN_MARKDOWN },
            description_edits: {
              ...TEXT_EDITS_PROPERTY,
              description:
                "Passages of the CURRENT description to rewrite in place, instead of description: each old_string copied verbatim from get_objective, unique match (or replace_all), an empty new_string deletes. If one does not match, nothing is written.",
            },
            description_append: {
              type: "string",
              description:
                "A markdown block to ADD at the end of the current description (after description_edits when both are sent), instead of resending it. Only what is new.",
            },
            status: {
              type: "string",
              enum: [...OBJECTIVE_STATUS_VALUES],
            },
            lead_user_id: { type: ["string", "null"] },
            target_date: { type: ["string", "null"] },
            color: { type: "string" },
          },
          required: ["objective_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const objectiveId =
        typeof args.objective_id === "string" ? args.objective_id : "";
      if (!objectiveId) return toolError("objective_id is required.");
      const {
        description_edits: rawEdits,
        description_append: rawAppend,
        ...input
      } = args;
      // An empty or null list is no edit at all, not a refused one.
      const descriptionEdits =
        Array.isArray(rawEdits) && rawEdits.length > 0 ? rawEdits : null;
      const descriptionAppend =
        typeof rawAppend === "string" && rawAppend.trim() ? rawAppend : undefined;
      const outcome = await updateObjectiveForAgent({
        client: ctx.supabase,
        projectId,
        objectiveId,
        actorId: ctx.userId,
        input,
        descriptionEdits: descriptionEdits ? numoTextEditList(descriptionEdits) : null,
        descriptionAppend,
        tools: { read: "get_objective", replaceWhole: "update_objective { description }" },
        viaAssistant: true,
      });
      if (!outcome.ok) {
        switch (outcome.reason) {
          case "descriptionConflict":
            return toolError(
              "Pass either description (the whole text) or description_edits / description_append, not both.",
            );
          case "notFound":
            return toolError("Objective not found in this project.");
          case "edit":
            return toolError(outcome.message);
          case "core":
            return libError(outcome.failure);
        }
      }
      return { result: { objective: outcome.objective }, success: true };
    },
  }),
  defineNumoTool({
    name: "add_objective_comment",
    definition: {
      type: "function",
      function: {
        name: "add_objective_comment",
        description: "Add a comment (markdown) on an objective: objectives have their own comment thread, like issues. Use it for a note about the goal itself (where it stands, a decision, a scope change); a note about one issue goes on that issue. Read get_objective first, which returns the thread. Attach a file or link to the new comment with add_resource and the returned comment id.",
        parameters: {
          type: "object",
          properties: {
            objective_id: { type: "string", description: "Objective UUID, from list_objectives." },
            body: { type: "string", description: "Comment body, markdown." + MENTIONS_IN_MARKDOWN + IMAGES_IN_MARKDOWN },
          },
          required: ["objective_id", "body"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const objectiveId = typeof args.objective_id === "string" ? args.objective_id.trim() : "";
      const result = await addObjectiveCommentForAgent({
        client: ctx.supabase,
        projectId,
        objectiveId,
        actorId: ctx.userId,
        body: typeof args.body === "string" ? args.body : "",
        viaAssistant: true,
      });
      if (!result.ok) {
        return result.reason === "notFound"
          ? toolError("Objective not found in this project.")
          : libError(result.failure);
      }
      return { result: { comment: result.comment }, success: true };
    },
  }),
  defineNumoTool({
    name: "list_categories",
    definition: {
      type: "function",
      function: {
        name: "list_categories",
        description:
          "List the project's categories (labels): id, name, color, in their display order — the order of every category picker and filter, set with reorder_categories.",
        parameters: { type: "object", properties: {} },
      },
    },
    execute: async (_args, ctx, projectId) => {
      const { data, error } = await categoryStore(ctx.supabase)
        .select("id, name, color")
        .eq("project_id", projectId)
        .order("position", { ascending: true });
      if (error) return toolError(error.message);
      return { result: { categories: data ?? [] }, success: true };
    },
  }),
  defineNumoTool({
    name: "create_category",
    definition: {
      type: "function",
      function: {
        name: "create_category",
        description:
          "Create a category (label) in the project. Check list_categories first to avoid duplicates.",
        parameters: {
          type: "object",
          properties: {
            name: { type: "string", description: "Category name." },
            color: { type: "string", description: "Hex color like #7c5cff." },
          },
          required: ["name"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await createCategory({
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok) return libError(result);
      return { result: { category: result.category }, success: true };
    },
  }),
  defineNumoTool({
    name: "update_category",
    definition: {
      type: "function",
      function: {
        name: "update_category",
        description:
          "Rename and/or recolor an existing category (label). Get the id via list_categories. Only pass the fields to change. (You have no tool to delete a category — the user does that from the project's settings.)",
        parameters: {
          type: "object",
          properties: {
            category_id: {
              type: "string",
              description: "Category id (from list_categories).",
            },
            name: { type: "string", description: "New category name." },
            color: { type: "string", description: "New hex color like #7c5cff." },
          },
          required: ["category_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const categoryId =
        typeof args.category_id === "string" ? args.category_id : "";
      if (!categoryId) return toolError("category_id is required.");
      const result = await updateCategory({
        categoryId,
        projectId,
        actorId: ctx.userId,
        input: args,
      });
      if (!result.ok)
        return settingsError(result.errorKey ?? "databaseError");
      return { result: { category: result.category }, success: true };
    },
  }),
  defineNumoTool({
    name: "reorder_categories",
    definition: {
      type: "function",
      function: {
        name: "reorder_categories",
        description:
          "Change the display order of the project's categories (labels), the order every category picker and filter follows. Get the ids and the current order via list_categories. The listed categories come first, in the order given; the others keep their relative order after them — so moving one category to the top takes just its id, while a full order takes every id. The result is the complete new order.",
        parameters: {
          type: "object",
          properties: {
            category_ids: {
              type: "array",
              items: { type: "string" },
              description:
                "Distinct category ids (from list_categories), in the wanted order.",
            },
          },
          required: ["category_ids"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await reorderCategories({
        projectId,
        actorId: ctx.userId,
        categoryIds: args.category_ids,
      });
      if (!result.ok) {
        return result.errorKey === "invalidRequest"
          ? toolError("category_ids must be a non-empty list of distinct category ids from list_categories.")
          : settingsError(result.errorKey ?? "databaseError");
      }
      return {
        result: {
          categories: result.categories.map(({ id, name, color }) => ({ id, name, color })),
        },
        success: true,
      };
    },
  }),
];
