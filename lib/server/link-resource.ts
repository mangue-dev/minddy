import "server-only";

import sharp from "sharp";
import { IMAGE_INPUT_LIMITS, isRasterImage } from "@/lib/server/image-input";
import { resolveLinkPreview } from "@/lib/server/favicon";
import { MAX_ICON_DATA_URL_BYTES, MAX_PREVIEW_DATA_URL_BYTES } from "@/lib/server/attachments";
import type { LinkResourceInput } from "@/lib/types";

/**
 * From a raw URL to the resource descriptor that we record (MIN-184):
 * page title for label, favicon reduced to an inline thumbnail.
 *
 * The favicon lives IN the row, in data URI — not in the bucket. This is what
 * keeps the four household chains (DELETE route, trash, retention,
 * account deletion) on a single object path. The price to pay is
 * that the icon must remain small: 32 px side in WebP, ~1-2 KB.
 *
 * Two exceptions to recompression, both dictated by libvips:
 * - a `.ico` cannot be read — checked on the linear.app favicon, a real one
 * ICO container with three frames that sharp refuses net. So we keep it RAW,
 * and it is he who decides the ceiling: 15 KB of ICO makes ~20 KB of base64,
 * hence `MAX_ICON_DATA_URL_BYTES` at 24 KB. Lowering the ceiling would not make
 * not these lighter icons, he would only make them disappear;
 * - an icon that sharp refuses (hidden SVG, truncated bytes) does not cancel the
 *    lien : on rend simplement `icon_data_url: null`.
 *
 * Only raises on an irretrievable URL (FaviconError("invalidUrl")). A website
 * turned off remains a valid link, with its hostname as the title.
 */

/** The badge of a resource displays the icon in 20 px CSS; ×1.6 for retina
    without making the line grow. */
const ICON_SIZE = 32;

/** The card's figure box is 96 × 72 CSS px: twice that for dense screens. */
const PREVIEW_WIDTH = 192;
const PREVIEW_HEIGHT = 144;

export async function resolveLinkResource(
  rawUrl: string
): Promise<LinkResourceInput> {
  const preview = await resolveLinkPreview(rawUrl, { withImage: true });
  return {
    kind: "link",
    url: preview.url,
    file_name: preview.title.slice(0, 200),
    icon_data_url: preview.icon ? await toIconDataUrl(preview.icon) : null,
    preview_data_url: preview.image ? await toPreviewDataUrl(preview.image) : null,
  };
}

/**
 * The page's social image as the link card shows it (MIN-742): shrunk to fit
 * the card's figure, never enlarged, as WebP in the row like the favicon.
 * A few kB; an image sharp cannot read, or that stays too heavy, leaves the
 * card on its favicon tile.
 */
async function toPreviewDataUrl(image: { bytes: Buffer }): Promise<string | null> {
  try {
    if (!isRasterImage(image.bytes)) return null;
    const webp = await sharp(image.bytes, IMAGE_INPUT_LIMITS)
      .rotate()
      .resize(PREVIEW_WIDTH, PREVIEW_HEIGHT, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();
    const url = dataUrl("image/webp", webp);
    return url.length <= MAX_PREVIEW_DATA_URL_BYTES ? url : null;
  } catch {
    return null;
  }
}

async function toIconDataUrl(icon: {
  contentType: string;
  bytes: Buffer;
}): Promise<string | null> {
  const mime = icon.contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  const isIco = mime.includes("icon") || mime === "image/ico";

  // Another site chose these bytes: only a raster image goes on (MIN-1106).
  if (!isRasterImage(icon.bytes)) return null;
  if (isIco) {
    const raw = dataUrl("image/x-icon", icon.bytes);
    return raw.length <= MAX_ICON_DATA_URL_BYTES ? raw : null;
  }

  try {
    const webp = await sharp(icon.bytes, IMAGE_INPUT_LIMITS)
      .resize(ICON_SIZE, ICON_SIZE, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 82 })
      .toBuffer();
    const url = dataUrl("image/webp", webp);
    return url.length <= MAX_ICON_DATA_URL_BYTES ? url : null;
  } catch {
    return null;
  }
}

function dataUrl(mime: string, bytes: Buffer): string {
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
