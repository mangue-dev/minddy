import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The notes Numo sends on its own are rare by construction: each kind has a
 * cap over a window, counted in the database under a per-user lock
 * (`claim_numo_note`), so clearing a note from the inbox never gives its
 * place back.
 */
export type NumoNoteClaimKind = "urgent" | "awaited" | "budget";

/** Take one place of `kind`; false once `limit` were taken since `since`. */
export async function claimNumoNote(service: SupabaseClient, input: {
  userId: string;
  turnId?: string | null;
  kind: NumoNoteClaimKind;
  limit: number;
  since: Date;
}): Promise<boolean> {
  const { data, error } = await service.rpc("claim_numo_note", {
    p_user_id: input.userId,
    p_turn_id: input.turnId ?? null,
    p_kind: input.kind,
    p_limit: input.limit,
    p_since: input.since.toISOString(),
  });
  if (error) throw new Error(`Unable to count the ${input.kind} notes`);
  return data === true;
}

/** Give a place back: the note it was taken for could not be sent. */
export async function releaseNumoNote(service: SupabaseClient, input: {
  userId: string;
  kind: NumoNoteClaimKind;
  since: Date;
}): Promise<void> {
  const { error } = await service.from("numo_urgent_note_claims").delete()
    .eq("user_id", input.userId).eq("kind", input.kind).gte("created_at", input.since.toISOString());
  if (error) console.error("[numo-notes] claim_release_failed", { code: error.code });
}
