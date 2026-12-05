import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { EncryptedRowCodec, type StoredRow } from "./encryption/row-codec";
import { getEncryptedStore } from "./encryption/registry";
import { isContentEncryptionEnabled } from "./encryption/content-config";
import { shouldProtectProjects } from "./project-content";

/**
 * The codec of Numo's notes (MIN-914). Title and body are model-written free
 * text, sealed under the project's key once project content encryption is
 * active. A personal note (MIN-982, a reminder without a project) is sealed
 * under its user's key once user content encryption is enabled, like the
 * reminder's instruction. Kept apart from `numo-notes.ts` so the inbox and
 * push readers do not import the writer, which imports the notification
 * insert path.
 */

export interface NumoNoteContent {
  title: string;
  body: string;
}

type Row = Record<string, unknown>;

function validContent(row: Row): boolean {
  return typeof row.title === "string" && !!row.title.trim() &&
    typeof row.body === "string" && !!row.body.trim();
}

/** The project's key, or for a personal note the user's. */
function scope(row: Row) {
  if (typeof row.project_id === "string" && row.project_id) {
    return { kind: "project" as const, id: row.project_id };
  }
  if (row.project_id == null && typeof row.user_id === "string" && row.user_id) {
    return { kind: "user" as const, id: row.user_id };
  }
  throw new Error("Numo note owner is required");
}

/** Seal a complete note before its insert when its owner's content is protected. */
export async function encodeNumoNote(row: Row,
  options: { service?: SupabaseClient; force?: boolean } = {}): Promise<Row> {
  if (!validContent(row) || typeof row.id !== "string" || !row.id) {
    throw new Error("Incomplete Numo note");
  }
  const personal = scope(row).kind === "user";
  const protect = options.force ||
    (personal ? isContentEncryptionEnabled() : await shouldProtectProjects(options.service));
  if (!protect) return { ...row, encryption_version: 0, encrypted_content: null };
  return new EncryptedRowCodec(getEncryptedStore()).encode({
    ...row, encryption_version: 0, encrypted_content: null,
  } as StoredRow, { table: "numo_notes", scope: scope(row) });
}

/** The caller must have checked that `actorId` is the note's recipient. */
export async function decodeNumoNote(row: Row, actorId: string | null = null):
  Promise<NumoNoteContent> {
  if (row.encryption_version === 0 || row.encryption_version === undefined) {
    if (row.encrypted_content != null || !validContent(row)) {
      throw new Error("Invalid legacy Numo note");
    }
    return { title: row.title as string, body: row.body as string };
  }
  const decoded = await new EncryptedRowCodec(getEncryptedStore()).decode(
    row as StoredRow, { table: "numo_notes", scope: scope(row) },
    { actorId, reason: "repository_read" });
  if (!validContent(decoded)) throw new Error("Invalid protected Numo note");
  return { title: decoded.title as string, body: decoded.body as string };
}

const NOTE_COLUMNS =
  "id, project_id, user_id, title, body, encrypted_content, encryption_version";

/**
 * Read notes by id. With `recipientId`, only that user's notes come back: the
 * inbox reads its own. A note that fails to decode is left out, so the row
 * falls back to the generic sentence instead of breaking the inbox.
 */
export async function readNumoNotes(
  service: SupabaseClient,
  ids: readonly string[],
  recipientId: string | null,
): Promise<Map<string, NumoNoteContent> | null> {
  const unique = [...new Set(ids.filter(Boolean))];
  const notes = new Map<string, NumoNoteContent>();
  if (unique.length === 0) return notes;
  let query = service.from("numo_notes").select(NOTE_COLUMNS).in("id", unique);
  if (recipientId) query = query.eq("user_id", recipientId);
  const { data, error } = await query;
  if (error) return null;
  for (const row of (data ?? []) as Row[]) {
    try {
      notes.set(row.id as string, await decodeNumoNote(row,
        recipientId ?? (row.user_id as string)));
    } catch {
      console.error("[numo-notes] decode_failed");
    }
  }
  return notes;
}

export interface NumoTurnNote extends NumoNoteContent {
  turnId: string;
  createdAt: string;
}

/**
 * The notes some Numo turns sent to `recipientId`, oldest first (MIN-1068): a
 * routine occurrence reads what its earlier occurrences already told the
 * owner. A note that fails to decode is left out; `null` when the read fails.
 */
export async function readNumoNotesForTurns(
  service: SupabaseClient,
  turnIds: readonly string[],
  recipientId: string,
): Promise<NumoTurnNote[] | null> {
  const unique = [...new Set(turnIds.filter(Boolean))];
  if (unique.length === 0) return [];
  const { data, error } = await service.from("numo_notes")
    .select(`${NOTE_COLUMNS}, numo_turn_id, created_at`)
    .in("numo_turn_id", unique)
    .eq("user_id", recipientId)
    .order("created_at", { ascending: true });
  if (error) return null;
  const notes: NumoTurnNote[] = [];
  for (const row of (data ?? []) as Row[]) {
    try {
      notes.push({
        ...await decodeNumoNote(row, recipientId),
        turnId: row.numo_turn_id as string,
        createdAt: row.created_at as string,
      });
    } catch {
      console.error("[numo-notes] decode_failed");
    }
  }
  return notes;
}
