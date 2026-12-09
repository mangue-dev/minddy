"use client";

import { createUuid } from "@/lib/create-uuid";
import {
  MAX_SINGLE_REQUEST_UPLOAD_BYTES,
  UPLOAD_PART_BYTES,
  uploadPartCount,
  type StagedUploadReference,
} from "@/lib/attachment-upload-limits";

/** Whether a file is too large for one request and must be sent in parts. */
export function needsStagedUpload(size: number): boolean {
  return size > MAX_SINGLE_REQUEST_UPLOAD_BYTES;
}

/** A refusal of the server while sending a part, with its message if any. */
export class StagedUploadRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Send a file in parts to `/api/uploads/parts` (MIN-1103) and return the
 * reference the final upload request carries in its `staged` field instead
 * of the file. Parts go one after the other, so a file is never held twice
 * in memory; `onProgress` receives the share of bytes sent.
 */
export async function stageUpload(
  file: Blob,
  fileName: string,
  {
    onProgress,
    signal,
  }: { onProgress?: (ratio: number) => void; signal?: AbortSignal } = {}
): Promise<StagedUploadReference> {
  const uploadId = createUuid();
  const parts = uploadPartCount(file.size);
  for (let index = 0; index < parts; index++) {
    signal?.throwIfAborted();
    const start = index * UPLOAD_PART_BYTES;
    const form = new FormData();
    form.set("upload_id", uploadId);
    form.set("index", String(index));
    form.set("part", file.slice(start, Math.min(start + UPLOAD_PART_BYTES, file.size)), "part");
    const response = await fetch("/api/uploads/parts", { method: "POST", body: form, signal });
    if (!response.ok) {
      const refusal = await response.json().catch(() => null) as { error?: string } | null;
      throw new StagedUploadRequestError(refusal?.error ?? "", response.status);
    }
    onProgress?.(Math.min(1, (start + UPLOAD_PART_BYTES) / file.size));
  }
  return {
    upload_id: uploadId,
    parts,
    size: file.size,
    file_name: fileName,
    mime_type: file.type || "application/octet-stream",
  };
}
