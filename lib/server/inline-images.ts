import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  downloadAttachment,
  opaqueAttachmentPath,
  uploadPrivateAttachmentObject,
} from "@/lib/server/attachments";
import { projectStorageAllowed } from "@/lib/server/storage-quota";
import { attachmentFileUrl } from "@/lib/resource-links";
import { sniffMimeType } from "@/lib/inline-safe";
import { MAX_ATTACHMENT_UPLOAD_BYTES } from "@/lib/attachment-upload-limits";
import { PLAYABLE_VIDEO_TYPES } from "@/lib/page-files";
import { videoMarkdown } from "@/lib/video-link";
import { createHash } from "node:crypto";

/**
 * Images and videos an agent writes into a text (MIN-1030, MIN-1209).
 *
 * Every editor stores an image as Markdown, `![alt](src)`, whose `src` is the
 * access-checked read route of an object under `projects/<id>/` (MIN-728).
 * A person gets that address by pasting an image into an editor. Numo and MCP
 * agents have no browser, so this module is their door to the same address:
 * it stores the bytes and returns the Markdown to write. Nothing else changes:
 * the object has no row, the nightly sweep keeps it while a text cites it
 * (lib/server/upload-citations.ts), and readers open it like any other image.
 *
 * Callers have checked that the actor may comment in the project.
 */

/** The same cap as the images an agent reads inline (document-images.ts). */
export const MAX_INLINE_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

/** A video gets the cap of any attachment a person sends. */
export const MAX_INLINE_VIDEO_UPLOAD_BYTES = MAX_ATTACHMENT_UPLOAD_BYTES;

/** What an `<img>` shows as is: the bitmap types of lib/inline-safe.ts. */
const BITMAP_TYPES: ReadonlySet<string> = new Set([
  "image/png", "image/jpeg", "image/gif", "image/webp", "image/avif",
]);

export interface InlineImage {
  /** The address to write, exactly, as the image's destination. */
  src: string;
  /** The image as Markdown, ready to paste on its own line. */
  markdown: string;
  mime_type: string;
  size_bytes: number;
}

export type InlineImageResult =
  | { ok: true; image: InlineImage }
  | { ok: false; code: InlineMediaFailure; message: string };

type InlineMediaFailure = "invalid" | "not_found" | "quota" | "storage" | "checksum";

export interface InlineMedia extends InlineImage {
  kind: "image" | "video";
  /** SHA-256 of the stored bytes, hex: what the caller can compare with its file. */
  sha256: string;
}

export type InlineMediaResult =
  | { ok: true; media: InlineMedia }
  | { ok: false; code: InlineMediaFailure; message: string };

/** Alt text that cannot close the brackets it is written in. */
function altText(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 200).replace(/[\\[\]]/g, "\\$&");
}

/** The Markdown of an image stored at `src`. */
export function inlineImageMarkdown(src: string, alt?: string | null): string {
  return `![${altText(alt)}](${src})`;
}

/**
 * Store `data` as an image of `projectId` and return the Markdown that shows
 * it. The type is read from the bytes, never taken from the caller: a file
 * that is not a bitmap image is refused, so a text can only embed what an
 * `<img>` displays.
 */
export async function storeInlineImage(
  service: SupabaseClient,
  args: { projectId: string; data: Buffer; alt?: string | null }
): Promise<InlineImageResult> {
  const result = await storeInlineMedia(service, { ...args, imagesOnly: true });
  if (!result.ok) return result;
  const { src, markdown, mime_type, size_bytes } = result.media;
  return { ok: true, image: { src, markdown, mime_type, size_bytes } };
}

/** Lowercase hex SHA-256 of `data`. */
export function sha256Hex(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Store `data` as an image or a video of `projectId` and return the Markdown
 * that shows it (MIN-1209). The type is read from the bytes: a bitmap image
 * becomes an image line, an MP4, WebM or QuickTime video a video line
 * (lib/video-link.ts), anything else is refused. With `sha256`, bytes whose
 * digest differs are refused before anything is stored: an agent that copied
 * a file by hand learns it arrived damaged instead of embedding it.
 */
export async function storeInlineMedia(
  service: SupabaseClient,
  args: { projectId: string; data: Buffer; alt?: string | null; sha256?: string | null; imagesOnly?: boolean }
): Promise<InlineMediaResult> {
  const { data } = args;
  if (data.byteLength === 0) return { ok: false, code: "invalid", message: "Empty file." };
  const sha256 = sha256Hex(data);
  if (args.sha256 && args.sha256.trim().toLowerCase() !== sha256) {
    return {
      ok: false, code: "checksum",
      message: `The bytes received (${data.byteLength} bytes, sha256 ${sha256}) do not match the sha256 sent: ` +
        "nothing was stored. Send the file again.",
    };
  }
  const mime = sniffMimeType(data);
  const kind = mime && BITMAP_TYPES.has(mime) ? "image"
    : mime && !args.imagesOnly && PLAYABLE_VIDEO_TYPES.includes(mime) ? "video"
    : null;
  if (!mime || !kind) {
    return {
      ok: false, code: "invalid",
      message: args.imagesOnly
        ? "Not an image a text can show: send a PNG, JPEG, GIF, WebP or AVIF file."
        : "Not an image or a video a text can show: send a PNG, JPEG, GIF, WebP or AVIF image, " +
          "or an MP4, WebM or QuickTime (MOV) video.",
    };
  }
  if (kind === "image" && data.byteLength > MAX_INLINE_IMAGE_UPLOAD_BYTES) {
    return { ok: false, code: "invalid", message: "Image exceeds the 10 MB cap." };
  }
  if (kind === "video" && data.byteLength > MAX_INLINE_VIDEO_UPLOAD_BYTES) {
    return { ok: false, code: "invalid", message: "Video exceeds the 20 MB cap." };
  }
  // The same margin as the browser's upload route: an encrypted object is a
  // little larger than its content.
  if (!(await projectStorageAllowed(service, args.projectId, Math.ceil(data.byteLength * 1.4) + 4096))) {
    return { ok: false, code: "quota", message: "The project's storage quota is exceeded." };
  }
  const path = opaqueAttachmentPath(`projects/${args.projectId}`);
  try {
    await uploadPrivateAttachmentObject(service, path, data, mime);
  } catch {
    return { ok: false, code: "storage", message: `The ${kind} could not be stored.` };
  }
  const src = attachmentFileUrl(path);
  return {
    ok: true,
    media: {
      kind, src,
      markdown: kind === "image" ? inlineImageMarkdown(src, args.alt) : videoMarkdown(src, args.alt),
      mime_type: mime, size_bytes: data.byteLength, sha256,
    },
  };
}

/**
 * The image of a file resource of `projectId`, as Markdown. The bytes are
 * copied into an object of their own: the text keeps its image when the
 * resource is removed, and the resource keeps its file when the text is.
 * Its file name is the default alt text.
 */
export async function inlineImageFromResource(
  service: SupabaseClient,
  args: { projectId: string; resourceId: string; alt?: string | null; fileName?: string | null }
): Promise<InlineImageResult> {
  const read = await resourceBytes(service, args);
  if (!read.ok) return read;
  return storeInlineImage(service, { projectId: args.projectId, data: read.data, alt: args.alt ?? args.fileName });
}

/** The image or video of a file resource, copied like {@link inlineImageFromResource}. */
export async function inlineMediaFromResource(
  service: SupabaseClient,
  args: { projectId: string; resourceId: string; alt?: string | null; sha256?: string | null }
): Promise<InlineMediaResult> {
  const read = await resourceBytes(service, args);
  if (!read.ok) return read;
  return storeInlineMedia(service, {
    projectId: args.projectId, data: read.data, alt: args.alt ?? read.fileName, sha256: args.sha256,
  });
}

async function resourceBytes(
  service: SupabaseClient,
  args: { projectId: string; resourceId: string }
): Promise<{ ok: true; data: Buffer; fileName: string | null } | { ok: false; code: "not_found" | "storage"; message: string }> {
  const { data: row, error } = await service
    .from("attachments")
    .select("id, kind, storage_path")
    .eq("id", args.resourceId)
    .eq("project_id", args.projectId)
    .maybeSingle();
  if (error) return { ok: false, code: "storage", message: error.message };
  if (!row || row.kind !== "file" || typeof row.storage_path !== "string") {
    return { ok: false, code: "not_found", message: "No file resource with this id in this project." };
  }
  const data = await downloadAttachment(service, row.storage_path);
  if (!data) return { ok: false, code: "not_found", message: "The resource's file is unavailable." };
  return { ok: true, data, fileName: null };
}
