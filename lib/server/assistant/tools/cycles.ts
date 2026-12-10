import "server-only";
import { issueStore } from "@/lib/server/issue-store";
import { writableProjectIds } from "@/lib/server/project-access";
import { NOT_IN_CURRENT_CYCLE_TEXT, READ_ONLY_PROJECT_MESSAGE } from "@/lib/server/agent/error-texts";
import { setIssueCycleForAgent } from "@/lib/server/agent/issue-operations";
import { ensureCycles, fillCycleForUser, getCycleOverview, getCyclePrefsForUser, todayInTz, toCycleInfo } from "@/lib/server/cycles";
import { moveIssuesBetweenCycles } from "@/lib/server/cycle-issues";
import type { FillWeights } from "@/lib/cycle";
import { toolError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

// ── Cycles (MIN-32) ─────────────────────────────────────────────────────
// The cycle is the requesting user's own, cross-project — no project scope.
// Reads/writes go through the lib/server/cycles.ts cores (service client);
// add/remove reuse updateIssueFields so the assignment side-effect, activity
// events and the SQL invariant apply exactly like the UI path.

function parseFillWeights(args: Record<string, unknown>): FillWeights {
  const num = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? v : undefined;
  const boostMap = (
    v: unknown,
    idKey: string,
  ): Record<string, number> | undefined => {
    if (!Array.isArray(v)) return undefined;
    const out: Record<string, number> = {};
    for (const item of v) {
      const row = item as Record<string, unknown>;
      const id = row?.[idKey];
      const weight = num(row?.weight);
      if (typeof id === "string" && id && weight !== undefined)
        out[id] = weight;
    }
    return Object.keys(out).length ? out : undefined;
  };
  const keywordBoost = Array.isArray(args.keyword_boosts)
    ? (args.keyword_boosts as Record<string, unknown>[])
        .map((row) => ({
          keyword: typeof row?.keyword === "string" ? row.keyword : "",
          weight: num(row?.weight) ?? 0,
        }))
        .filter((k) => k.keyword && k.weight)
    : undefined;
  return {
    priority: num(args.priority_weight),
    unblocked: num(args.unblocked_weight),
    small: num(args.small_first_weight),
    projectBoost: boostMap(args.project_boosts, "project_id"),
    categoryBoost: boostMap(args.category_boosts, "category_id"),
    keywordBoost: keywordBoost?.length ? keywordBoost : undefined,
  };
}

function parseIssueIds(args: Record<string, unknown>): string[] | null {
  const raw = args.issue_ids;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) return null;
  const ids = raw.filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
  return ids.length === raw.length ? ids : null;
}

/**
 * Splits cycle-move targets by whether the user may still write in each
 * issue's project (MIN-693): planning a cycle edits the issue, which a reader
 * cannot do. Unknown ids stay in `allowed`, so the core reports them as before.
 */
async function splitWritableIssues(
  ctx: ToolContext,
  issueIds: string[],
): Promise<{ allowed: string[]; denied: string[] }> {
  const { data } = await issueStore(ctx.service).select("id, project_id")
    .in("id", issueIds);
  const projectByIssue = new Map(
    ((data ?? []) as Array<{ id: string; project_id: string }>)
      .map((row) => [row.id, row.project_id]),
  );
  const writable = await writableProjectIds(
    ctx.userId,
    [...new Set(projectByIssue.values())],
  );
  const allowed: string[] = [];
  const denied: string[] = [];
  for (const id of issueIds) {
    const projectId = projectByIssue.get(id);
    if (projectId && !writable.has(projectId)) denied.push(id);
    else allowed.push(id);
  }
  return { allowed, denied };
}

type CycleToolName =
  | "get_cycle"
  | "fill_cycle"
  | "add_issues_to_cycle"
  | "move_issues"
  | "remove_issues_from_cycle";

async function executeCycleTool(
  toolName: CycleToolName,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const prefs = await getCyclePrefsForUser(ctx.service, ctx.userId);
  if (!prefs.enabled) {
    return toolError(
      "Cycles are not enabled for this account. The user can enable them in Account → Cycles (or via update_account_settings with cycles_enabled: true).",
    );
  }
  const ensured = await ensureCycles({
    service: ctx.service,
    userId: ctx.userId,
    prefs,
    today: todayInTz(ctx.timezone),
  });
  const current = ensured.current;

  if (toolName === "get_cycle") {
    const which =
      args.which === "next" || args.which === "previous"
        ? args.which
        : "current";
    const r = await getCycleOverview({
      service: ctx.service,
      userId: ctx.userId,
      prefs,
      which,
      today: todayInTz(ctx.timezone),
    });
    if (!r.ok) return toolError(r.error);
    return {
      result: {
        ...r.overview,
        intensity_note:
          "Points are internal — talk to the user in effort sizes or % of capacity.",
      },
      success: true,
    };
  }

  if (!current) return toolError("No current cycle exists yet.");

  if (toolName === "fill_cycle") {
    const { pickedIds, points } = await fillCycleForUser({
      service: ctx.service,
      userId: ctx.userId,
      actorId: ctx.userId,
      cycle: current,
      weights: parseFillWeights(args),
      viaAssistant: true,
    });
    return {
      result: {
        added: pickedIds.length,
        added_ids: pickedIds,
        added_points: points,
        cycle: toCycleInfo(current),
      },
      success: true,
    };
  }

  if (toolName === "move_issues") {
    const requested = parseIssueIds(args);
    if (!requested) return toolError("issue_ids must be 1–50 issue ids.");
    const { allowed: ids, denied } = await splitWritableIssues(ctx, requested);
    if (ids.length === 0) return toolError(READ_ONLY_PROJECT_MESSAGE);
    const targetCycle =
      args.target_cycle === "current" || args.target_cycle === "next"
        ? args.target_cycle
        : null;
    if (!targetCycle) {
      return toolError("target_cycle must be 'current' or 'next'.");
    }
    const move = await moveIssuesBetweenCycles({
      service: ctx.service,
      userId: ctx.userId,
      actorId: ctx.userId,
      prefs,
      timezone: ctx.timezone,
      issueIds: ids,
      targetCycle,
      viaAssistant: true,
    });
    if (!move.ok) return toolError(move.error);
    const result = move.result;
    return {
      result: {
        moved: result.moved_ids.length,
        moved_ids: result.moved_ids,
        unchanged_ids: result.unchanged_ids,
        failed: [
          ...result.failed,
          ...denied.map((issue_id) => ({
            issue_id,
            code: "readOnlyProject",
            error: READ_ONLY_PROJECT_MESSAGE,
          })),
        ],
        source_cycle: toCycleInfo(result.source),
        target_cycle: toCycleInfo(result.target),
        status_changed: false,
        assigned_to_user_id: ctx.userId,
        assignment_changed_ids: result.assignment_changed_ids,
      },
      success:
        result.moved_ids.length + result.unchanged_ids.length > 0,
    };
  }

  if (
    toolName === "add_issues_to_cycle" ||
    toolName === "remove_issues_from_cycle"
  ) {
    const ids = parseIssueIds(args);
    if (!ids) return toolError("issue_ids must be 1–50 issue ids.");
    const removing = toolName === "remove_issues_from_cycle";
    const done: string[] = [];
    const { allowed, denied } = await splitWritableIssues(ctx, ids);
    const failed: { id: string; error: string }[] = denied.map((id) => ({
      id,
      error: READ_ONLY_PROJECT_MESSAGE,
    }));
    for (const issueId of allowed) {
      const r = await setIssueCycleForAgent({
        service: ctx.service,
        issueId,
        actorId: ctx.userId,
        currentCycleId: current.id,
        remove: removing,
        viaAssistant: true,
      });
      if (r.ok) done.push(issueId);
      else if ("notInCurrentCycle" in r)
        failed.push({ id: issueId, error: NOT_IN_CURRENT_CYCLE_TEXT });
      else
        failed.push({
          id: issueId,
          error: r.failure.rawMessage ?? r.failure.errorKey ?? "failed",
        });
    }
    return {
      result: removing
        ? { removed: done.length, removed_ids: done, failed }
        : { added: done.length, added_ids: done, failed },
      success: failed.length < ids.length,
    };
  }

  const unknownTool: never = toolName;
  return toolError(`Unknown cycle tool: ${unknownTool}`);
}
export const CYCLES_NUMO_TOOLS = [
  defineNumoTool({
    name: "get_cycle",
    definition: {
      type: "function",
      function: {
        name: "get_cycle",
        description:
          "Read the current user's cycle: their PERSONAL, CROSS-PROJECT week/fortnight ('what am I working on right now'), identified by its dates. Returns the cycle (dates, intensity, capacity target and filled points), the issues in it, and the best next candidates from their assigned pool (reco-scored). Points are an internal capacity unit — when talking to the user, speak in effort sizes or percentages, never raw points. Requires the user to have cycles enabled (Account → Cycles).",
        parameters: {
          type: "object",
          properties: {
            which: {
              type: "string",
              enum: ["current", "next", "previous"],
              description: "Which cycle to read. Default: current.",
            },
          },
        },
      },
    },
    execute: async (args, ctx) => executeCycleTool("get_cycle", args, ctx),
  }),
  defineNumoTool({
    name: "fill_cycle",
    definition: {
      type: "function",
      function: {
        name: "fill_cycle",
        description:
          "Top up the user's CURRENT cycle with the deterministic engine: it picks from the issues assigned to them (no cycle yet, open status), by priority + unblocked (blocks relations are respected) + smallest first, until the capacity target is reached. The optional weights let you steer it from a phrase ('priorise les fixs UI' → keyword/category boosts; 'focus project X' → project boost) — they bias the scoring, they NEVER force a pick. Resolve category/project ids first via list_categories/list_projects. Weights default to 1; boosts are additive score points (10–100 = mild–strong).",
        parameters: {
          type: "object",
          properties: {
            priority_weight: {
              type: "number",
              description:
                "Multiplier on the issue-priority component (default 1).",
            },
            unblocked_weight: {
              type: "number",
              description: "Multiplier on the not-blocked bonus (default 1).",
            },
            small_first_weight: {
              type: "number",
              description:
                "Multiplier on the smallest-first component (default 1).",
            },
            project_boosts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  project_id: { type: "string" },
                  weight: { type: "number" },
                },
                required: ["project_id", "weight"],
              },
              description: "Additive boost per project id.",
            },
            category_boosts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category_id: { type: "string" },
                  weight: { type: "number" },
                },
                required: ["category_id", "weight"],
              },
              description: "Additive boost per category id.",
            },
            keyword_boosts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  keyword: { type: "string" },
                  weight: { type: "number" },
                },
                required: ["keyword", "weight"],
              },
              description:
                "Additive boost when the issue title contains the keyword.",
            },
          },
        },
      },
    },
    execute: async (args, ctx) => executeCycleTool("fill_cycle", args, ctx),
  }),
  defineNumoTool({
    name: "add_issues_to_cycle",
    definition: {
      type: "function",
      function: {
        name: "add_issues_to_cycle",
        description:
          "Add issues (1–50, by id) to the user's CURRENT cycle. Adding ASSIGNS each issue to the user as a side-effect; it NEVER changes the status (the cycle is orthogonal to status). An issue in TRIAGE is refused ('triageCannotJoinCycle'): triage is undecided work, a cycle is a commitment — move it out of triage first. Reassigning an issue to someone else later silently drops it from the cycle, and so does moving it back to triage.",
        parameters: {
          type: "object",
          properties: {
            issue_ids: {
              type: "array",
              items: { type: "string" },
              description: "Issue ids (from list_issues / get_cycle candidates).",
            },
          },
          required: ["issue_ids"],
        },
      },
    },
    execute: async (args, ctx) => executeCycleTool("add_issues_to_cycle", args, ctx),
  }),
  defineNumoTool({
    name: "move_issues",
    definition: {
      type: "function",
      function: {
        name: "move_issues",
        description:
          "Move selected issues between the user's CURRENT and NEXT cycles. target_cycle is explicit: 'next' moves issues from current to next; 'current' moves them back from next. Issues must still be open, assigned to the user, and in the expected source cycle. The action revalidates each issue, NEVER changes status, and reports stale cycle or assignment changes per item. Repeating a completed move is safe.",
        parameters: {
          type: "object",
          properties: {
            issue_ids: {
              type: "array",
              items: { type: "string" },
              description: "Issue ids from get_cycle.",
            },
            target_cycle: {
              type: "string",
              enum: ["current", "next"],
              description: "The cycle the issues should move into.",
            },
          },
          required: ["issue_ids", "target_cycle"],
        },
      },
    },
    execute: async (args, ctx) => executeCycleTool("move_issues", args, ctx),
  }),
  defineNumoTool({
    name: "remove_issues_from_cycle",
    definition: {
      type: "function",
      function: {
        name: "remove_issues_from_cycle",
        description:
          "Remove issues (1–50, by id) from the user's CURRENT cycle. Assignment and status are untouched — the issues simply leave the cycle.",
        parameters: {
          type: "object",
          properties: {
            issue_ids: {
              type: "array",
              items: { type: "string" },
              description: "Issue ids currently in the cycle (see get_cycle).",
            },
          },
          required: ["issue_ids"],
        },
      },
    },
    execute: async (args, ctx) => executeCycleTool("remove_issues_from_cycle", args, ctx),
  }),
];
