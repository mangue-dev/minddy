import { normalizePageFileSrc } from "@/lib/page-files";
import { isStoredFileSrc } from "@/lib/markdown-image-source";

/**
 * How a video travels in Markdown (MIN-1209): a link to a file minddy stores,
 * titled `"video"`, alone on its line.
 *
 *     [demo.mov](/api/attachments/file?path=… "video")
 *
 * The editor's video block (components/pages/blocks/video.ts) and the
 * Markdown renderer of comments (components/markdown.tsx) read the same rule.
 * The same title on a link to anything else stays a link, so a video only
 * ever loads from minddy, never from a third party.
 */
export const VIDEO_LINK_TITLE = "video";

/** Whether a link is a video line: the title, and an address minddy stores. */
export function isVideoLink(href: string | null | undefined, title: string | null | undefined): boolean {
  return title === VIDEO_LINK_TITLE && isStoredFileSrc(normalizePageFileSrc(href ?? null));
}

/** The Markdown line of a stored video. */
export function videoMarkdown(src: string, name?: string | null): string {
  const label = (name ?? "").replace(/\s+/g, " ").trim().slice(0, 200).replace(/[\\[\]]/g, "\\$&");
  return `[${label || VIDEO_LINK_TITLE}](${src} "${VIDEO_LINK_TITLE}")`;
}
