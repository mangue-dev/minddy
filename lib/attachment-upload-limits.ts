/** The hosting limit applies to the complete multipart request, in decimal bytes. */
export const MAX_ATTACHMENT_REQUEST_BYTES = 4_500_000;
/** Reserve room for the multipart boundary, scope, MIME type, and filename. */
export const MAX_SINGLE_REQUEST_UPLOAD_BYTES = MAX_ATTACHMENT_REQUEST_BYTES - 16 * 1024;
/**
 * A larger file is sent in parts of this size (MIN-1103), each one its own
 * request below the hosting limit, then assembled on the server.
 */
export const UPLOAD_PART_BYTES = 4 * 1024 * 1024;
/**
 * The largest file a person can attach, in bytes: the ceiling of the
 * encrypted attachment object codec, and of the descriptors already stored.
 */
export const MAX_ATTACHMENT_UPLOAD_BYTES = 20 * 1024 * 1024;
/** Upload limit displayed by all attachment composers, in megabytes. */
export const MAX_ATTACHMENT_UPLOAD_MB = 20;
/**
 * The largest file sent in parts: an account transfer file (100 MB, see
 * `lib/account-transfer.ts`). Each route bounds its own files below it.
 */
export const MAX_STAGED_UPLOAD_BYTES = 100 * 1024 * 1024;
/** The most parts one staged upload can have. */
export const MAX_UPLOAD_PARTS = Math.ceil(MAX_STAGED_UPLOAD_BYTES / UPLOAD_PART_BYTES);
/**
 * Files relayed to a code forge (pull request attachments) still travel in
 * one request, so they keep the single-request limit.
 */
export const MAX_FORGE_ATTACHMENT_UPLOAD_BYTES = MAX_SINGLE_REQUEST_UPLOAD_BYTES;
export const MAX_FORGE_ATTACHMENT_UPLOAD_MB = 4.5;

/** The reference a final upload request carries instead of the file's bytes. */
export interface StagedUploadReference {
  upload_id: string;
  parts: number;
  size: number;
  file_name: string;
  mime_type: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStagedUploadId(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** The number of parts a file of `size` bytes is sent in. */
export function uploadPartCount(size: number): number {
  return Math.max(1, Math.ceil(size / UPLOAD_PART_BYTES));
}

/**
 * Read the JSON reference a client sends, or null when it is malformed: the
 * part count must match the declared size, which stays within the limit.
 */
export function parseStagedUploadReference(raw: unknown): StagedUploadReference | null {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try { value = JSON.parse(raw); } catch { return null; }
  }
  if (!value || typeof value !== "object") return null;
  const ref = value as Record<string, unknown>;
  if (!isStagedUploadId(ref.upload_id) ||
      !Number.isSafeInteger(ref.size) || (ref.size as number) <= 0 ||
      (ref.size as number) > MAX_STAGED_UPLOAD_BYTES ||
      ref.parts !== uploadPartCount(ref.size as number) ||
      typeof ref.file_name !== "string" || !ref.file_name.trim() ||
      typeof ref.mime_type !== "string") {
    return null;
  }
  return {
    upload_id: ref.upload_id.toLowerCase(),
    parts: ref.parts as number,
    size: ref.size as number,
    file_name: ref.file_name.trim().slice(0, 200),
    mime_type: ref.mime_type.slice(0, 120),
  };
}
