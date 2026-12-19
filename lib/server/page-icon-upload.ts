import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { pageFileUrl } from "@/lib/page-files";
import { iconExtFromContentType, resolveFavicon } from "@/lib/server/favicon";
import { createPageFile } from "@/lib/server/page-files";
import { compressIconFile, IconFileError } from "@/lib/server/project-icon";

/**
 * An image icon of a page (MIN-1153) is a file of that page: it is read with
 * the page's access, removed with the page, and kept from the orphan sweep by
 * the icon that cites it. These helpers store the file and return the icon,
 * which the client then saves as it saves an emoji. An icon sent and never
 * saved is an orphan file, which the sweep removes a week later.
 */
interface PageIconTarget {
  projectId: string;
  pageId: string;
  createdBy: string | null;
}

/** A file the user sent, reduced to a WebP square as a project icon is. */
export async function pageIconFromFile(service: SupabaseClient, target: PageIconTarget,
  bytes: Buffer): Promise<string> {
  return pageIconFromWebp(service, target, await compressIconFile(bytes));
}

/** An icon already reduced by `compressIconFile`, stored as a file of the page. */
export async function pageIconFromWebp(service: SupabaseClient, target: PageIconTarget,
  webp: Buffer): Promise<string> {
  const row = await createPageFile(service, {
    ...target, fileName: "icon.webp", mimeType: "image/webp", data: webp,
  });
  return pageFileUrl(target.projectId, row.id);
}

/**
 * The favicon of a site. It is reduced like a sent file when the image reader
 * knows its format; an `.ico`, which it does not read, is kept as it came:
 * favicons are small.
 */
export async function pageIconFromSite(service: SupabaseClient, target: PageIconTarget,
  siteUrl: string): Promise<string> {
  const icon = await resolveFavicon(siteUrl);
  let data: Buffer = icon.bytes;
  let mimeType = icon.contentType.split(";")[0].trim();
  try {
    data = await compressIconFile(icon.bytes);
    mimeType = "image/webp";
  } catch (error) {
    if (!(error instanceof IconFileError)) throw error;
  }
  const extension = mimeType === "image/webp" ? "webp" : iconExtFromContentType(mimeType) ?? "ico";
  const row = await createPageFile(service, {
    ...target, fileName: `icon.${extension}`, mimeType, data,
  });
  return pageFileUrl(target.projectId, row.id);
}
