import { fileNameOf, imageMimeOfPath, localImagePath } from "@/lib/code-agent/images";
import { isStoredFileSrc } from "@/lib/markdown-image-source";

/**
 * Images an answer cites by a local address, such as a coding agent's
 * `![screenshot](docs/shot.png)` (MIN-1203). The renderer blocks relative
 * paths and `file:` addresses, and an absolute path would only leak the
 * person's disk layout: each local reference becomes a marker the chat draws
 * with the preview the desktop made, or with the file's name when there is
 * none. The stored text keeps what the agent wrote; only the display changes.
 */

/** A preview of an image a text cites, matched by the address it was written with. */
export interface CitedImage {
  /** The name the chat shows: a path inside the worktree, or a file name. */
  name: string;
  /** The address as the text wrote it. */
  src?: string;
  /** A `data:image/…` URL. */
  preview: string;
  width?: number;
  height?: number;
}

/** One local reference of a text, in the order the text cites them. */
export interface CitedImageRef {
  /** The preview, or null when the desktop could not make one (outside the worktree, unreadable). */
  image: CitedImage | null;
  /** What the chat shows for it: the preview's name, else the file name alone. */
  name: string;
  alt: string;
}

/** The marker a rewritten reference points to: an absolute path the renderer lets through. */
export const CITED_IMAGE_MARKER = "/__minddy-cited-image/";

/** The reference a marker stands for, or undefined for any other address. */
export function citedImageIndex(src: unknown): number | undefined {
  if (typeof src !== "string" || !src.startsWith(CITED_IMAGE_MARKER)) return undefined;
  const index = Number(src.slice(CITED_IMAGE_MARKER.length));
  return Number.isInteger(index) && index >= 0 ? index : undefined;
}

/** Code fences and inline code: what a text shows as written, never as an image. */
const CODE_SPANS = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]+`)/g;

const MARKDOWN_IMAGE = /!\[([^\]]*)\]\(\s*(<[^>]+>|[^)\s]+)(\s+["'][^"']*["'])?\s*\)/g;
const MARKDOWN_LINK = /(?<!!)\[([^\]]*)\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
const HTML_IMAGE = /<img\b[^>]*?>/gi;
const HTML_SRC = /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i;
const HTML_ALT = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i;

function unwrap(src: string): string {
  return src.trim().replace(/^<(.*)>$/, "$1");
}

/** Whether an address names a file on disk, not a web or inline image nor a file minddy serves (MIN-1353). */
function isLocal(src: string): boolean {
  return !isStoredFileSrc(src) && localImagePath(src) !== null && !src.startsWith("//");
}

/**
 * The text with each local image reference pointing to a marker, and what
 * each marker stands for. A link to an image file reads as the image, as the
 * desktop previewed it. Code spans are left as written.
 */
export function withCitedImages(
  text: string,
  images: readonly CitedImage[],
): { text: string; refs: CitedImageRef[] } {
  const refs: CitedImageRef[] = [];
  const marker = (src: string, alt: string): string => {
    const image = images.find((candidate) => candidate.src === src) ?? null;
    refs.push({ image, name: image?.name ?? fileNameOf(localImagePath(src) ?? src), alt });
    return `${CITED_IMAGE_MARKER}${refs.length - 1}`;
  };
  const rewrite = (part: string): string =>
    part
      .replace(MARKDOWN_IMAGE, (whole, alt: string, raw: string) => {
        const src = unwrap(raw);
        return isLocal(src) ? `![${alt}](${marker(src, alt)})` : whole;
      })
      .replace(MARKDOWN_LINK, (whole, label: string, raw: string) => {
        const src = unwrap(raw);
        return isLocal(src) && imageMimeOfPath(src) ? `![${label}](${marker(src, label)})` : whole;
      })
      .replace(HTML_IMAGE, (tag) => {
        const found = HTML_SRC.exec(tag);
        const src = found ? (found[1] ?? found[2]).trim() : "";
        if (!src || !isLocal(src)) return tag;
        const altMatch = HTML_ALT.exec(tag);
        const alt = altMatch ? altMatch[1] ?? altMatch[2] ?? "" : "";
        return tag.replace(HTML_SRC, `src="${marker(src, alt)}"`);
      });
  const out = text
    .split(CODE_SPANS)
    .map((part, index) => (index % 2 === 1 ? part : rewrite(part)))
    .join("");
  return { text: out, refs };
}
