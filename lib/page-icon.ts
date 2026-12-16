// The icon of a page or a database (MIN-1153), stored as text in `pages.icon`
// and read the same way everywhere it is shown. Three kinds share the column:
//
// - an emoji, as before: the text itself;
// - a Hugeicons drawing: `hugeicons:<name>`, a name of the catalog
//   (lib/page-icon-catalog.ts);
// - an image: the application URL of a file of the page
//   (`/api/projects/<project>/pages/files/<file>`), sent from the picker or
//   fetched from a site's favicon. The URL in the row is also what keeps the
//   file from the orphan sweep (lib/server/page-files.ts), which looks for its
//   id in every decoded page.

import { isPageIconName, type PageIconName } from "@/lib/page-icon-catalog";
import { pageFileIdFromSrc, pageFileProjectFromSrc, pageFileUrl } from "@/lib/page-files";

export const HUGEICONS_PAGE_ICON_PREFIX = "hugeicons:";

/** An emoji is a few code points: a flag or a family sequence stays below. */
export const MAX_PAGE_EMOJI_LENGTH = 16;

export type PageIconValue =
  | { kind: "emoji"; emoji: string }
  | { kind: "icon"; name: PageIconName }
  | { kind: "image"; src: string };

/** The stored text of a Hugeicons page icon. */
export function hugeiconPageIcon(name: PageIconName): string {
  return `${HUGEICONS_PAGE_ICON_PREFIX}${name}`;
}

/** What a stored icon shows, or null for none (or a value no kind accepts). */
export function pageIconValue(icon: string | null | undefined): PageIconValue | null {
  const value = icon?.trim();
  if (!value) return null;
  if (value.startsWith(HUGEICONS_PAGE_ICON_PREFIX)) {
    const name = value.slice(HUGEICONS_PAGE_ICON_PREFIX.length);
    return isPageIconName(name) ? { kind: "icon", name } : null;
  }
  if (value.startsWith("/")) {
    const project = pageFileProjectFromSrc(value);
    const file = pageFileIdFromSrc(value);
    return project && file ? { kind: "image", src: pageFileUrl(project, file) } : null;
  }
  return value.length <= MAX_PAGE_EMOJI_LENGTH ? { kind: "emoji", emoji: value } : null;
}

/**
 * The icon where only text fits (an export, a file name, a window title): the
 * emoji, or nothing for a drawing or an image.
 */
export function pageIconText(icon: string | null | undefined): string {
  const value = pageIconValue(icon);
  return value?.kind === "emoji" ? value.emoji : "";
}

/**
 * The icon a write stores, from what a client or an agent sent: null for none
 * or for anything that is not a valid icon of a page of `projectId`. An image
 * must be a file of the same project; an emoji keeps the former length cap.
 */
export function normalizePageIcon(value: unknown, projectId: string): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = pageIconValue(trimmed);
  if (!parsed) {
    // Text that is neither a drawing nor an image is cut to an emoji's
    // length, as it always was, rather than refused.
    if (trimmed.startsWith(HUGEICONS_PAGE_ICON_PREFIX) || trimmed.startsWith("/")) return null;
    return trimmed.slice(0, MAX_PAGE_EMOJI_LENGTH);
  }
  if (parsed.kind === "emoji") return parsed.emoji;
  if (parsed.kind === "icon") return hugeiconPageIcon(parsed.name);
  return pageFileProjectFromSrc(parsed.src)?.toLowerCase() === projectId.toLowerCase() ? parsed.src : null;
}
