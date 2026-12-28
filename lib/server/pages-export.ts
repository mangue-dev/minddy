import "server-only";
import { markdownForReader } from "@/lib/server/mention-access";
import { databaseArchiveFiles, databaseCsv } from "./database-export";
import type { ImportPage } from "@/lib/database-import/types";

import {
  pageDatabaseDocument,
  type DatabaseDocumentPage,
} from "@/lib/page-database-document";
import { databaseDocumentNames } from "./page-database-document";
import { pageHref } from "@/lib/pages-navigation";

import { zipSync, strToU8 } from "fflate";

import { getServiceClient } from "@/lib/supabase-service";
import { getProjectAccess } from "@/lib/server/project-access";
import { guestBranch, type GuestPageActor } from "@/lib/server/page-guest";
import { resolvedMentionsForGuest } from "@/lib/server/share-mentions";
import { UNAVAILABLE_MENTION_LABEL, mentionKey } from "@/lib/server/mention-access";
import { mentionLinks, relabelMentions, withoutMentionLabels } from "@/lib/mention-link";
import { withoutStoredMentionTargets } from "@/lib/pages-mentions";
import { decodePageProjection } from "@/lib/server/page-content";
import { materializePendingPages, materializePendingProjectPages } from "@/lib/server/pages";
import { pageToMarkdownServer } from "@/lib/server/pages-projection";
import { descendantIds } from "@/lib/pages";
import {
  encodeLinkPath,
  exportPagePaths,
  exportPagesToFiles,
  relativePath,
  pageFileSlug,
  type ExportInputPage,
  type ExportedFile,
} from "@/lib/pages-export";

/**
 * Exporting a page (MIN-283), server side: read, project, package.
 *
 * Nothing new is written here on the FORM of markdown — the projection is
 * that of MIN-269, tested and bidirectional, mounted in a function
 * server by `lib/server/pages-projection.ts`. This module only does the
 * chain on a branch and render everything in the form that a browser knows
 * download.
 *
 * The BRANCH is bounded: a page and all its descendants, trash excluded.
 * A trashed page is no longer in the wiki; exporting it would bring out
 * in a file what the recycle bin removed from the screen.
 */

export type PageExportResult =
  | { ok: true; fileName: string; contentType: string; body: Uint8Array }
  | {
      ok: false;
      status: number;
      errorKey: "pageNotFound" | "databaseError" | "invalidRequest";
    };

/** How many page bodies a read brings back at once (MIN-348). */
const BODY_BATCH = 50;
const LIST_BATCH = 500;

interface PageRow extends DatabaseDocumentPage {
  id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  content: unknown;
  position: string;
}

/**
 * A single page → a `.md`. One branch → one `.zip`, one file per page.
 *
 * The ZIP is produced WITHOUT compression (`level: 0`): these are text files
 * of a few kilobytes, the archive only exists to carry a
 * tree structure, and a compression would cost function CPU for a gain
 * that no user sees.
 */
export async function exportPage({
  pageId,
  actorId,
  branch,
  format,
  guest = null,
}: {
  pageId: string;
  actorId: string;
  branch: boolean;
  /**
   * `csv` (MIN-1079): a database's entries as one table, without the archive
   * around it. Refused for a page that is not a database.
   */
  format?: "csv";
  /**
   * The guest of a share link (MIN-1060), resolved by the route. Their export
   * holds the pages of the link and nothing else: no page above the shared
   * one, no sibling, and mentions named as the guest reads them on screen.
   */
  guest?: GuestPageActor | null;
}): Promise<PageExportResult> {
  const service = getServiceClient();
  const readRoot = () => service
    .from("pages")
    .select(
      "id, project_id, parent_id, title, icon, content, position, database_schema, database_title_name, property_values, created_at, encrypted_content, encryption_version",
    )
    .eq("id", pageId)
    .is("deleted_at", null)
    .maybeSingle();
  let { data: root } = await readRoot();
  if (!root) return { ok: false, status: 404, errorKey: "pageNotFound" };
  // What the guest reaches: the shared page, and the pages below it when the
  // link includes them. Null for a member, who reaches the whole project.
  const reach = guest ? await guestBranch(service, guest) : null;
  const allowed = guest
    ? guest.projectId === root.project_id && reach!.has(pageId)
    : !!(await getProjectAccess(actorId, root.project_id as string));
  if (!allowed) return { ok: false, status: 404, errorKey: "pageNotFound" };
  const reached = (id: string) => !reach || reach.has(id);
  // A guest's own rows are read as the other guest reads do: without an account.
  const decodeAs = guest ? null : actorId;
  // Inside a guest's file a page is addressed under the link, never in the application.
  const guestHref = (id: string) => (id === guest?.rootPageId ? `/p/${guest.token}` : `/p/${guest?.token}/${id}`);
  const forReader = (markdown: string) => guest
    ? markdownForGuest(guest, markdown) : markdownForReader(actorId, markdown, service);
  // The export reads rows: typing still pending in the collaboration journal
  // is written into them first (MIN-688) — the page, or the whole project
  // whose titles a branch outline shows.
  const materialized = branch
    ? await materializePendingProjectPages(service, [root.project_id as string])
    : await materializePendingPages(service, [pageId]);
  if (materialized > 0) {
    ({ data: root } = await readRoot());
    if (!root) return { ok: false, status: 404, errorKey: "pageNotFound" };
  }

  const rootRow = await decodePageProjection(root, decodeAs) as PageRow;
  if (format === "csv") {
    if (rootRow.database_schema == null) {
      return { ok: false, status: 400, errorKey: "invalidRequest" };
    }
    // The entries are the database's direct subpages in the database's own
    // order, whatever a view sorts; a guest's stop at the pages their link reaches.
    const entries: DatabaseDocumentPage[] = [];
    for (let offset = 0; ; offset += LIST_BATCH) {
      const { data: listed, error } = await service
        .from("pages")
        .select(
          "id, project_id, parent_id, title, property_values, created_at, encrypted_content, encryption_version",
        )
        .eq("project_id", root.project_id as string)
        .eq("parent_id", rootRow.id)
        .is("deleted_at", null)
        .order("position", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + LIST_BATCH - 1);
      if (error) {
        console.error("[pages-export] database entries failed:", error.message);
        return { ok: false, status: 500, errorKey: "databaseError" };
      }
      for (const row of listed ?? []) {
        if (reached(row.id as string)) {
          const entry = await decodePageProjection(row, decodeAs) as DatabaseDocumentPage;
          entries.push(guest
            ? { ...entry, property_values: withoutMentionLabels(entry.property_values) } : entry);
        }
      }
      if (!listed || listed.length < LIST_BATCH) break;
    }
    const names = await databaseDocumentNames([rootRow, ...entries]);
    return {
      ok: true,
      fileName: `${pageFileSlug(rootRow.title)}.csv`,
      contentType: "text/csv; charset=utf-8",
      // The byte order mark makes spreadsheet apps read the file as UTF-8,
      // so accented titles and names keep their letters.
      body: strToU8(`\uFEFF${databaseCsv(rootRow, entries, names)}`),
    };
  }
  if (!branch && rootRow.database_schema == null) {
    const context: DatabaseDocumentPage[] = [rootRow];
    if (rootRow.parent_id && reached(rootRow.parent_id)) {
      const { data: parent } = await service
        .from("pages")
        .select("id, project_id, parent_id, title, database_schema, encrypted_content, encryption_version")
        .eq("id", rootRow.parent_id)
        .eq("project_id", root.project_id)
        .maybeSingle();
      if (parent) context.push(await decodePageProjection(parent, decodeAs) as DatabaseDocumentPage);
    }
    const names = await databaseDocumentNames(context);
    const written = await pageToMarkdownServer({
      title: rootRow.title,
      icon: rootRow.icon,
      content: pageDatabaseDocument(rootRow, context, names, (id) =>
        guest ? guestHref(id) : pageHref(root.project_id, id),
      ) as never,
    });
    // A member's single page keeps its text as stored; a guest's is relabeled,
    // so a mention never names a page outside the link.
    const markdown = guest ? await forReader(written) : written;
    return {
      ok: true,
      fileName: `${pageFileSlug(rootRow.title)}.md`,
      contentType: "text/markdown; charset=utf-8",
      body: strToU8(markdown),
    };
  }

  // Paginate the project outline so PostgREST cannot silently truncate a branch.
  // Bodies are fetched separately and only for the requested branch.
  const all: Omit<PageRow, "content">[] = [];
  for (let offset = 0; ; offset += LIST_BATCH) {
    const { data: skeleton, error } = await service
      .from("pages")
      .select(
        "id, project_id, parent_id, title, icon, position, database_schema, database_title_name, property_values, created_at, encrypted_content, encryption_version",
      )
      .eq("project_id", root.project_id as string)
      .is("deleted_at", null)
      .order("position", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + LIST_BATCH - 1);
    if (error) {
      console.error("[pages-export] list failed:", error.message);
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
    all.push(...await Promise.all((skeleton ?? []).map(async (row) =>
      await decodePageProjection(row, decodeAs) as Omit<PageRow, "content">)));
    if (!skeleton || skeleton.length < LIST_BATCH) break;
  }
  const inBranch = new Set([rootRow.id, ...descendantIds(all, rootRow.id)].filter(reached));
  const branchPages = all.filter((p) => inBranch.has(p.id));

  const bodies = new Map<string, unknown>([[rootRow.id, rootRow.content]]);
  for (let i = 0; i < branchPages.length; i += BODY_BATCH) {
    const ids = branchPages
      .slice(i, i + BODY_BATCH)
      .map((p) => p.id)
      .filter((id) => id !== rootRow.id);
    if (ids.length === 0) continue;
    const { data: rows, error: bodyError } = await service
      .from("pages")
      .select("id, project_id, content, encrypted_content, encryption_version")
      .in("id", ids);
    if (bodyError) {
      console.error("[pages-export] bodies failed:", bodyError.message);
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
    for (const stored of rows ?? []) {
      const row = await decodePageProjection(stored, decodeAs);
      bodies.set(row.id, row.content);
    }
  }

  const context = all.filter(
    (page) => inBranch.has(page.id) || (page.id === rootRow.parent_id && reached(page.id)),
  );
  const names = await databaseDocumentNames(context);
  const archivePaths = exportPagePaths(branchPages);
  const pages: ExportInputPage[] = [];
  for (const page of branchPages) {
    pages.push({
      id: page.id,
      // The root of the ARCHIVE is the exported page: its real parent has nothing
      // to do there, and keeping it would put all files one step too low.
      parent_id: page.id === rootRow.id ? null : page.parent_id,
      title: page.title,
      icon: page.icon,
      // Mentions carry the current titles the exporter may see (pages cite
      // their subpages with mentions whose stored label is empty).
      markdown: await forReader(await pageToMarkdownServer({
        title: page.title,
        icon: page.icon,
        content: pageDatabaseDocument(
          { ...page, content: bodies.get(page.id) },
          context,
          names,
          (id) =>
            encodeLinkPath(relativePath(archivePaths.get(page.id)!, archivePaths.get(id)!)),
        ) as never,
      })),
    });
  }

  const files = exportPagesToFiles(pages);
  let body: Uint8Array;
  if (branchPages.some((page) => page.database_schema != null)) {
    // The native copy holds documents and values as stored: a guest's travels
    // without the names old mentions kept (MIN-1379), like every other answer.
    const nativeBody = (id: string) => guest
      ? withoutStoredMentionTargets(bodies.get(id) ?? null) : bodies.get(id) ?? null;
    const nativeValues = (values: PageRow["property_values"]) => guest
      ? withoutMentionLabels(values ?? {}) : values ?? {};
    const nativePages: ImportPage[] = branchPages.map((page) => ({
      id: page.id,
      parent_id: page.id === rootRow.id ? null : page.parent_id,
      title: page.title,
      icon: page.icon,
      content: nativeBody(page.id),
      database_schema: page.database_schema ?? null,
      database_title_name: page.database_title_name ?? null,
      property_values: nativeValues(page.property_values),
      created_at: page.created_at,
      position: page.position,
    }));
    try {
      body = zipSync(
        await databaseArchiveFiles(
          nativePages,
          archivePaths,
          names,
          Object.fromEntries(
            files.map((file) => [file.path, strToU8(file.markdown)]),
          ),
          root.project_id,
        ),
        { level: 6 },
      );
    } catch (error) {
      console.error("[pages-export] database archive failed:", error);
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
  } else body = zipArchive(files);
  return {
    ok: true,
    fileName: `${pageFileSlug(rootRow.title)}.zip`,
    contentType: "application/zip",
    body,
  };
}

/** A Markdown text with each mention named as the link's guest reads it. */
async function markdownForGuest(guest: GuestPageActor, markdown: string): Promise<string> {
  const links = mentionLinks(markdown);
  if (links.length === 0) return markdown;
  const resolved = await resolvedMentionsForGuest(guest,
    links.map((link) => ({ type: link.type, id: link.id, ...(link.meta ? { meta: link.meta } : {}) })),
    // The file is plain text for anyone: a guest is named without a suffix.
    (name) => name);
  const labels = new Map(links.map((link, index) => [mentionKey(link), resolved[index]?.label ?? null]));
  return relabelMentions(markdown, (link) => labels.get(mentionKey(link)) ?? UNAVAILABLE_MENTION_LABEL);
}

/** The files, packaged. Isolated so that the test reads the produced archive. */
export function zipArchive(files: ExportedFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) entries[file.path] = strToU8(file.markdown);
  return zipSync(entries, { level: 0 });
}
