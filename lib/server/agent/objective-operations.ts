import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { addCommentToObjective } from "@/lib/server/add-comment";
import { decodeAttachmentRow } from "@/lib/server/attachment-content";
import { materializePendingDescription } from "@/lib/server/description-collaboration";
import { objectiveStore } from "@/lib/server/objective-store";
import { resourceSummary } from "@/lib/server/resource-select";
import { patchObjectiveDescription, updateObjective } from "@/lib/server/objectives";
import type { TextPassageEdit } from "@/lib/server/text-edit";

/**
 * The write of an objective by an agent (MIN-1116), shared by Numo's
 * `update_objective` and the MCP's `minddy_update_objective`. A patch of the
 * description (passage edits, an appended block) starts from the text people
 * see and is refused when the objective changed meanwhile.
 */
type UpdateObjectiveResult = Awaited<ReturnType<typeof updateObjective>>;

export type AgentObjectiveUpdateOutcome =
  | { ok: true; objective: Extract<UpdateObjectiveResult, { ok: true }>["objective"] }
  | { ok: false; reason: "descriptionConflict" }
  | { ok: false; reason: "notFound" }
  | { ok: false; reason: "edit"; code: string; message: string }
  | { ok: false; reason: "core"; failure: Extract<UpdateObjectiveResult, { ok: false }> };

export async function updateObjectiveForAgent(opts: {
  /** Reads the objective: the user's own client for Numo, the service client for the MCP. */
  client: SupabaseClient;
  projectId: string;
  objectiveId: string;
  actorId: string;
  /** The fields to write, `description` included when it is replaced whole. */
  input: Record<string, unknown>;
  /** Passage edits of the description, or null when there are none. */
  descriptionEdits: readonly TextPassageEdit[] | null;
  descriptionAppend?: string;
  /** The tool names the edit messages point to on this surface. */
  tools: { read: string; replaceWhole: string };
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<AgentObjectiveUpdateOutcome> {
  const patches = Boolean(opts.descriptionEdits || opts.descriptionAppend);
  if (patches && opts.input.description !== undefined) {
    return { ok: false, reason: "descriptionConflict" };
  }
  const input = { ...opts.input };
  // Edits match the text people see: fold pending live typing in first.
  if (patches) {
    await materializePendingDescription("objective", opts.objectiveId, opts.projectId);
  }
  // The description is only read (and decrypted) when it is patched.
  const { data: obj } = await objectiveStore(opts.client)
    .select(patches ? "id, description, updated_at" : "id")
    .is("deleted_at", null)
    .eq("id", opts.objectiveId)
    .eq("project_id", opts.projectId)
    .maybeSingle();
  if (!obj) return { ok: false, reason: "notFound" };
  if (patches) {
    const edit = patchObjectiveDescription(
      (obj.description as string | null) ?? "",
      { edits: opts.descriptionEdits ?? [], append: opts.descriptionAppend },
      opts.tools,
    );
    if (!edit.ok) return { ok: false, reason: "edit", code: edit.code, message: edit.message };
    input.description = edit.content;
  }
  const result = await updateObjective({
    objectiveId: opts.objectiveId,
    actorId: opts.actorId,
    input,
    expectedUpdatedAt: patches ? (obj.updated_at as string) : null,
    viaAssistant: opts.viaAssistant,
    mcpKeyId: opts.mcpKeyId,
  });
  return result.ok ? { ok: true, objective: result.objective } : { ok: false, reason: "core", failure: result };
}

type AddObjectiveCommentResult = Awaited<ReturnType<typeof addCommentToObjective>>;

export type AgentObjectiveCommentOutcome =
  | { ok: true; comment: Extract<AddObjectiveCommentResult, { ok: true }>["comment"] }
  | { ok: false; reason: "notFound" }
  | { ok: false; reason: "core"; failure: Extract<AddObjectiveCommentResult, { ok: false }> };

/**
 * Posts a comment on an objective of THIS project. The core checks access to
 * the objective's own project, not that it is the one the call was authorized
 * in: without this pin, an objective of another accessible project would pass.
 */
export async function addObjectiveCommentForAgent(opts: {
  /** Reads the objective: the user's own client for Numo, the service client for the MCP. */
  client: SupabaseClient;
  projectId: string;
  objectiveId: string;
  actorId: string;
  body: string;
  viaAssistant?: boolean;
  mcpKeyId?: string | null;
}): Promise<AgentObjectiveCommentOutcome> {
  const { data: objective } = await objectiveStore(opts.client)
    .select("id")
    .is("deleted_at", null)
    .eq("id", opts.objectiveId)
    .eq("project_id", opts.projectId)
    .maybeSingle();
  if (!objective) return { ok: false, reason: "notFound" };
  const result = await addCommentToObjective({
    objectiveId: opts.objectiveId,
    actorId: opts.actorId,
    body: opts.body,
    viaAssistant: opts.viaAssistant,
    mcpKeyId: opts.mcpKeyId,
  });
  return result.ok ? { ok: true, comment: result.comment } : { ok: false, reason: "core", failure: result };
}

/**
 * The query for the resources of every objective of the project: metadata only
 * (a file's bytes come from the resource itself). An objective's own resource
 * has no `comment_id`; the thread's attachments belong to the message. Run it
 * with the caller's client: under the user's RLS (Numo) a trashed page comes
 * back as `page: null` and its pill stays inert.
 */
export function selectObjectiveResourceRows(client: SupabaseClient, projectId: string) {
  return client
    .from("attachments")
    .select(
      "id, objective_id, kind, url, page_id, file_name, mime_type, size_bytes, page:pages(id, project_id, title, encrypted_content, encryption_version)",
    )
    .eq("project_id", projectId)
    .not("objective_id", "is", null)
    .is("comment_id", null)
    .order("created_at", { ascending: true });
}

/** Decodes the rows of {@link selectObjectiveResourceRows} and groups their summaries by objective. */
export async function groupObjectiveResources(
  rows: readonly (Parameters<typeof resourceSummary>[0] & Record<string, unknown>)[] | null,
  projectId: string,
  actorId: string,
): Promise<Map<string, Record<string, unknown>[]>> {
  const byObjective = new Map<string, Record<string, unknown>[]>();
  for (const stored of rows ?? []) {
    const row = await decodeAttachmentRow("attachments", stored, actorId, projectId);
    const id = row.objective_id as string;
    const list = byObjective.get(id) ?? [];
    list.push(resourceSummary(row));
    byObjective.set(id, list);
  }
  return byObjective;
}
