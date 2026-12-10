import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { materializePendingDescription } from "@/lib/server/description-collaboration";
import { objectiveStore } from "@/lib/server/objective-store";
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
