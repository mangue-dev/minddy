/**
 * Images in a code agent conversation (MIN-1203): what the CLI adapters find
 * in a tool's result, and what the agent's text names. The desktop turns each
 * one into a small preview the event carries (`CodeImage`), so the chat shows
 * the same thing for every CLI and on every device.
 *
 * No zod and type imports only: the desktop shell and the preload bundle it.
 */

/** Characters of one image preview a persisted event keeps, as a data URL. */
export const CODE_IMAGE_PREVIEW_MAX_CHARS = 120_000;
/** Image previews one event carries; `moreImages` counts the rest. */
export const CODE_IMAGES_MAX = 8;
/** Characters kept of the title of a local server's page. */
export const CODE_SERVER_PAGE_TITLE_MAX = 200;
/** Files one message of the person carries. */
export const CODE_ATTACHMENTS_MAX = 5;

/** An image as an adapter found it: its bytes inline, or a file the desktop reads. */
export interface CodeFoundImage {
  /** A path inside the worktree or a file name; the desktop makes an absolute path relative. */
  name: string;
  /** `data:image/…;base64,…` as the CLI returned it, at full size. */
  dataUrl?: string;
  /** A file to read, absolute or relative to the worktree. */
  path?: string;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
};

/** The image type a file name says, or null for anything else (SVG included: it can run code). */
export function imageMimeOfPath(path: string): string | null {
  const match = /\.([a-z0-9]+)$/i.exec(path.trim().split(/[?#]/)[0] ?? "");
  return match ? MIME_BY_EXTENSION[match[1].toLowerCase()] ?? null : null;
}

/** The images a model can read in a message: what Claude, OpenAI and the others take. */
export const CODE_INLINE_IMAGE_MIMES: ReadonlySet<string> = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

/** The file name of a path, for an image that has nothing better. */
export function fileNameOf(path: string): string {
  return path.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1) || path;
}

/** A name for an image that came without one. */
export function imageNameOf(mime: string, index: number): string {
  const extension = Object.entries(MIME_BY_EXTENSION).find(([, type]) => type === mime)?.[0] ?? "png";
  return `image-${index + 1}.${extension}`;
}

/** `data:<mime>;base64,<data>`, when the mime is an image's. */
export function imageDataUrl(mime: unknown, data: unknown): string | null {
  if (typeof mime !== "string" || typeof data !== "string" || !data) return null;
  const type = mime.trim().toLowerCase();
  return /^image\/[a-z0-9.+-]+$/.test(type) && type !== "image/svg+xml" ? `data:${type};base64,${data}` : null;
}

/** An inline image's data URL as a CLI returned it, or null for anything else. */
export function asImageDataUrl(url: unknown): string | null {
  return typeof url === "string" && /^data:image\/(?!svg)[a-z0-9.+-]+;base64,/i.test(url) ? url : null;
}

/**
 * The images a text names: Markdown `![alt](src)`, an HTML `<img src>`, and a
 * Markdown link whose target is an image file. Each address once, in order.
 */
export function imageReferences(text: string): string[] {
  const found: string[] = [];
  const add = (raw: string | undefined) => {
    const src = raw?.trim().replace(/^<(.*)>$/, "$1");
    if (src && !found.includes(src)) found.push(src);
  };
  for (const match of text.matchAll(/!\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g)) add(match[1]);
  for (const match of text.matchAll(/<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) add(match[1] ?? match[2]);
  for (const match of text.matchAll(/(?<!!)\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g)) {
    const src = match[1].replace(/^<(.*)>$/, "$1");
    if (!/^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith("file:")) {
      if (imageMimeOfPath(src)) add(src);
    }
  }
  return found;
}

/**
 * The image files a message from the person names by an absolute path, written
 * bare (`/Users/…/shot.png`), as a `file:` URL or in Markdown. The agent may
 * cite them back without reading them first.
 */
export function namedImagePaths(text: string): string[] {
  const found = new Set<string>();
  const candidates = [
    ...imageReferences(text),
    ...[...text.matchAll(/(?:^|[\s"'`(<[])((?:file:\/\/)?(?:\/|[a-z]:[\\/])[^\s"'`()<>[\]]+)/gim)].map((match) => match[1]),
  ];
  for (const candidate of candidates) {
    const file = localImagePath(candidate.replace(/[.,;:!?]+$/, ""));
    if (file && imageMimeOfPath(file) && (file.startsWith("/") || /^[a-z]:[\\/]/i.test(file))) found.add(file);
  }
  return [...found];
}

/** An address the desktop may read on disk: a path or a `file:` URL, never a web address. */
export function localImagePath(src: string): string | null {
  if (src.startsWith("file://")) {
    try {
      return decodeURIComponent(new URL(src).pathname);
    } catch {
      return null;
    }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(src) && !/^[a-z]:[\\/]/i.test(src)) return null;
  try {
    return decodeURIComponent(src);
  } catch {
    return src;
  }
}

/**
 * A file the person sent with a message, as the desktop saved it for the CLI:
 * on disk at `path`, and its bytes for a CLI that takes them inline.
 */
export interface CodeCliFile {
  path: string;
  name: string;
  mime: string;
  data: Uint8Array;
}

/**
 * The largest image sent inline: Claude's API refuses an image over 5 MB of
 * base64, about 3.75 MB of bytes. A larger one goes by its path.
 */
export const CODE_INLINE_IMAGE_MAX_BYTES = 3_750_000;

/** An image a model reads inline: a type it takes, small enough to travel in the message. */
export function isInlineImage(file: Pick<CodeCliFile, "mime" | "data">): boolean {
  return CODE_INLINE_IMAGE_MIMES.has(file.mime) && file.data.byteLength <= CODE_INLINE_IMAGE_MAX_BYTES;
}

/** Base64 of bytes, in the browser and in Node alike. */
export function base64Of(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

/** A `file:` URL for an absolute path, Windows drive paths included. */
export function fileUrlOf(path: string): string {
  const slashed = path.replace(/\\/g, "/");
  const absolute = /^[a-z]:\//i.test(slashed) ? `/${slashed}` : slashed;
  return `file://${encodeURI(absolute).replace(/[?#]/g, encodeURIComponent)}`;
}

/**
 * The text a CLI reads for the files of a message: their paths on this
 * computer, so it can open any of them with its own tools. An image it also
 * receives inline is listed too, which lets it name the file.
 */
export function codeFilesText(files: readonly Pick<CodeCliFile, "path" | "mime">[]): string {
  if (files.length === 0) return "";
  return `\n\nAttached files:\n${files.map((file) => `- ${file.path}${file.mime ? ` (${file.mime})` : ""}`).join("\n")}`;
}
