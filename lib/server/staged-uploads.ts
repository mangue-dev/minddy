import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MAX_UPLOAD_PARTS,
  UPLOAD_PART_BYTES,
  isStagedUploadId,
  parseStagedUploadReference,
  type StagedUploadReference,
} from "@/lib/attachment-upload-limits";
import { downloadAttachment, removeStorageObjects,
  uploadPrivateAttachmentObject } from "@/lib/server/attachments";

/**
 * Staged uploads (MIN-1103): a file larger than one request is sent in parts.
 *
 * The hosting platform refuses a request body over 4.5 MB, and the bytes must
 * still go through the server, which encrypts them before they reach the
 * bucket. So the client sends each part to `/api/uploads/parts`, which stores
 * it encrypted under the uploader's own scope; the final request then names
 * the parts instead of carrying the file, and the server assembles them.
 *
 * The parts live under `chat/{userId}/uploads/{uploadId}/{index}`: only their
 * uploader can read them back, and only their uploader can finalize them, as
 * the path is rebuilt from the authenticated user. A finalized or refused
 * upload removes its parts; the nightly orphan sweep removes abandoned ones.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class StagedUploadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function stagedPartPath(userId: string, uploadId: string, index: number): string {
  if (!UUID_RE.test(userId) || !isStagedUploadId(uploadId) ||
      !Number.isSafeInteger(index) || index < 0 || index >= MAX_UPLOAD_PARTS) {
    throw new StagedUploadError("Invalid upload part", 400);
  }
  return `chat/${userId}/uploads/${uploadId.toLowerCase()}/${index}`;
}

/** Store one part, encrypted like any attachment object. */
export async function storeStagedPart(service: SupabaseClient, args: {
  userId: string; uploadId: string; index: number; bytes: Uint8Array;
}): Promise<void> {
  const path = stagedPartPath(args.userId, args.uploadId, args.index);
  if (args.bytes.byteLength === 0 || args.bytes.byteLength > UPLOAD_PART_BYTES) {
    throw new StagedUploadError("Invalid upload part size", 400);
  }
  // A retried part replaces the first attempt.
  await uploadPrivateAttachmentObject(service, path, args.bytes,
    "application/octet-stream", true);
}

function partPaths(userId: string, ref: StagedUploadReference): string[] {
  return Array.from({ length: ref.parts },
    (_, index) => stagedPartPath(userId, ref.upload_id, index));
}

/**
 * The file a staged upload carries, reassembled from its parts. Every part
 * but the last must be full, and the total must be the declared size: a
 * missing, short or extra byte refuses the whole file.
 */
export async function readStagedUpload(service: SupabaseClient, userId: string,
  ref: StagedUploadReference): Promise<Buffer> {
  const parts = await Promise.all(partPaths(userId, ref).map(async (path) => {
    try {
      return await downloadAttachment(service, path);
    } catch {
      return null;
    }
  }));
  const chunks: Buffer[] = [];
  for (const [index, part] of parts.entries()) {
    const expected = Math.min(UPLOAD_PART_BYTES, ref.size - index * UPLOAD_PART_BYTES);
    if (!part || part.byteLength !== expected) {
      throw new StagedUploadError("Incomplete upload", 400);
    }
    chunks.push(part);
  }
  return Buffer.concat(chunks, ref.size);
}

/**
 * Remove the parts of a staged upload; best effort, never throws. Every index
 * the parts route accepts goes, not only the declared ones: an extra part
 * would otherwise stay on the uploader's quota (MIN-1106).
 */
export async function discardStagedUpload(service: SupabaseClient, userId: string,
  ref: StagedUploadReference): Promise<void> {
  try {
    await removeStorageObjects(service, Array.from({ length: MAX_UPLOAD_PARTS },
      (_, index) => stagedPartPath(userId, ref.upload_id, index)));
  } catch {
    console.error("[uploads] staged_part_cleanup_failed");
  }
}

/** A file as a final upload route receives it, whichever way it was sent. */
export interface IncomingUpload {
  name: string;
  type: string;
  /** Declared size: the file's own, or the one the staged reference names. */
  size: number;
  /** Set when the bytes come from staged parts, to remove them afterwards. */
  staged: StagedUploadReference | null;
  /** The bytes; for a staged upload, reassembled from its parts. */
  read(): Promise<Buffer>;
}

/**
 * The file of a multipart request: its `file` field, or the `staged`
 * reference to parts the same user sent before. `maxBytes` bounds both on the
 * declared size, so a route can check access and quota before any byte is
 * read.
 */
export function incomingUpload(service: SupabaseClient, form: FormData,
  userId: string | null, maxBytes: number): IncomingUpload {
  const file = form.get("file");
  if (file instanceof File) {
    if (!Number.isSafeInteger(file.size) || file.size > maxBytes) {
      throw new StagedUploadError("File too large", 413);
    }
    return { name: file.name, type: file.type, size: file.size, staged: null,
      read: async () => Buffer.from(await file.arrayBuffer()) };
  }
  const raw = form.get("staged");
  if (raw == null) throw new StagedUploadError("Missing file", 400);
  const ref = parseStagedUploadReference(raw);
  if (!ref) throw new StagedUploadError("Invalid upload", 400);
  if (ref.size > maxBytes) throw new StagedUploadError("File too large", 413);
  // Parts belong to an account: a visitor without one cannot have staged any.
  if (!userId) throw new StagedUploadError("Invalid upload", 400);
  return { name: ref.file_name, type: ref.mime_type, size: ref.size, staged: ref,
    read: () => readStagedUpload(service, userId, ref) };
}
