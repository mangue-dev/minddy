import "server-only";

import { imagesIn } from "@/lib/server/document-images";
import { readResultForReader } from "@/lib/server/mention-access";

import type { AuthInfo } from "@modelcontextprotocol/server";
import { getServiceClient } from "@/lib/supabase-service";
import {
  accessAllows,
  getProjectAccess,
  type ProjectAccess,
  type ProjectCapability,
} from "@/lib/server/project-access";
import { declaredProjectCapability, projectLimit } from "./tool-capabilities";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import {
  locateIssueProject,
  resolveIssueRef as resolveIssueRefCore,
  resolveObjectiveRef as resolveObjectiveRefCore,
  type ResolvedIssueRef,
} from "@/lib/server/issue-reads";

/**
 * Shared helpers of the MCP tools: ok/fail results (JSON in a text block,
 * stable English error codes with no i18n, like the public API), the user
 * from AuthInfo, the rate limit, and the project and issue guards. Every
 * query that follows is pinned with `.eq("project_id")`, the equivalent of
 * Numo's assertIssueInProject, since there is no RLS session here.
 */

export interface ToolResult {
  [x: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

/** Compact JSON: indentation is whitespace every model pays for and none reads. */
export function ok(payload: unknown): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(payload) }] };
}

/**
 * A tool reply as `userId` may read it (MIN-734): every typed mention in its
 * text gets the target's current label, or the neutral one when the target
 * is not theirs to see, or belongs to another project than the one a limited
 * connection reaches. JSON replies are rewritten value by value, so a
 * label's escaping inside a JSON string never confuses the rewrite.
 */
export async function mentionsForReader(result: ToolResult, userId: string, limit: string | null = null): Promise<ToolResult> {
  const content = (result as { content?: unknown }).content;
  if (!Array.isArray(content) || !content.some((item) =>
    item?.type === "text" && typeof item.text === "string" && (item.text.includes("](mention:") || item.text.includes("[@")))) {
    return result;
  }
  const next = await Promise.all(content.map(async (item) => {
    if (item?.type !== "text" || typeof item.text !== "string" || !(item.text.includes("](mention:") || item.text.includes("[@"))) return item;
    try {
      const parsed = JSON.parse(item.text);
      return { ...item, text: JSON.stringify(await readResultForReader(userId, parsed, undefined, limit)) };
    } catch {
      return { ...item, text: await readResultForReader(userId, item.text, undefined, limit) };
    }
  }));
  return { ...result, content: next } as ToolResult;
}

/**
 * A read whose text can show images (MIN-728): the payload plus `images`,
 * each image's src and alt text, to open with minddy_get_image. Omitted when
 * the text shows none.
 */
export function okWithImages(payload: Record<string, unknown>): ToolResult {
  const images = imagesIn(payload);
  return ok(images.length > 0 ? { ...payload, images, read_images_with: "minddy_get_image" } : payload);
}

export function fail(code: string, message: string): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify({ error: { code, message } }) }],
    isError: true,
  };
}

/** Context the SDK passes to tool callbacks; only authInfo is read. */
export interface ToolExtra {
  http?: { authInfo?: AuthInfo };
}

export function getUserId(extra: ToolExtra): string | null {
  const userId = extra.http?.authInfo?.extra?.userId;
  return typeof userId === "string" ? userId : null;
}

/**
 * The caller's own computer, when minddy started the agent there (MIN-1292):
 * null for any other MCP client, and for a teammate's agent on a shared runner.
 */
export function machineIdOf(extra: ToolExtra): string | null {
  const machineId = extra.http?.authInfo?.extra?.machineId;
  return typeof machineId === "string" && machineId ? machineId : null;
}

const RATE_LIMIT = { limit: 120, windowMs: 60_000 };

/** Auth and rate limit, called at the top of each tool. keyId is the acting
 API key: writes record it as the actor (the timeline shows "key name (mcp)",
 not the user). */
export function requireUser(
  extra: ToolExtra
): { userId: string; keyId: string | null } | { error: ToolResult } {
  const userId = getUserId(extra);
  if (!userId) return { error: fail("unauthorized", "Missing or invalid API key.") };
  const rawKeyId = extra.http?.authInfo?.extra?.keyId;
  const keyId = typeof rawKeyId === "string" ? rawKeyId : null;
  const rate = checkSessionRateLimit(userId, "mcp", RATE_LIMIT);
  if (!rate.allowed) {
    return {
      error: fail(
        "rate_limited",
        `Rate limit exceeded. Retry in ${rate.retryAfter}s.`
      ),
    };
  }
  return { userId, keyId };
}

const CAPABILITY_DENIED: Record<Exclude<ProjectCapability, "read">, string> = {
  comment:
    "Your role in this project is read-only: you cannot comment. Ask the project owner for comment access.",
  write:
    "Your role in this project is read-only (Reader): this tool needs Member access. Ask the project owner to change your role.",
  admin: "Only the project owner can use this tool.",
};

/**
 * Resolves a project and enforces the capability the running tool declared
 * in `MCP_TOOL_CAPABILITIES` (MIN-693). The access is re-read on every call,
 * so a role change applies to the next call without revoking tokens.
 */
export async function resolveProject(
  userId: string,
  projectId: unknown,
  capability: ProjectCapability = declaredProjectCapability()
): Promise<{ access: ProjectAccess } | { error: ToolResult }> {
  if (typeof projectId !== "string" || !projectId) {
    return {
      error: fail(
        "invalid_params",
        "project_id is required. Use minddy_list_projects to discover project ids."
      ),
    };
  }
  // A connection limited to one project (MIN-1215) finds no other.
  const limit = projectLimit();
  const access = limit !== null && projectId !== limit ? null : await getProjectAccess(userId, projectId);
  if (!access) {
    return {
      error: fail(
        "project_not_found",
        "Project not found or not accessible with this key."
      ),
    };
  }
  // Nor administers it: a token handed to an agent on a shared machine never
  // changes who gets in, nor what runs without its person (MIN-1275).
  if (limit !== null && capability === "admin") {
    return { error: fail("forbidden", "This connection reaches one project without its administration tools.") };
  }
  if (!accessAllows(access, capability)) {
    return {
      error: fail(
        "forbidden",
        CAPABILITY_DENIED[capability as Exclude<ProjectCapability, "read">]
      ),
    };
  }
  return { access };
}

/** Auth, rate limit and project access for project-scoped tools, shared by
 every tool module so that none can forget the rate limit. */
export async function requireProject(
  extra: ToolExtra,
  projectId: unknown,
  capability: ProjectCapability = declaredProjectCapability()
): Promise<
  | { userId: string; keyId: string | null; access: ProjectAccess }
  | { error: ToolResult }
> {
  const auth = requireUser(extra);
  if ("error" in auth) return auth;
  const project = await resolveProject(auth.userId, projectId, capability);
  if ("error" in project) return project;
  return { userId: auth.userId, keyId: auth.keyId, access: project.access };
}

/** MCP annotations, the same for all tools on the surface. */
export const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;
export const WRITE = {
  readOnlyHint: false,
  destructiveHint: false,
  openWorldHint: false,
} as const;
export const WRITE_IDEMPOTENT = { ...WRITE, idempotentHint: true } as const;

/**
 * Resolves an issue reference (UUID, identifier "MIND-42" or bare number) to
 * its id, pinned to the project. The shared resolver
 * (`lib/server/issue-reads.ts`, also used by Numo) does the work; this only
 * renders its errors as MCP codes.
 */
export async function resolveIssueRef(
  access: ProjectAccess,
  ref: unknown
): Promise<{ issue: ResolvedIssueRef } | { error: ToolResult }> {
  const project = access.project;
  const resolved = await resolveIssueRefCore(
    getServiceClient(),
    { projectId: project.id, projectKey: project.key },
    ref
  );
  if ("error" in resolved) {
    return { error: fail(resolved.code, resolved.error) };
  }
  return { issue: resolved.issue };
}

/**
 * The project a tool acts in when its issue references may carry it
 * (MIN-952). An explicit `project_id` keeps its historical behavior: the
 * references then resolve in that project, and one from another project is
 * refused as not found there. Without it, the first reference that names a
 * project (a UUID or a KEY-N identifier) decides, and the project goes
 * through the same access and role check as an explicit id. A project the
 * caller cannot open answers like a missing issue.
 */
export async function requireProjectForIssues(
  extra: ToolExtra,
  projectId: unknown,
  refs: readonly unknown[],
  capability: ProjectCapability = declaredProjectCapability(),
): Promise<
  | { userId: string; keyId: string | null; access: ProjectAccess }
  | { error: ToolResult }
> {
  if (typeof projectId === "string" && projectId) {
    return requireProject(extra, projectId, capability);
  }
  const auth = requireUser(extra);
  if ("error" in auth) return auth;
  const located = await locateIssuesProject(auth.userId, refs);
  if ("error" in located) return located;
  const project = await resolveProject(auth.userId, located.projectId, capability);
  if ("error" in project) {
    return isProjectNotFound(project.error)
      ? { error: fail("issue_not_found", "Issue not found in any project you can access.") }
      : project;
  }
  return { userId: auth.userId, keyId: auth.keyId, access: project.access };
}

/**
 * One issue and the project it lives in: `requireProject` then
 * `resolveIssueRef`, with `project_id` optional whenever the reference
 * carries its project (MIN-952).
 */
export async function requireIssueScope(
  extra: ToolExtra,
  args: { project_id?: unknown; issue: unknown },
  capability: ProjectCapability = declaredProjectCapability(),
): Promise<
  | { userId: string; keyId: string | null; access: ProjectAccess; issue: ResolvedIssueRef }
  | { error: ToolResult }
> {
  const scope = await requireProjectForIssues(extra, args.project_id, [args.issue], capability);
  if ("error" in scope) return scope;
  const ref = await resolveIssueRef(scope.access, args.issue);
  if ("error" in ref) return ref;
  return { ...scope, issue: ref.issue };
}

/**
 * The project of a single issue reference, for tools whose issues may come
 * from several projects (the cycle tools): each reference is located, and its
 * project's access checked, on its own.
 */
export async function resolveIssueAnywhere(
  userId: string,
  projectId: unknown,
  ref: unknown,
  capability: ProjectCapability = declaredProjectCapability(),
): Promise<{ access: ProjectAccess; issue: ResolvedIssueRef } | { error: ToolResult }> {
  let id = typeof projectId === "string" && projectId ? projectId : null;
  if (!id) {
    const located = await locateIssuesProject(userId, [ref]);
    if ("error" in located) return located;
    id = located.projectId;
  }
  const project = await resolveProject(userId, id, capability);
  if ("error" in project) {
    return !projectId && isProjectNotFound(project.error)
      ? { error: fail("issue_not_found", "Issue not found in any project you can access.") }
      : project;
  }
  const resolved = await resolveIssueRef(project.access, ref);
  if ("error" in resolved) return resolved;
  return { access: project.access, issue: resolved.issue };
}

/** The first reference that names a project decides; a bare number names none. */
async function locateIssuesProject(
  userId: string,
  refs: readonly unknown[],
): Promise<{ projectId: string } | { error: ToolResult }> {
  const naming = refs.find((ref) => typeof ref === "string" && !/^\s*\d+\s*$/.test(ref));
  const located = await locateIssueProject(getServiceClient(), userId, naming ?? refs[0], projectLimit());
  if ("projectId" in located) return located;
  return {
    error: located.candidates
      ? failWith(located.code, located.error, { candidates: located.candidates })
      : fail(located.code, located.error),
  };
}

/** Whether a project lookup failed because the project is not the caller's to open. */
function isProjectNotFound(result: ToolResult): boolean {
  try {
    return JSON.parse(result.content[0]?.text ?? "{}")?.error?.code === "project_not_found";
  } catch {
    return false;
  }
}

/** A failure that carries data the caller acts on, such as candidate projects. */
export function failWith(code: string, message: string, details: Record<string, unknown>): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify({ error: { code, message, ...details } }) }],
    isError: true,
  };
}

interface ResolvedObjective {
  id: string;
  name: string;
  status: string;
  lead_user_id: string | null;
}

/**
 * Resolves an objective reference — UUID, or "obj:<name>" for an exact name —
 * to its id, pinned to the project (MIN-513). Same wrapper pattern as
 * resolveIssueRef: renders the shared resolver's error into MCP codes.
 */
export async function resolveObjectiveRef(
  access: ProjectAccess,
  ref: unknown
): Promise<{ objective: ResolvedObjective } | { error: ToolResult }> {
  const resolved = await resolveObjectiveRefCore(
    getServiceClient(),
    { projectId: access.project.id },
    ref
  );
  if ("error" in resolved) {
    return { error: fail(resolved.code, resolved.error) };
  }
  return { objective: resolved.objective };
}
