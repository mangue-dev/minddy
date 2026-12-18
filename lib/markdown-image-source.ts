/** A file served by minddy's own routes: an attachment object or a page file. */
export function isStoredFileSrc(src: unknown): boolean {
  return typeof src === "string" &&
    (src.startsWith("/api/attachments/file?") || /^\/api\/projects\/[^/]+\/pages\/files\//.test(src));
}

/** An image served by minddy's own routes: an attachment object or a page file. */
export function isStoredImageSrc(src: unknown): boolean {
  return isStoredFileSrc(src);
}

/**
 * Whether a Markdown image may load on display without a click. Text written
 * by Numo or by anonymous visitors can carry an image whose address encodes
 * data for a third party, fetched the moment it renders (MIN-1106). Only
 * minddy's stored files, the manual's figures and inline data load by
 * themselves; any other address is shown as a link.
 */
export function isAutoloadImageSrc(src: unknown): boolean {
  if (typeof src !== "string") return false;
  return isStoredImageSrc(src) ||
    /^\/documentation\/[\w./-]+$/.test(src) && !src.includes("..") ||
    /^data:image\/[a-z0-9.+-]+[;,]/i.test(src) ||
    src.startsWith("blob:");
}
