import { readFile, stat } from "node:fs/promises";
import { nativeImage, type NativeImage } from "electron";

import { CODE_IMAGE_PREVIEW_MAX_CHARS, imageMimeOfPath } from "@/lib/code-agent/images";
import type { CodeImagePreview } from "@/lib/code-agent/engine/session-manager";

/**
 * The previews of the images a code agent reads or names (MIN-1203): a copy
 * small enough to travel in the conversation's events, made with Electron's
 * own decoder. PNG when it fits, which keeps transparency; else JPEG at the
 * largest size that fits.
 */

/** A file larger than this is not opened to make its preview. */
const SOURCE_MAX_BYTES = 30 * 1024 * 1024;
const SIDES = [1600, 1280, 1024, 800, 640, 480, 320];
const JPEG_QUALITIES = [82, 70];

function fits(bytes: Buffer, mime: string): string | null {
  const url = `data:${mime};base64,${bytes.toString("base64")}`;
  return url.length <= CODE_IMAGE_PREVIEW_MAX_CHARS ? url : null;
}

function scaled(image: NativeImage, side: number): NativeImage {
  const { width, height } = image.getSize();
  if (Math.max(width, height) <= side) return image;
  return image.resize(width >= height ? { width: side, quality: "good" } : { height: side, quality: "good" });
}

function sourceOf(dataUrl: string): { bytes: Buffer; mime: string } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,(.*)$/is.exec(dataUrl);
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  return bytes.length <= SOURCE_MAX_BYTES ? { bytes, mime: match[1].toLowerCase() } : null;
}

export async function codeImagePreview(source: { dataUrl: string } | { path: string }): Promise<CodeImagePreview> {
  let input: { bytes: Buffer; mime: string } | null;
  if ("dataUrl" in source) {
    input = sourceOf(source.dataUrl);
  } else {
    const info = await stat(source.path).catch(() => null);
    const mime = imageMimeOfPath(source.path);
    input = info?.isFile() && info.size <= SOURCE_MAX_BYTES && mime ? { bytes: await readFile(source.path), mime } : null;
  }
  if (!input) return null;

  const image = nativeImage.createFromBuffer(input.bytes);
  if (image.isEmpty()) {
    // A format Electron does not decode (GIF, WebP) is shown as it is, when it is small enough.
    return input.mime === "image/gif" || input.mime === "image/webp" ? keep(input) : null;
  }
  const { width, height } = image.getSize();
  for (const side of SIDES) {
    const copy = scaled(image, side);
    const png = fits(copy.toPNG(), "image/png");
    if (png) return { preview: png, width, height };
    for (const quality of JPEG_QUALITIES) {
      const jpeg = fits(copy.toJPEG(quality), "image/jpeg");
      if (jpeg) return { preview: jpeg, width, height };
    }
  }
  return null;
}

function keep(input: { bytes: Buffer; mime: string }): CodeImagePreview {
  const preview = fits(input.bytes, input.mime);
  return preview ? { preview } : null;
}
