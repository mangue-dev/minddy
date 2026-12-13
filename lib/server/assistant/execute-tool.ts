import "server-only";
import { abortableReadClient } from "./abortable-read-client";
import { capabilityUnavailableToolText, isCapabilityUnavailableError } from "@/lib/server/capabilities";
import { mcpToolIsReadOnly } from "@/lib/server/mcp-client";
import { guardProactiveTool } from "./proactive-guard";
import { runsUnderBackgroundGuard, turnToolRefusal } from "@/lib/server/numo/turn-tool-access";
import { numoToolCapability, numoToolPolicy } from "./tool-policy";
import { imagesIn } from "@/lib/server/document-images";
import { readResultForReader } from "@/lib/server/mention-access";
import { withoutMentionLabels } from "@/lib/mention-link";
import { COMMENT_NOT_ALLOWED_MESSAGE, READ_ONLY_PROJECT_MESSAGE, ROUTINE_ERROR_TEXTS } from "@/lib/server/agent/error-texts";
import { resolveAssistantProjectTarget, withIssueProject } from "./project-scope";
import { ADMIN_TOOL_NAMES, executeAdminTool } from "./admin-tools";
import { accessAllows, getProjectAccess } from "@/lib/server/project-access";
import { NUMO_TOOL_REGISTRY } from "./tools/index";
import { ISSUE_TARGETED_TOOLS } from "./tools";
import type { NumoToolName } from "./tool-policy";
import { settingsError, toolError } from "./tools/helpers";
import type { ToolContext, ToolExecution } from "./tools/context";

export type { ToolContext, ToolExecution } from "./tools/context";
export { linkedIssueSummary, planTaskIndex } from "./tools/issue-reads";

/**
 * Whether a call whose job stopped before its result was recorded may run
 * again (MIN-1011). Reads the ledger replays on its own never get here, so
 * this answers for the calls it reconciles: an external MCP tool that
 * declares `readOnlyHint` runs again; anything else is treated as a write.
 */
export async function toolCallSafeToReplay(
  toolName: string,
  args: Record<string, unknown>,
  ctx: Pick<ToolContext, "userId">,
): Promise<boolean> {
  if (toolName === "call_mcp_tool") return mcpToolIsReadOnly(ctx.userId, args);
  return false;
}

/** The refusal for a tool whose capability the user lacks in the project. */
function capabilityDenied(toolName: string, capability: string): ToolExecution {
  // Inviting is a write since MIN-1105: a reader is told why, not that the
  // project is read-only.
  if (toolName === "invite_member" || toolName === "cancel_invitation") {
    return settingsError("readerCannotInvite");
  }
  if (capability === "comment") return toolError(COMMENT_NOT_ALLOWED_MESSAGE);
  if (capability === "write") return toolError(READ_ONLY_PROJECT_MESSAGE);
  if (toolName === "create_routine" || toolName === "update_routine") {
    return toolError(ROUTINE_ERROR_TEXTS.ownerOnly);
  }
  if (toolName === "propose_backlog") {
    return toolError("Only the project owner can seed the backlog of this project.");
  }
  return settingsError("ownerOnly");
}

const PINNED_PROJECT_REFUSAL =
  "This review can only read the project it was asked in. Answer with what that project holds; do not retry.";

/** The call's arguments, aimed at the pinned project, or null to refuse. */
async function pinnedProjectArgs(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<Record<string, unknown> | null> {
  const policy = numoToolPolicy(toolName);
  if (policy?.scope !== "project" || numoToolCapability(toolName) !== "read") return null;
  if (args.project_id === undefined || args.project_id === null || args.project_id === "") {
    return { ...args, project_id: projectId };
  }
  const target = await resolveAssistantProjectTarget(ctx, args.project_id);
  return target.projectId === projectId ? { ...args, project_id: projectId } : null;
}

export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const refusal = turnToolRefusal(ctx.mode, toolName);
  if (refusal) return toolError(refusal);
  // An issue names its project: a call that gives only the issue runs, and
  // is guarded, in that project (MIN-952).
  if (ISSUE_TARGETED_TOOLS.has(toolName)) args = await withIssueProject(ctx, args);
  const pinnedProjectId = ctx.mode.readOnly ? ctx.projectId : null;
  if (pinnedProjectId) {
    const pinned = await pinnedProjectArgs(toolName, args, ctx, pinnedProjectId);
    if (!pinned) return toolError(PINNED_PROJECT_REFUSAL);
    args = pinned;
  }
  // A background turn acts while the user is away: the server decides what
  // it may do on its own, before the tool runs (MIN-929).
  if (runsUnderBackgroundGuard(ctx.mode)) {
    const guard = await guardProactiveTool(toolName, args,
      { userId: ctx.userId, service: ctx.service, turnId: ctx.turnId, reminderGrants: ctx.mode.reminderGrants });
    if (!guard.ok) return toolError(guard.error);
    args = guard.args;
  }
  // What Numo writes stores its mentions without a label (MIN-872).
  const raw = await executeToolUnlisted(toolName, withoutMentionLabels(args), ctx);
  // Typed mentions in what Numo reads carry the target's current label, or a
  // neutral one when the user may not see it (MIN-734).
  const execution = raw.success ? await mentionsForNumo(raw, ctx.userId) : raw;
  if (!execution.success || !numoToolPolicy(toolName)?.readsDocument) return execution;
  const result = execution.result;
  if (!result || typeof result !== "object" || Array.isArray(result)) return execution;
  const images = imagesIn(result);
  if (images.length === 0) return execution;
  // The images the text shows, to open with view_image: their src is a route
  // the model cannot fetch itself.
  return { ...execution, result: { ...result, images, read_images_with: "view_image" } };
}

async function mentionsForNumo(execution: ToolExecution, userId: string): Promise<ToolExecution> {
  const mentions = (value: unknown) => {
    const text = JSON.stringify(value ?? null);
    return text.includes("](mention:") || text.includes("[@");
  };
  if (!mentions(execution.result) && !mentions(execution.modelResult)) return execution;
  return {
    ...execution,
    result: await readResultForReader(userId, execution.result),
    ...(execution.modelResult !== undefined
      ? { modelResult: await readResultForReader(userId, execution.modelResult) }
      : {}),
  };
}

async function executeToolUnlisted(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (ctx.readAbortSignal && numoToolPolicy(toolName)?.cancellableRead) {
    ctx = { ...ctx,
      service: abortableReadClient(ctx.service, ctx.readAbortSignal),
      supabase: abortableReadClient(ctx.supabase, ctx.readAbortSignal) };
  }
  // The one error boundary of every handler: a failure is a tool result the
  // model reads, never a failed turn. Only the error's class is logged, never
  // its message, which may quote the user's content.
  try {
    return await dispatchTool(toolName, args, ctx);
  } catch (error) {
    // A forge helper throws when this instance no longer offers GitHub or
    // GitLab (MIN-863): say so with the stable code rather than a failure.
    if (isCapabilityUnavailableError(error)) {
      return toolError(capabilityUnavailableToolText(error.capabilityStatus.id));
    }
    console.error("[assistant] tool_execution_failed", { tool: toolName, error: errorClass(error) });
    return toolError("Tool execution failed");
  }
}

function errorClass(error: unknown): string {
  if (error instanceof Error) return error.constructor?.name || error.name;
  return typeof error;
}

/** Runs a tool where its policy's scope says: before or after resolving a project. */
async function dispatchTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  if (ADMIN_TOOL_NAMES.has(toolName)) {
    return executeAdminTool(toolName, args, ctx);
  }
  const policy = numoToolPolicy(toolName);
  if (!policy) return toolError(`Unknown tool: ${toolName}`);
  const { handlers } = NUMO_TOOL_REGISTRY;
  const handler = handlers[toolName as NumoToolName];
  // A personal reminder or note (MIN-982) names no project.
  if (policy.scope !== "project" &&
      !(policy.scope === "project_or_personal" && args.project_id !== null)) {
    return handler(args, ctx, null, null);
  }

  const { projectId } = await resolveAssistantProjectTarget(ctx, args.project_id);
  if (!projectId) {
    return toolError(
      "No explicit project target. Pass project_id (use list_projects to discover projects), or the issue_id of an issue the user can open.",
    );
  }
  const access = await getProjectAccess(ctx.userId, projectId);
  if (!access) {
    return toolError(
      "Project not found or not accessible. Pass the project's id (resolve it with list_projects) or its exact key or name.",
    );
  }
  // One capability gate for every project tool (MIN-693): the live role
  // decides, so a role change applies to the next tool call.
  if (!accessAllows(access, policy.capability)) {
    return capabilityDenied(toolName, policy.capability);
  }
  return handler(args, ctx, projectId, access);
}
