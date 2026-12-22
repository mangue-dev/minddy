import "server-only";
import { decodeProjectName } from "@/lib/server/project-content";
import type { ProjectAccess } from "@/lib/server/project-access";
import { resolveProjectRole } from "@/lib/project-roles";
import type { TextPassageEdit } from "@/lib/server/text-edit";
import { appendToPageForAgent, editPageTextForAgent, listPagesForAgent, addPageCommentForAgent, resolvePageThreadForAgent, readPageForAgent, searchPagesForAgent, updatePageForAgent, updateDatabaseForAgent, type PageToolResult } from "@/lib/server/page-tools";
import { listDatabaseViewsForAgent, updateDatabaseViewsForAgent } from "@/lib/server/database-view-tools";
import { READ_ONLY_PROJECT_MESSAGE, ROLE_ERROR_TEXTS } from "@/lib/server/agent/error-texts";
import type { ParsedPlan } from "@/lib/plan";
import type { ReadContext } from "@/lib/server/issue-reads";
import { hiddenProjectIdSet } from "@/lib/server/hidden-projects";
import type { ToolContext, ToolExecution } from "./context";

export function toolError(message: string): ToolExecution {
  return { result: { error: message }, success: false };
}

/** Any other core error key is relayed as is. */
export function roleErrorMessage(errorKey: string): string {
  return Object.hasOwn(ROLE_ERROR_TEXTS, errorKey)
    ? ROLE_ERROR_TEXTS[errorKey as keyof typeof ROLE_ERROR_TEXTS]
    : errorKey;
}

export function libError(r: {
  errorKey?: string;
  rawMessage?: string;
}): ToolExecution {
  return toolError(
    r.rawMessage ??
      (r.errorKey ? roleErrorMessage(r.errorKey) : undefined) ??
      "Request failed",
  );
}

/** Readable messages for the settings cores' errorKeys — the assistant does not
    run these through i18n, so it needs plain sentences to relay to the user. */
export const SETTINGS_ERROR_MESSAGES = {
  ownerOnly: "Only the project owner can change this.",
  readerCannotInvite: "Readers cannot invite people or manage invitations. The owner and members can.",
  projectNotFound: "Project not found or not accessible.",
  nameRequired: "A name is required.",
  invalidProjectKey: "The project key must be 2 to 5 letters (A–Z).",
  projectKeyAlreadyUsed:
    "That project key is already used by another of your projects.",
  noFieldsToUpdate: "No fields to update.",
  invalidAiLanguage:
    "Unknown working language: pass one of en, fr, es, de, it, pt, nl, pl, tr, ru, ar, ja, ko, zh, or null.",
  invalidEmail: "That email address is invalid.",
  alreadyOwner: "That person is the project owner.",
  alreadyMember: "That person is already a member of the project.",
  invitationAlreadyPending:
    "There is already a pending invitation for that email.",
  invitationDailyLimit:
    "This account has sent its invitations for today. Relay this meaning in the user's language: try again tomorrow.",
  memberLimitReached:
    "This project has reached the number of guests the owner's plan allows (members plus pending invitations). Relay this meaning in the user's language.",
  cannotRemoveOwner: "The project owner cannot be removed.",
  cannotChangeOwner: "The project owner's role cannot change.",
  invalidRole: "The role must be 'member' or 'reader'.",
  memberNotFound: "That person is not a member of this project.",
  invitationNotFound: "That invitation is not pending in this project.",
  invalidColor: "That color is invalid (use a hex color like #7c5cff).",
  categoryNotFound: "Category not found in this project.",
  integrationNameRequired: "An integration name is required.",
  integrationNotFound: "Integration not found.",
  boardNotFound:
    "This project has no feedback board yet — pass enabled: true to create it.",
  webhookInvalidUrl:
    "The webhook URL is invalid: it must be an http(s) URL, and it must point " +
    "at a publicly reachable host (localhost and private addresses are refused).",
  webhookHumanOnly:
    "Choosing where a webhook delivers is the owner's own gesture: it is done " +
    "in Settings → Integrations, not by an assistant. Relay this meaning in the user's language. You " +
    "can still turn the webhook off, or change the events and scope of the " +
    "destination already in place.",
  webhookInvalidConfig: "The webhook events or scope are invalid.",
  projectAutomationsRetired: "Project automations were replaced by routines. Configure a routine instead.",
  smartAssignNotAllowed:
    "Automatic assignment (Smart Fill) is not included in the owner's plan, so it cannot be turned on. Relay this meaning in the user's language.",
  webhookIssuesOnly:
    "That is a 'feedback' key: it creates no issue, so it has no webhook. Only an 'issues' key can have one.",
  invalidRequest: "The request is not valid for this project. Check the arguments and the current state before trying again.",
  objectiveNotFound: "Objective not found in this project.",
  invalidSmartAssignFromStatus:
    "Unknown start status for automatic assignment: pass backlog or todo.",
  invalidSmartTriageMode: "Unknown Smart triage mode: the only mode is 'rules'.",
  localInstanceCannotInvite:
    "This minddy instance runs on this computer only: nobody else can open it, so nobody can be invited. Relay this meaning in the user's language.",
  collaboratorNotFound:
    "No collaborator matches that person. Use the email address instead, and do not guess whether the account exists.",
  transferTargetNotMember: "The new owner must already be a member of the project.",
  transferKeyConflict:
    "The new owner already has a project with the same key, so ownership cannot move. Rename one of the keys first.",
  transferStorageQuota: "The new owner's storage plan cannot hold this project's files.",
  readOnlyProject: READ_ONLY_PROJECT_MESSAGE,
  databaseError: "A database error occurred.",
} satisfies Record<string, string>;

/** A settings core that returns a key missing from the table fails the type check. */
export function settingsError(
  errorKey: keyof typeof SETTINGS_ERROR_MESSAGES,
): ToolExecution {
  return toolError(SETTINGS_ERROR_MESSAGES[errorKey]);
}

/** Read context for the shared lib/server/issue-reads.ts helpers — Numo reads
    through the user's RLS client (tenant isolation for free). */
export function readCtx(
  ctx: ToolContext,
  projectId: string,
  access: ProjectAccess,
): ReadContext {
  return {
    db: ctx.supabase,
    service: ctx.service,
    actorId: ctx.userId,
    projectId,
    projectKey: access.project.key,
  };
}

// ── Issue text (append_to_plan / update_plan_tasks / edit_issue_text) ──
// All three are surgical by construction: they read the text that is stored
// RIGHT NOW and give back that same markdown with something added, one marker
// flipped, or one passage rewritten. Nothing the model didn't touch can be lost
// on the way — which a full `update_issues { plan }` rewrite cannot promise.

/** Task labels are elided here: the list exists to give the model an INDEX to
 *  address, and the plan markdown right beside it already carries the full text
 *  — spending the get_issue result budget on it twice would truncate the reply
 *  mid-array (see getToolResultCharLimit). */
export const PLAN_TASK_TEXT_MAX = 120;

export const planTaskList = (parsed: ParsedPlan) =>
  parsed.tasks.map((t) => ({
    task_index: t.index,
    state: t.state,
    text:
      t.text.length > PLAN_TASK_TEXT_MAX
        ? `${t.text.slice(0, PLAN_TASK_TEXT_MAX)}…`
        : t.text,
    ...(t.question ? { question: true } : {}),
  }));

/** Projects the user hid from their own lists (MIN-692). Numo leaves them out
    of its default reads (MIN-1016); a failed read is an error, never "none". */
export async function readHiddenProjects(ctx: ToolContext): Promise<
  { hidden: Set<string>; error: null } | { hidden: null; error: string }
> {
  try {
    return { hidden: await hiddenProjectIdSet(ctx.service, ctx.userId), error: null };
  } catch {
    return { hidden: null, error: "Unable to read the user's hidden projects." };
  }
}

/** Service-safe projection of projects the current actor can still access.
    Hidden projects are left out unless `includeHidden`, and flagged then. */
export async function accessibleProjects(ctx: ToolContext, options: { includeHidden?: boolean } = {}): Promise<{
  projects: Array<{
    id: string;
    name: string;
    key: string;
    owner_id: string;
    role: ReturnType<typeof resolveProjectRole>;
    hidden: boolean;
  }>;
  error: string | null;
}> {
  const hiddenRead = await readHiddenProjects(ctx);
  if (hiddenRead.error !== null) return { projects: [], error: hiddenRead.error };
  const hidden = hiddenRead.hidden;
  const [{ data: owned, error: ownedError }, { data: memberships, error: membershipError }] =
    await Promise.all([
      ctx.service
        .from("projects")
        .select("id")
        .eq("owner_id", ctx.userId)
        .is("deleted_at", null),
      ctx.service
        .from("project_members")
        .select("project_id, role")
        .eq("user_id", ctx.userId),
    ]);
  if (ownedError || membershipError) {
    return { projects: [], error: ownedError?.message ?? membershipError?.message ?? "" };
  }
  const ids = new Set<string>([
    ...((owned ?? []) as Array<{ id: string }>).map((project) => project.id),
    ...((memberships ?? []) as Array<{ project_id: string }>).map((membership) => membership.project_id),
  ]);
  if (!options.includeHidden) for (const id of hidden) ids.delete(id);
  if (ids.size === 0) return { projects: [], error: null };
  const memberRoles = new Map(
    ((memberships ?? []) as Array<{ project_id: string; role: unknown }>)
      .map((membership) => [membership.project_id, membership.role]),
  );
  const { data: projects, error } = await ctx.service
    .from("projects")
    .select("id, name, key, owner_id, encrypted_content, encryption_version")
    .in("id", [...ids])
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  return {
    projects: await Promise.all((projects ?? []).map(async (project) => ({
      id: project.id, name: await decodeProjectName(project, ctx.userId),
      key: project.key, owner_id: project.owner_id,
      role: resolveProjectRole(ctx.userId, project.owner_id, memberRoles.get(project.id)),
      hidden: hidden.has(project.id),
    }))),
    error: error?.message ?? null,
  };
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A UUID argument, trimmed and lowercased, or null. */
export function uuidArg(value: unknown): string | null {
  return typeof value === "string" && UUID_PATTERN.test(value.trim())
    ? value.trim().toLowerCase()
    : null;
}

/**
 * PAGE gestures on the Numo side (MIN-273; search from MIN-276).
 *
 * None of the logic is here: the kernel (`lib/server/page-tools.ts`) is that
 * of the MCP and the code agent, markdown projection included. What this
 * function does, and which is not nothing: it names the tools OF THIS SURFACE in
 * refusals (`get_page`, not `minddy_get_page`), otherwise a model which follows the
 * advice of an error message burns a turn on an "Unknown tool .
 */
export type PageToolName =
  | "list_pages"
  | "search_pages"
  | "get_page"
  | "update_page_database"
  | "list_page_database_views"
  | "update_page_database_views"
  | "update_page"
  | "append_to_page"
  | "edit_page_text"
  | "add_page_comment"
  | "resolve_page_thread";

export async function executePageTool(
  toolName: PageToolName,
  args: Record<string, unknown>,
  ctx: ToolContext,
  projectId: string,
): Promise<ToolExecution> {
  const actorId = ctx.userId;
  const pageId = typeof args.page_id === "string" ? args.page_id : "";
  const str = (value: unknown): string | undefined =>
    typeof value === "string" ? value : undefined;

  const render = <T>(result: PageToolResult<T>): ToolExecution =>
    result.ok
      ? { result: result.data, success: true }
      : toolError(result.message);

  if (toolName === "list_pages") {
    const result = await listPagesForAgent({ projectId, actorId });
    return result.ok
      ? {
          result: { count: result.data.pages.length, pages: result.data.pages },
          success: true,
        }
      : toolError(result.message);
  }

  if (toolName === "search_pages") {
    const result = await searchPagesForAgent({
      projectId,
      actorId,
      query: str(args.query) ?? "",
      limit: typeof args.limit === "number" ? args.limit : undefined,
    });
    return result.ok
      ? {
          result: {
            query: result.data.query,
            count: result.data.pages.length,
            pages: result.data.pages,
          },
          success: true,
        }
      : toolError(result.message);
  }

  if (!pageId)
    return toolError("page_id is required (use list_pages to find it).");

  switch (toolName) {
    case "get_page":
      return render(await readPageForAgent({ pageId, projectId, actorId }));
    case "update_page_database":
      return render(await updateDatabaseForAgent({ projectId, pageId, actorId, input: args }));
    case "list_page_database_views":
      return render(await listDatabaseViewsForAgent({ projectId, pageId, actorId }));
    case "update_page_database_views":
      return render(await updateDatabaseViewsForAgent({ projectId, pageId, actorId, input: args,
        locale: ctx.locale }));
    case "update_page":
      return render(
        await updatePageForAgent({
          pageId,
          projectId,
          actorId,
          title: str(args.title),
          icon: "icon" in args ? (str(args.icon) ?? null) : undefined,
          markdown: str(args.markdown),
          version: typeof args.version === "number" ? args.version : undefined,
          parentPageId: "parent_page_id" in args
            ? (str(args.parent_page_id) ?? null)
            : undefined,
        }),
      );
    case "append_to_page":
      return render(
        await appendToPageForAgent({
          pageId,
          projectId,
          actorId,
          markdown: str(args.markdown) ?? "",
        }),
      );
    case "edit_page_text":
      return render(
        await editPageTextForAgent({
          pageId,
          projectId,
          actorId,
          edits: numoTextEdits(args),
          tools: { read: "get_page", replaceWhole: "update_page { markdown }" },
        }),
      );
    case "add_page_comment":
      // Signed Numo (via_assistant), like a comment on an issue: the thread
      // names the agent that wrote, not the account that asked.
      return render(
        await addPageCommentForAgent({
          pageId,
          projectId,
          actorId,
          body: str(args.body) ?? "",
          blockId: str(args.block_id) ?? null,
          parentCommentId: str(args.parent_comment_id) ?? null,
          viaAssistant: true,
        }),
      );
    case "resolve_page_thread": {
      const threadId = str(args.thread_id);
      if (!threadId)
        return toolError("thread_id is required (read the threads with get_page).");
      return render(
        await resolvePageThreadForAgent({
          pageId,
          projectId,
          actorId,
          threadId,
          resolved: typeof args.resolved === "boolean" ? args.resolved : true,
        }),
      );
    }
    default: {
      const unknownTool: never = toolName;
      return toolError(`Unknown page tool: ${unknownTool}`);
    }
  }
}

/**
 * The replacements of edit_issue_text / edit_page_text: old_string →
 * new_string, then those of `edits`. Malformed entries become empty strings,
 * which the edit engine refuses with its usual message.
 */
export function numoTextEdits(args: Record<string, unknown>): TextPassageEdit[] {
  return numoTextEditList([args, ...(Array.isArray(args.edits) ? args.edits : [])]);
}

/** A model-supplied list of { old_string, new_string, replace_all } entries. */
export function numoTextEditList(list: unknown): TextPassageEdit[] {
  if (!Array.isArray(list)) return [];
  return list.map((entry) => {
    const value =
      entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    return {
      oldString: typeof value.old_string === "string" ? value.old_string : "",
      newString: typeof value.new_string === "string" ? value.new_string : "",
      replaceAll: value.replace_all === true,
    };
  });
}
