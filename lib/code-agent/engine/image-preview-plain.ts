import { readFile, stat } from "node:fs/promises";

import { CODE_IMAGE_PREVIEW_MAX_CHARS, imageMimeOfPath } from "@/lib/code-agent/images";
import type { CodeImagePreview } from "./session-manager";

/**
 * The previews of the images a code agent reads or names, where no image
 * decoder is at hand (MIN-1212): the runner keeps an image as it is when it
 * is small enough to travel in the conversation's events, and leaves out the
 * preview of a larger one. The desktop app scales them with Electron's own
 * decoder (`desktop/src/code-agent/image-preview.ts`).
 */

/** Bytes whose base64 data URL fits in a preview, with room for its prefix. */
const MAX_BYTES = Math.floor((CODE_IMAGE_PREVIEW_MAX_CHARS - 64) * 3 / 4);
const PREVIEWED = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export async function plainCodeImagePreview(source: { dataUrl: string } | { path: string }): Promise<CodeImagePreview> {
  if ("dataUrl" in source) {
    const match = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(source.dataUrl);
    return match && PREVIEWED.has(match[1].toLowerCase()) && source.dataUrl.length <= CODE_IMAGE_PREVIEW_MAX_CHARS
      ? { preview: source.dataUrl }
      : null;
  }
  const mime = imageMimeOfPath(source.path);
  if (!mime || !PREVIEWED.has(mime)) return null;
  const info = await stat(source.path).catch(() => null);
  if (!info?.isFile() || info.size > MAX_BYTES) return null;
  const preview = `data:${mime};base64,${(await readFile(source.path)).toString("base64")}`;
  return preview.length <= CODE_IMAGE_PREVIEW_MAX_CHARS ? { preview } : null;
}
