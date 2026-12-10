import "server-only";

/** The longest a forge file or image read may take (MIN-1106). */
export const FORGE_FILE_TIMEOUT_MS = 10_000;
/** The largest file a diff or comment image preview reads. */
export const MAX_FORGE_FILE_BYTES = 10 * 1024 * 1024;

/**
 * A response body read up to `maxBytes`, or null past it. A declared length
 * over the cap stops before the first byte; otherwise the read stops as soon
 * as the count passes it, so a large body is never held whole (MIN-1106).
 */
export async function readBoundedBytes(response: Response, maxBytes: number): Promise<ArrayBuffer | null> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel().catch(() => {});
    return null;
  }
  if (!response.body) return new ArrayBuffer(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}
