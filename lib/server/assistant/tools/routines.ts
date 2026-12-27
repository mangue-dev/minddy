import "server-only";
import { createRoutineForAgent, listProjectRoutinesForAgent, updateRoutineForAgent } from "@/lib/server/agent/routine-operations";
import { getRoutineForUser } from "@/lib/server/routines";
import { routineOccurrenceDetail, routineRunSummaries } from "@/lib/server/routine-runs";
import type { NumoRoutineOccurrence } from "@/lib/server/routine-occurrences";
import { routineForAssistantTool, routinesForAssistantTool } from "@/lib/server/assistant/routine-tool-result";
import { CREATE_ROUTINE_DESCRIPTION, CREATE_ROUTINE_PARAMETERS, LIST_ROUTINES_DESCRIPTION, updateRoutineDescription, UPDATE_ROUTINE_PARAMETERS } from "@/lib/server/routine-tool-schema";
import { toolError } from "./helpers";
import { defineNumoTool } from "../tool-registry";

/** The days of a cadence, such as a model sends them (often in bulk). */
function numberList(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v),
      )
    : [];
}
export const ROUTINES_NUMO_TOOLS = [
  defineNumoTool({
    name: "create_routine",
    definition: {
      type: "function",
      function: {
        name: "create_routine",
        description: CREATE_ROUTINE_DESCRIPTION,
        // `project_id` is not declared here: every project tool gets it from
        // its scope (`conversationTool`), and declaring it too would list the
        // key twice in `required`.
        parameters: CREATE_ROUTINE_PARAMETERS,
      },
    },
    execute: async (args, ctx, projectId) => {
      const result = await createRoutineForAgent({
        projectId,
        actorId: ctx.userId,
        trigger: args.trigger,
  prompt: typeof args.prompt === "string" ? args.prompt : "",
        maxSpendPercent:
          typeof args.max_spend_percent === "number"
            ? args.max_spend_percent
            : null,
        frequency: typeof args.frequency === "string" ? args.frequency : undefined,
        hour: typeof args.hour === "number" ? args.hour : undefined,
        minute: typeof args.minute === "number" ? args.minute : undefined,
        weekdays: args.weekdays === undefined ? undefined : numberList(args.weekdays),
        daysOfMonth: args.days_of_month === undefined ? undefined : numberList(args.days_of_month),
        // Numo's context carries the browser's time zone: without one the
        // core refuses rather than defaulting to UTC.
        timezone: typeof args.timezone === "string" ? args.timezone : "",
      });
      if (!result.ok) return toolError(result.message);
      return {
        result: { routine: routineForAssistantTool(result.routine) },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "list_routines",
    definition: {
      type: "function",
      function: {
        name: "list_routines",
        description: LIST_ROUTINES_DESCRIPTION,
        parameters: {
          type: "object",
          properties: {
            routine_id: {
              type: "string",
              description:
                "Optional routine id from a previous compact list. Pass it to read that routine with its full instruction.",
            },
          },
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const rows = await listProjectRoutinesForAgent(ctx.userId, projectId);
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      const routines = routinesForAssistantTool(rows, routineId);
      if (!routines)
        return toolError("No routine with that id in this project.");
      return {
        result: { routines },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "update_routine",
    definition: {
      type: "function",
      function: {
        name: "update_routine",
        description: updateRoutineDescription("list_routines"),
        parameters: UPDATE_ROUTINE_PARAMETERS,
      },
    },
    execute: async (args, ctx, projectId) => {
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      if (!routineId)
        return toolError("routine_id is required (see list_routines).");
      const result = await updateRoutineForAgent({
        routineId,
        projectId,
        actorId: ctx.userId,
        trigger: args.trigger,
        ...(typeof args.prompt === "string" ? { prompt: args.prompt } : {}),
        ...(typeof args.enabled === "boolean"
          ? { enabled: args.enabled }
          : {}),
        ...(typeof args.max_spend_percent === "number"
          ? { maxSpendPercent: args.max_spend_percent }
          : {}),
        ...(typeof args.frequency === "string"
          ? { frequency: args.frequency }
          : {}),
        ...(typeof args.hour === "number" ? { hour: args.hour } : {}),
        ...(typeof args.minute === "number" ? { minute: args.minute } : {}),
        ...(Array.isArray(args.weekdays)
          ? { weekdays: numberList(args.weekdays) }
          : {}),
        ...(Array.isArray(args.days_of_month)
          ? { daysOfMonth: numberList(args.days_of_month) }
          : {}),
        ...(typeof args.timezone === "string"
          ? { timezone: args.timezone }
          : {}),
      });
      if (!result.ok) return toolError(result.message);
      return {
        result: { routine: routineForAssistantTool(result.routine) },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "list_routine_runs",
    definition: {
      type: "function",
      function: {
        name: "list_routine_runs",
        description:
          "List the past and running occurrences (runs) of ONE routine: for each, its state — running, completed, failed, canceled, or paused waiting for the owner's input (waiting_input) — its scheduled/manual origin, outcome, error, cost and pull request. Resolve the routine with list_routines first. Use read_routine_occurrence on a returned occurrence id to reread what that occurrence actually did. A run of kind \"code\" is a code agent on the owner's computer: waiting means the computer is off and the run starts when it is back, missed that it never ran, error_code why it did not start; it is not an occurrence, so read_routine_occurrence does not read it.",
        parameters: {
          type: "object",
          properties: {
            routine_id: {
              type: "string",
              description:
                "id of the routine whose runs to list (see list_routines, or the routine in context).",
            },
            limit: {
              type: "number",
              description:
                "Optional cap on returned runs (default 20, most recent first).",
            },
          },
          required: ["routine_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const routineId =
        typeof args.routine_id === "string" ? args.routine_id : "";
      if (!routineId)
        return toolError("routine_id is required (see list_routines).");
      const found = await getRoutineForUser(routineId, ctx.userId);
      if (!found || found.routine.project_id !== projectId)
        return toolError("No routine with that id in this project.");
      const limit =
        typeof args.limit === "number" && Number.isFinite(args.limit)
          ? args.limit
          : 20;
      const runs = (await routineRunSummaries(found.routine, limit))
        // The owner's spend stays the owner's, as in the runs route (MIN-1106).
        .map((run) => (found.isOwner ? run : { ...run, cost_usd: null, ...(run.kind === "code" ? { code_session_id: null } : {}) }));
      return {
        result: {
          routine_id: routineId,
          routine_title: found.routine.title,
          runs,
        },
        success: true,
      };
    },
  }),
  defineNumoTool({
    name: "read_routine_occurrence",
    definition: {
      type: "function",
      function: {
        name: "read_routine_occurrence",
        description:
          "Read ONE occurrence of a routine in full: its run state (running, completed, failed, canceled or paused waiting for the owner's input), its outcome and error, and — when the caller is the routine's owner — its conversation: what the occurrence said and decided (assistant messages; tool actions summarized). The transcript is private to the owner; for a member the tool returns the state only. Use list_routine_runs to find occurrence ids.",
        parameters: {
          type: "object",
          properties: {
            occurrence_id: {
              type: "string",
              description:
                "id of the occurrence to read (from list_routine_runs).",
            },
          },
          required: ["occurrence_id"],
        },
      },
    },
    execute: async (args, ctx, projectId) => {
      const occurrenceId =
        typeof args.occurrence_id === "string" ? args.occurrence_id : "";
      if (!occurrenceId)
        return toolError(
          "occurrence_id is required (see list_routine_runs).",
        );
      // Resolution goes through the occurrence first: its routine id is
      // authoritative, so a single id is enough even when the conversation
      // does not carry the routine anymore.
      const { data: occurrenceRow, error: occurrenceError } = await ctx.service
        .from("numo_routine_occurrences")
        .select("*")
        .eq("id", occurrenceId)
        .maybeSingle();
      if (occurrenceError) return toolError(occurrenceError.message);
      if (!occurrenceRow)
        return toolError(
          "No occurrence with that id. Use list_routine_runs on the routine first.",
        );
      const occurrence = occurrenceRow as NumoRoutineOccurrence;
      const found = await getRoutineForUser(occurrence.routine_id, ctx.userId);
      if (!found || found.routine.project_id !== projectId)
        return toolError("No occurrence with that id in this project.");
      const detail = await routineOccurrenceDetail({
        routine: found.routine,
        occurrence,
        readClient: ctx.supabase,
        viewerId: ctx.userId,
      });
      return {
        result: {
          occurrence: detail.occurrence,
          transcript: detail.transcript,
          ...(detail.transcript_note
            ? { transcript_note: detail.transcript_note }
            : {}),
        },
        success: true,
      };
    },
  }),
];
