"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { File02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef } from "react";
import { useQueries } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { TextLinesSkeleton } from "@/components/loading-skeletons";
import type { JSONContent } from "@tiptap/core";

import { pageDatabaseDocument } from "@/lib/page-database-document";
import { useMembersQuery } from "@/lib/use-members-query";
import { displayName } from "@/lib/display-name";
import { fetchPageApi } from "@/lib/pages-api";
import { pageKey, usePagesQuery } from "@/lib/use-pages-query";
import { descendantIds } from "@/lib/pages";
import { diagramsSettled, EagerDiagrams } from "@/components/mermaid-diagram";
import { PageEditor } from "@/components/pages/page-editor";
import type { PagesLookup } from "@/components/pages/pages-lookup";
import { PageIconGlyph } from "@/components/page-icon";
import { pageIconValue } from "@/lib/page-icon";
import { isMermaidLanguage } from "@/lib/mermaid-render";

/** How many diagrams a document draws. */
function countDiagrams(node: JSONContent | null | undefined): number {
  if (!node) return 0;
  if (node.type === "codeBlock") {
    const code = (node.content ?? []).map((child) => child.text ?? "").join("");
    return isMermaidLanguage(node.attrs?.language as string | null) && code.trim() !== "" ? 1 : 0;
  }
  return (node.content ?? []).reduce((total, child) => total + countDiagrams(child), 0);
}

/**
 * The PDF of a page, and it's the PRINT of the browser that makes it
 * (MIN-283).
 *
 * No PDF engine on the server side, and it's not a laziness saving: a
 * rendering engine in a function, it's several hundred of megabytes of
 * package, a cold start, and above all a SECOND definition of the setting in
 * page to be kept in accordance with the first. The browser already has the
 * document, fonts and pagination; all it was missing was a sheet
 * `@media print`, which lives in app/globals.css.
 *
 * The Surface is the same read-only editor as everywhere else — the preview
 * of a version, the published page. One page per sheet, a page break between
 * each: this is what distinguishes “printing a branch” from “pasting three
 * documents in a row”.
 */
export function PagePrintView({
  projectId,
  pageId,
  branch,
}: {
  projectId: string;
  pageId: string;
  /** The page AND its subpages, in tree order. */
  branch: boolean;
}) {
  const t = useTranslations("Pages");
  const { pages, byId, loading } = usePagesQuery(projectId);
  const { members, loading: membersLoading } = useMembersQuery(projectId, true);
  const names = useMemo(() => new Map(members.map((member) => [member.user_id, displayName(member)])), [members]);

  const ids = useMemo(() => {
    if (!branch) return [pageId];
    // The order of the TREE, not that of the query: we print a document,
    // so subpages follow their parent.
    return [pageId, ...descendantIds(pages, pageId)];
  }, [branch, pageId, pages]);

  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: pageKey(id),
      queryFn: () => fetchPageApi(projectId, id),
    })),
  });
  const ready = !loading && !membersLoading && results.every((r) => r.data || r.isError);

  const lookup = useMemo<PagesLookup>(
    () => ({
      ready: !loading,
      get: (id) => {
        const row = byId.get(id);
        return row ? { id: row.id, title: row.title, icon: row.icon } : undefined;
      },
      // Neither link nor navigation: on paper, an anchor leads nowhere, and
      // in a PDF it would lead to a screen to which the reader does not have access.
    }),
    [byId, loading]
  );

  /* ── Printing, and the mark that cuts the page ────────────────────── */
  //
  // `data-print-mode` on `<html>`: the print sheet uses it to
  // hide everything that is not this document (app/globals.css). Without her, the
  // rest of the application's chrome would go to the printer with.
  useEffect(() => {
    document.documentElement.dataset.printMode = "1";
    return () => {
      delete document.documentElement.dataset.printMode;
    };
  }, []);

  const root = useRef<HTMLDivElement>(null);
  const diagrams = ready
    ? results.reduce((total, { data }) =>
        total + (data ? countDiagrams(pageDatabaseDocument(data, pages, names) as JSONContent | null) : 0), 0)
    : 0;
  useEffect(() => {
    if (!ready || !root.current) return;
    let handle = 0;
    let live = true;
    // The diagrams first: they load their library, and would print as code.
    void diagramsSettled(root.current, diagrams).then(() => {
      if (!live) return;
      // After painting: `print()` freezes the rendering as is, and a document whose
      // blocks are not mounted would print half empty.
      handle = requestAnimationFrame(() => {
        handle = requestAnimationFrame(() => window.print());
      });
    });
    return () => {
      live = false;
      cancelAnimationFrame(handle);
    };
  }, [ready, diagrams]);

  if (!ready) {
    return (
      <TextLinesSkeleton title lines={6} className="mx-auto w-full max-w-3xl px-8 py-10" />
    );
  }

  return (
    <EagerDiagrams.Provider value={true}>
    <div ref={root} data-print-root className="mx-auto w-full max-w-3xl px-8 py-10">
      {results.map((result, index) => {
        const page = result.data;
        if (!page) return null;
        return (
          <article
            key={page.id}
            // One page per sheet: the next one starts on a new one.
            className={index > 0 ? "break-before-page pt-10 print:pt-0" : undefined}
          >
            <h1 className="flex items-start gap-3 text-3xl leading-tight font-bold tracking-tight">
              {pageIconValue(page.icon) ? (
                <span aria-hidden className="shrink-0">
                  <PageIconGlyph icon={page.icon} />
                </span>
              ) : (
                <HugeiconsIcon icon={File02Icon} aria-hidden className="mt-1.5 size-6 shrink-0 text-muted-foreground" />
              )}
              <span className="min-w-0">{page.title || t("untitled")}</span>
            </h1>
            <div className="mt-5">
              <PageEditor
                initialContent={pageDatabaseDocument(page, pages, names) as JSONContent | null}
                onChange={() => {}}
                editable={false}
                pages={lookup}
              />
            </div>
          </article>
        );
      })}
    </div>
    </EagerDiagrams.Provider>
  );
}
