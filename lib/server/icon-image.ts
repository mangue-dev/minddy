import "server-only";

import { readDocumentImage, resolveDocumentImage } from "@/lib/server/document-images";
import { compressIconFile } from "@/lib/server/project-icon";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * An image stored in minddy, read as an icon an agent sets on a page or a
 * project: `src` must belong to `projectId`, or be `userId`'s own chat upload,
 * and the image is reduced to a WebP square. An outside address is `unknown`:
 * it is never fetched here.
 */
export async function readIconImage(
  src: string,
  { userId, projectId }: { userId: string; projectId: string },
): Promise<{ ok: true; webp: Buffer } | { ok: false; reason: "unknown" | "unavailable" | "unreadable" }> {
  const service = getServiceClient();
  const resolved = await resolveDocumentImage(service, src, { userId, projectId });
  if (!resolved.ok) return { ok: false, reason: resolved.reason === "unknown" ? "unknown" : "unavailable" };
  if (resolved.image.kind !== "stored") return { ok: false, reason: "unknown" };
  const read = await readDocumentImage(service, resolved.image);
  const webp = read?.mimeType.startsWith("image/") ? await compressIconFile(read.data).catch(() => null) : null;
  return webp ? { ok: true, webp } : { ok: false, reason: "unreadable" };
}
