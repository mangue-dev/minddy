// What was typed into a page's title or icon and that the server has not
// returned yet. Kept outside React and TanStack Query: a write acknowledgement
// or a list response reads it long after the render that recorded it.

import type { PageSummary } from "./pages-api";

export type PagePreview = { title?: string; icon?: string | null };

/**
 * How long a typed value outranks a list response that does not carry it.
 * Typing refreshes it. The bound matters when the server never returns the
 * exact value (a failed save, a teammate's concurrent rename): the list must
 * then follow the server again.
 */
export const PAGE_PREVIEW_MS = 15_000;

const previews = new Map<string, { patch: PagePreview; at: number }>();

export function recordPagePreview(pageId: string, patch: PagePreview): void {
  previews.set(pageId, { patch: { ...previews.get(pageId)?.patch, ...patch }, at: Date.now() });
}

export function pagePreview(pageId: string): PagePreview | undefined {
  return previews.get(pageId)?.patch;
}

export function forgetPagePreview(pageId: string): void {
  previews.delete(pageId);
}

type Labels = Pick<PageSummary, "id"> & { title: string; icon?: string | null };

function covers(preview: PagePreview, page: Labels): boolean {
  return (preview.title === undefined || preview.title === page.title) &&
    (preview.icon === undefined || preview.icon === page.icon);
}

/** The server row, covered with what is being typed. An echo ends the preview. */
export function withPagePreview<T extends Labels>(page: T): T {
  const preview = previews.get(page.id)?.patch;
  if (!preview) return page;
  if (covers(preview, page)) {
    previews.delete(page.id);
    return page;
  }
  return { ...page, ...preview };
}

/**
 * The same cover for a response that is not a write acknowledgement. A live
 * title travels as steps: each step refetches the list, which answers with the
 * title as it was before the last letters.
 */
export function withRecentPagePreview<T extends Labels>(page: T): T {
  const entry = previews.get(page.id);
  if (!entry) return page;
  if (Date.now() - entry.at > PAGE_PREVIEW_MS) {
    previews.delete(page.id);
    return page;
  }
  return withPagePreview(page);
}

/** Read-only cover, for labels computed during a render. */
export function recentPagePreview(pageId: string): PagePreview | undefined {
  const entry = previews.get(pageId);
  return entry && Date.now() - entry.at <= PAGE_PREVIEW_MS ? entry.patch : undefined;
}
