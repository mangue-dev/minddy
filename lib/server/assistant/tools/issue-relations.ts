import "server-only";
import { addIssueRelation, findIssueRelation, removeIssueRelation } from "@/lib/server/issue-relations";
import { RELATION_TYPE_VALUES, isRelationType } from "@/lib/relation-validation";
import { assertIssueInProject, assertObjectiveInProject } from "@/lib/server/issue-reads";
import type { RelationEndpointType } from "@/lib/types";
import { proposeBacklogFromBrief } from "@/lib/server/brief-to-issues";
import { MIN_BRIEF_CHARS } from "@/lib/seed/types";
import { MAX_BULK_ISSUES } from "@/lib/server/mcp/surface-limits";
import { toolError, libError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

/** One relation of link_issues, alone or as an entry of `links`. */
const LINK_RELATION_PROPERTIES = {
  issue_id: {
    type: "string",
    description:
      "The issue the relation is stated FROM (its perspective). Required unless source_objective_id is passed.",
  },
  source_objective_id: {
    type: "string",
    description:
      "The OBJECTIVE the relation is stated FROM (objective → issue or objective → objective). Required unless issue_id is passed.",
  },
  relation: {
    type: "string",
    enum: [...RELATION_TYPE_VALUES],
    description: "The relation, from the source's perspective.",
  },
  target_issue_id: {
    type: "string",
    description:
      "The other issue. Must be in the same project. Required unless target_objective_id is passed.",
  },
  target_objective_id: {
    type: "string",
    description:
      "The other objective (a UUID). Must be in the same project. Required unless target_issue_id is passed.",
  },
  remove: {
    type: "boolean",
    description:
      "Remove that relation instead of adding it (default false).",
  },
} as const;

/**
 * link_issues: the relation of the top-level arguments, then those of
 * `links`, written in order (a later entry may undo an earlier one).
 */
async function executeLinkIssues(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const { links: more, ...first } = args;
  if (!Array.isArray(more) || more.length === 0) {
    return linkOneRelation(first, ctx, projectId);
  }
  // The top-level relation is index 0; `links` follow it in order.
  const links = [first, ...more];
  if (links.length > MAX_BULK_ISSUES) {
    return toolError(`One call writes at most ${MAX_BULK_ISSUES} relations.`);
  }
  const results: Array<Record<string, unknown>> = [];
  const failed: Array<{ index: number; error: string }> = [];
  for (const [index, link] of links.entries()) {
    const outcome = await linkOneRelation(
      link && typeof link === "object" ? (link as Record<string, unknown>) : {},
      ctx,
      projectId,
    );
    const result = outcome.result as Record<string, unknown>;
    if (outcome.success) results.push({ index, ...result });
    else failed.push({ index, error: String(result.error ?? "Request failed") });
  }
  return { result: { results, failed }, success: failed.length === 0 };
}

async function linkOneRelation(
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const relation = isRelationType(args.relation) ? args.relation : null;
  if (!relation) {
    return toolError(
      `relation must be one of: ${RELATION_TYPE_VALUES.join(", ")}.`,
    );
  }
  const sourceObjectiveId =
    typeof args.source_objective_id === "string"
      ? args.source_objective_id
      : "";
  const issueId = typeof args.issue_id === "string" ? args.issue_id : "";
  const targetObjectiveId =
    typeof args.target_objective_id === "string"
      ? args.target_objective_id
      : "";
  const targetIssueId =
    typeof args.target_issue_id === "string" ? args.target_issue_id : "";

  const sourceKind: RelationEndpointType = sourceObjectiveId
    ? "objective"
    : "issue";
  const targetKind: RelationEndpointType = targetObjectiveId
    ? "objective"
    : "issue";
  const sourceId = sourceObjectiveId || issueId;
  const targetId = targetObjectiveId || targetIssueId;
  if (!sourceId) {
    return toolError(
      "Pass issue_id (or source_objective_id) — the relation needs a source.",
    );
  }
  if (!targetId) {
    return toolError(
      "Pass target_issue_id or target_objective_id — the relation needs a target.",
    );
  }
  if (Boolean(issueId) === Boolean(sourceObjectiveId)) {
    return toolError(
      "Pass exactly one of issue_id / source_objective_id.",
    );
  }
  if (Boolean(targetIssueId) === Boolean(targetObjectiveId)) {
    return toolError(
      "Pass exactly one of target_issue_id / target_objective_id.",
    );
  }
  if (sourceKind === targetKind && sourceId === targetId) {
    return toolError("An entity cannot be related to itself.");
  }
  const scopes = await Promise.all(([
    [sourceId, sourceKind],
    [targetId, targetKind],
  ] as const).map(([id, kind]) =>
    kind === "objective"
      ? assertObjectiveInProject(ctx.supabase, id, projectId)
      : assertIssueInProject(ctx.supabase, id, projectId)));
  for (const scoped of scopes) {
    if (!scoped.ok) return toolError(scoped.error);
  }

  if (args.remove === true) {
    const existing = await findIssueRelation(
      projectId,
      { id: sourceId, type: sourceKind },
      relation,
      { id: targetId, type: targetKind },
    );
    // Idempotent, like the MCP tool: removing what is not there is not
    // not an error, this is already the requested state.
    if (!existing) {
      return { result: { removed: false, relation }, success: true };
    }
    const removed = await removeIssueRelation({
      relationId: existing.id,
      actorId: ctx.userId,
      viaAssistant: true,
    });
    if (!removed.ok) return libError(removed);
    return { result: { removed: true, relation }, success: true };
  }

  const added = await addIssueRelation({
    projectId,
    actorId: ctx.userId,
    sourceId,
    targetId,
    type: relation,
    sourceType: sourceKind,
    targetType: targetKind,
    viaAssistant: true,
  });
  if (!added.ok) return libError(added);
  return { result: { added: true, relation }, success: true };

}
export const ISSUE_RELATIONS_NUMO_TOOLS = [
  // Relationships between tickets — and now across tickets and objectives
  // (MIN-513) — same core as HTTP routes and the MCP tool. BOTH ends are
  // checked in the draft conversation: the heart controls access to the
  // project, not the fact that the target in itself (an inter-project
  // relationship does not exist).
  defineNumoTool({
    name: "link_issues",
    definition: {
      type: "function",
      function: {
        name: "link_issues",
        description:
          "Create or remove a relation between two issues (MIN-25), or across issues and objectives (MIN-513) — the same links the user adds from a Relations section. From `issue_id`'s (or `source_objective_id`'s) point of view: 'blocks' (it blocks the target), 'blocked_by' (it is blocked by the target), 'related' (a soft link). The target is an issue (`target_issue_id`) or an objective (`target_objective_id`) — pass exactly one of each side. These are NOT sub-issues (that is parent_id) and NOT duplicates (that is status 'duplicate' + duplicate_of_id). Blocking relations are read by the cycle filler, which leaves a blocked issue out until its blocker closes; blocking through an objective cascades to its issues. Pass remove: true to delete the relation instead. Idempotent both ways. Several relations at once: state the first one as usual and the others in `links`. Read an issue's current relations with get_issue, an objective's with get_objective.",
        parameters: {
          type: "object",
          properties: {
            ...LINK_RELATION_PROPERTIES,
            links: {
              type: "array",
              items: {
                type: "object",
                properties: LINK_RELATION_PROPERTIES,
                required: ["relation"],
              },
              description:
                "MORE relations in the same call, applied in order after the one the other fields state (index 0) — ordering a backlog, linking a batch to an objective. The result then lists each in `results` and the ones that failed in `failed`, by index. 50 relations in all at most.",
            },
          },
          required: ["relation"],
        },
      },
    },
    execute: async (args, ctx, projectId) => executeLinkIssues(args, ctx, projectId),
  }),
  // Starting a project through conversation (MIN-173): the pasted-brief
  // pass (MIN-172), fed with what Numo framed with the user. It writes
  // nothing: what gets written is what the thread's preview validates,
  // through `/api/projects/[id]/brief/apply`, as from the board.
  defineNumoTool({
    name: "propose_backlog",
    definition: {
      type: "function",
      function: {
        name: "propose_backlog",
        description:
          "Turn a project you have framed WITH the user into the backlog that starts it, in ONE pass: you hand over a brief, minddy cuts it into 3–6 objectives and 10–40 issues, and the PROPOSAL is displayed to the user, who unchecks what they don't want, fixes the titles and creates it themselves. This call WRITES NOTHING: nothing exists until they create it, and what they create lands in the BACKLOG, not in triage — that on-screen review is the validation gate. OWNER ONLY — a non-owner cannot seed the project's backlog. Use it when the user wants to start a project from your conversation ('aide-moi à démarrer ce projet', a brand-new project with an empty board, a discussion that has converged on what to build), and NEVER as a way to create a few issues someone already listed — that's create_issue. Two conditions before calling it: (1) the project is actually framed — the goal, what it must do, the perimeter, the constraints, the choices already made; ask what you're missing first (see ask_user), a proposal built on two vague sentences wastes the user's review; (2) it replaces the batch — never chain create_issue calls to build a backlog, twenty calls cost twenty round-trips and all land in triage. The pass takes up to a minute or two. Your turn ENDS on this call — say in ONE short sentence what you are about to propose BEFORE calling it, because you get no word after: the user then reviews the proposal on screen and tells you what they created, so create, edit or comment on nothing in the meantime.",
        parameters: {
          type: "object",
          properties: {
            brief: {
              type: "string",
              description:
                "The brief: EVERYTHING the conversation established about the project, rewritten as a self-contained summary — the goal, what it must do, the perimeter, the technical choices and constraints, what is explicitly out of scope. A few structured paragraphs, in the user's language. The pass sees NOTHING but this text: what you leave out is missing from the backlog, and what you invent here becomes issues nobody asked for.",
            },
          },
          required: ["brief"],
        },
      },
    },
    execute: async (args, ctx, projectId, access) => {
      // Owner only, like the modal: the owner pays for the call, and it is a
      // batch of issues at once in their project.
      if (!access.isOwner) {
        return toolError(
          "Only the project owner can seed the backlog of this project.",
        );
      }
      const brief = typeof args.brief === "string" ? args.brief.trim() : "";
      if (brief.length < MIN_BRIEF_CHARS) {
        return toolError(
          "The brief is too short to cut up. Frame the project with the user first, then send back everything the conversation established.",
        );
      }
      const proposal = await proposeBacklogFromBrief({
        brief,
        projectName: access.project.name,
        userId: ctx.userId,
        projectId,
      });
      if (!proposal) {
        return toolError(
          "The pass returned nothing usable. Tell the user, and offer to try again.",
        );
      }
      const counts = {
        objectives: proposal.objectives.length,
        issues: proposal.issues.length,
      };
      return {
        // `proposal` is only used on the screen: it is the thread card
        // show, uncheck and send to write.
        result: {
          status: "awaiting_user_review",
          project_id: projectId,
          ...counts,
          proposal,
        },
        modelResult: {
          status: "awaiting_user_review",
          ...counts,
          note: "The proposal is now on the user's screen, where they uncheck, rename and create the issues themselves — your turn ended on this call. NOTHING exists yet: do not create, edit or comment on any of these issues, and do not list them back. Wait for the user to tell you what they created. What they create lands in the BACKLOG (not in triage): the whole point of the on-screen review is that it replaces the triage gate.",
        },
        success: true,
        pause: true,
      };
    },
  }),
];
