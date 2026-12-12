"use client";

import { useNumoAvailable } from "@/lib/use-ai-availability";
import { expandParam } from "@/lib/ref-registry";
import { isUuid, recordRef } from "@/lib/app-urls";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";

// The persistent page tree and document surfaces for the project.

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, File02Icon, ListChevronsDownUpIcon, StarIcon, StarOffIcon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppNavigation } from "@/lib/use-app-router";
import { AppTabRouteBoundary, ProjectRouteReady, useAppTabRoute } from "@/lib/app-tab-route-context";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { PagePeekPanel } from "@/components/pages/page-peek-panel";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { PageTree, hasOpenBranch, usePageTreeExpansion } from "@/components/pages/page-tree";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyScene } from "@/components/empty-scene";
import { PageCreateMenu } from "@/components/pages/page-create-menu";
import { markDatabaseSetup } from "@/lib/page-database-setup";
import { PageView } from "@/components/pages/page-view";
import { PageDocumentSkeleton, PageTreeSkeleton } from "@/components/route-skeletons";
import { RetainedPageDocuments } from "./retained-page-documents";
import { retainedPageDocumentCost } from "@/lib/retained-page-documents";
import { PagesHome } from "@/components/pages/pages-home";
import { PagePresenceProvider } from "@/components/pages/page-presence";
import { PagePromotionProvider } from "@/components/pages/page-promotion-context";
import { pageKey, pagesKey, usePagesQuery } from "@/lib/use-pages-query";
import { computePageMove, type PageDropMode } from "@/lib/pages-move";
import { isPageCycleError } from "@/lib/pages-api";
import { rememberLastPage } from "@/lib/pages-last-open";
import { forgetDraftPage, isDraftPage, markDraftPage } from "@/lib/pages-draft";
import {
  pageHref,
  pagesHref,
  pushPagesHistory,
  replacePagesHistory,
} from "@/lib/pages-navigation";
import { SIDEBAR_HEADER_ACTION_CLASS } from "@/lib/sidebar-control-styles";
import type { PageMenuTarget } from "@/components/pages/page-document-actions";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { useProjects } from "@/lib/projects-context";
import { useDocumentTitle } from "@/lib/use-document-title";
import { useRetainedWhileClosing } from "@/lib/use-retained-while-closing";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { BulkIssueActionsPresence } from "@/components/bulk-issue-actions";
import { BulkEntityActions } from "@/components/bulk-entity-actions";
import type { EntityBulkAction } from "@/lib/bulk-actions-context";
import { useEntitySelection } from "@/lib/use-entity-selection";
import { usePromotePages } from "@/components/pages/page-promotion-context";
import { NumoIcon } from "@/components/numo-icon";
import { selectedItemsPageContext } from "@/lib/assistant-selected-items";
import { ancestorsOf } from "@/lib/pages";
import type { PageSummary } from "@/lib/pages-api";

export function PagesShell({ browse }: { browse?: SidebarBrowseTarget } = {}) {
  return <AppTabRouteBoundary>
    <ProjectRouteReady fallback={<PageTreeSkeleton />}><PagesShellInner browse={browse} /></ProjectRouteReady>
  </AppTabRouteBoundary>;
}

function PagesShellInner({ browse }: { browse?: SidebarBrowseTarget }) {
  const openDestination = useAppNavigation();
  const client = useQueryClient();
  const t = useTranslations("Pages");
  const { projectId: routeProjectId, pathname, searchParams } = useAppTabRoute();
  const projectId = routeProjectId!;
  // Project readers (MIN-693) browse pages without creating any.
  const { canWrite } = useProjectCapabilities(projectId);
  const treeExpansion = usePageTreeExpansion(projectId);
  const tDatabase = useTranslations("PageDatabase");
  const tCommon = useTranslations("Common");
  const previewFlush = useRef<() => Promise<boolean>>(async () => true);
  const registerPreviewFlush = useCallback((flush: () => Promise<boolean>) => { previewFlush.current = flush; }, []);

  const base = pagesHref(projectId);
  const { pages, tree, byId, loading, fetching, createPage, prefetchPage, updatePage, trashPage } =
    usePagesQuery(projectId);
  // The path carries the page's short code (or a legacy id); it expands once
  // the tree is loaded, which also re-renders this shell.
  const activeSegment = pathname.match(/^\/projects\/[^/]+\/pages\/([^/]+)/)?.[1] ?? null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- The tree is the input that makes the code expandable.
  const activePageId = useMemo(() => activeSegment && activeSegment !== "trash" ? expandParam(activeSegment) : null, [activeSegment, pages]);
  // A cached tree can predate the page the URL names (one created elsewhere,
  // MIN-880): read the tree again once before mounting the page on its code,
  // which the API does not know.
  const unknownCode = activePageId && !isUuid(activePageId) ? activePageId : null;
  const treeRefreshRequested = useRef<string | null>(null);
  const [treeRefreshedFor, setTreeRefreshedFor] = useState<string | null>(null);
  useEffect(() => {
    if (!unknownCode || loading || fetching || treeRefreshRequested.current === unknownCode) return;
    treeRefreshRequested.current = unknownCode;
    void client.refetchQueries({ queryKey: pagesKey(projectId), exact: true })
      .finally(() => setTreeRefreshedFor(unknownCode));
  }, [client, projectId, unknownCode, loading, fetching]);
  const awaitingTree = !!unknownCode && (loading || fetching || treeRefreshedFor !== unknownCode);
  const eligible = new Set(pages.filter((page) => {
    const state = client.getQueryState(pageKey(page.id));
    return state?.status === "success" && !isDraftPage(page.id) &&
      retainedPageDocumentCost(state.data) === 1;
  }).map((page) => page.id));
  const [query, setQuery] = useMobileCollectionState(base, "query", "");
  // Each page names the browser tab, not "Pages · Acme" for all of them.
  const { projects } = useProjects();
  const activePage = activePageId ? byId.get(activePageId) : undefined;
  useDocumentTitle(activePage
    ? [activePage.title || t("untitled"), projects.find((project) => project.id === projectId)?.name]
    : null);

  const previewId = expandParam(searchParams.get("entry"));
  const preview = previewId ? byId.get(previewId) : undefined;
  const validPreview = preview?.parent_id === activePageId && byId.get(activePageId ?? "")?.database_schema != null ? preview : undefined;
  // The entry stays in the panel while it slides out (MIN-774).
  const shownPreview = useRetainedWhileClosing(validPreview);
  const openPage = useCallback((pageId: string, databaseId?: string) => {
    const page = byId.get(pageId);
    const parent = databaseId ? byId.get(databaseId) : page?.parent_id ? byId.get(page.parent_id) : undefined;
    const href = parent?.database_schema != null
      ? `${pageHref(projectId, parent.id)}?entry=${recordRef(pageId)}`
      : pageHref(projectId, pageId);
    const open = () => browse ? browse.onSelect(href) : openDestination(href, () => pushPagesHistory(href));
    if (validPreview) void previewFlush.current().then((saved) => { if (saved) open(); });
    else open();
  }, [projectId, byId, validPreview, openDestination, browse]);
  const leavePreview = async (extend = false) => {
    if (!(await previewFlush.current())) return;
    const href = pageHref(projectId, extend && validPreview ? validPreview.id : activePageId!);
    if (extend) openDestination(href, () => pushPagesHistory(href));
    else pushPagesHistory(href);
  };

  // A database entry open beside its table carries its page menu in the
  // panel's header; trashing it returns to the table without saving it first.
  const [previewMenuSlot, setPreviewMenuSlot] = useState<HTMLElement | null>(null);
  const previewMenu = useMemo(
    () => ({
      slot: previewMenuSlot,
      onTrashed: () => {
        if (activePageId) pushPagesHistory(pageHref(projectId, activePageId));
      },
    }),
    [previewMenuSlot, projectId, activePageId]
  );

  // Remember the last selection in the project shell, including returning to
  // the list after trashing. The project's Pages route reads it when reopened.
  useEffect(() => {
    if (activePageId) rememberLastPage(projectId, activePageId);
  }, [projectId, activePageId]);

  const create = useCallback(
    async (parentId: string | null, database = false) => {
      try {
        // The position is calculated by the SERVER (end of siblings): it is
        // the only one to see the pages that this client does not yet have.
        const page = await createPage({ parent_id: parentId, ...(database ? { database_schema: [] } : {}) });
        if (database) markDatabaseSetup(page.id);
        // It is in base, but it is not yet acquired: exit without it
        // writing a letter destroys it (lib/pages-draft.ts). Create a page
        // is not saving it.
        if (!database && !(parentId && byId.get(parentId)?.database_schema)) markDraftPage(page.id);
        if (parentId && byId.get(parentId)?.database_schema) {
          const href = `${pageHref(projectId, parentId)}?entry=${recordRef(page.id)}`;
          if (browse) browse.onSelect(href); else pushPagesHistory(href);
        } else openPage(page.id);
        void page.settled.catch((err: unknown) => {
          forgetDraftPage(page.id);
          if (window.location.pathname === pageHref(projectId, page.id)) {
            replacePagesHistory(base);
          }
          toast.error(err instanceof Error ? err.message : t("createFailed"));
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t("createFailed"));
      }
    },
    [base, createPage, openPage, projectId, t, byId, browse]
  );

  const move = useCallback(
    (dragId: string, targetId: string, mode: PageDropMode, options?: { unpin?: boolean }): boolean => {
      const move = computePageMove(pages, dragId, targetId, mode);
      // `null` = gesture without effect (on oneself) or loop: nothing to say, nothing
      // didn't move on the screen either. A favorite dropped in the regular tree
      // is still unpinned, in the same write as its move.
      const patch = options?.unpin ? { ...move, favorite: false } : move;
      if (!patch) return false;
      void updatePage(dragId, patch).catch((err: unknown) => {
        // The tree is already back in place (the cache was replayed in reverse);
        // it remains to SAY why, otherwise the gesture seems to have served no purpose.
        toast.error(
          isPageCycleError(err)
            ? t("moveCycle")
            : err instanceof Error
              ? err.message
              : t("moveFailed")
        );
      });
      return true;
    },
    [pages, updatePage, t]
  );

  /**
 * Pin/unpin, from the menu ⋯ of a line in the tree.
 *
 * The writing is optimistic like the movement (`usePagesQuery`): the line
 * jumps to the top of the bar at the second of the click. A favorite that waits for the
 * server would give a menu that closes on nothing — the gesture is too small
 * to be granted a wait.
 */
  const toggleFavorite = useCallback(
    (page: PageMenuTarget) => {
      void updatePage(page.id, { favorite: !page.favorite }).catch(
        (err: unknown) => {
          toast.error(
            err instanceof Error ? err.message : t("favoriteFailed")
          );
        }
      );
    },
    [updatePage, t]
  );

  /**
   * A page dropped among the favorites: pinned (when it was not) at the place
   * it was dropped. Usually one write; the first drop among favorites pinned
   * without a place numbers them all once (`favoritePlacement`).
   */
  const placeFavorite = useCallback(
    (pageId: string, keys: { id: string; favorite_position: string }[]) => {
      for (const { id, favorite_position } of keys) {
        const patch = id === pageId ? { favorite: true, favorite_position } : { favorite_position };
        void updatePage(id, patch).catch((err: unknown) => {
          toast.error(err instanceof Error ? err.message : t("favoriteFailed"));
        });
      }
    },
    [updatePage, t]
  );

  const trash = useCallback(
    (page: PageMenuTarget) => {
      void (async () => {
        try {
          const trashed = await trashPage(page.id);
          // Open on a page that has just gone to the trash: we go back
          // to the list rather than leaving a ghost document on the screen.
          if (activePageId === page.id) pushPagesHistory(base);
          // A NU toast, like everywhere else in the app. He wore a
          // “Cancel” button — the only one in the repository, and ringing sets it up
          // default button: among the other notifications, it does not
          // looked like nothing known. The return is not lost
          // however: the Recycle Bin appears at the bottom of the tree every second
          // where the page leaves, and restore is there in one click.
          toast.success(
            trashed > 1
              ? t("trashedWithChildren", { count: trashed })
              : t("trashed", { title: page.title || t("untitled") })
          );
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("deleteFailed"));
        }
      })();
    },
    [trashPage, activePageId, base, t]
  );

  // ⇧-click multi-selection in the tree (MIN-873). A page whose ancestor is
  // also selected goes to the trash with it, so only the topmost are sent.
  const tBulk = useTranslations("BulkActions");
  const { openIntent: openNumo } = useAssistantPanelActions();
  const pageSelection = useEntitySelection(pages);
  const selectedPages = pageSelection.selected;
  const askNumoAboutPages = () =>
    openNumo({
      source: "page",
      action: "discuss",
      projectId,
      pageContext: { projectId, ...selectedItemsPageContext("page", selectedPages) },
    });
  const notFavorite = selectedPages.filter((page) => !page.favorite);
  const favorite = selectedPages.filter((page) => page.favorite);
  const setFavorite = (targets: PageSummary[], next: boolean) => {
    for (const page of targets) {
      void updatePage(page.id, { favorite: next }).catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : t("favoriteFailed"));
      });
    }
  };
  const promotePages = usePromotePages(projectId);
  // Promoting hands the pages to Numo: not offered without AI (MIN-851).
  const numoAvailable = useNumoAvailable();
  const bulkPageActions: EntityBulkAction[] = canWrite
    ? [
        ...(numoAvailable ? [{
          id: "pages-promote",
          title: tBulk("promotePages", { count: selectedPages.length }),
          icon: <NumoIcon animated={false} className="size-4" />,
          keywords: ["promote", "issue", "ticket", "promouvoir"],
          run: () => void promotePages(selectedPages),
        }] : []),
        ...(notFavorite.length > 0
          ? [{
              id: "pages-favorite",
              title: tBulk("addPagesToFavorites", { count: notFavorite.length }),
              icon: StarIcon,
              keywords: ["favorite", "pin", "favori", "épingler"],
              run: () => setFavorite(notFavorite, true),
            }]
          : []),
        ...(favorite.length > 0
          ? [{
              id: "pages-unfavorite",
              title: tBulk("removePagesFromFavorites", { count: favorite.length }),
              icon: StarOffIcon,
              keywords: ["favorite", "unpin", "favori"],
              run: () => setFavorite(favorite, false),
            }]
          : []),
      ]
    : [];
  const trashSelectedPages = async () => {
    const selectedIds = new Set(selectedPages.map((page) => page.id));
    const roots = selectedPages.filter(
      (page) => !ancestorsOf(pages, page.id).some((ancestor) => selectedIds.has(ancestor.id)),
    );
    const results = await Promise.allSettled(roots.map((page) => trashPage(page.id)));
    const trashed = results.reduce((sum, result) => sum + (result.status === "fulfilled" ? result.value : 0), 0);
    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed > 0) toast.error(tBulk("trashFailed", { count: failed }));
    else toast.success(tBulk("trashedPages", { count: trashed }));
    if (activePageId && roots.some((page, i) => results[i].status === "fulfilled" &&
      (page.id === activePageId || ancestorsOf(pages, activePageId).some((ancestor) => ancestor.id === page.id)))) {
      pushPagesHistory(base);
    }
    pageSelection.clear();
  };

  // A project WITHOUT ANY pages keeps its column, like every collection: its
  // search and its “+” stay where they will be, and a compact scene offers the
  // first page next to the home pane that says the same.

  const sidebar = (
      <CollectionSidebar browse={browse}
        onBlankClick={pageSelection.clear}
        title={t("title")}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: t("filterPlaceholder", { count: pages.length }),
          clearLabel: tCommon("clearFilter"),
        }}
        actions={
          <>
            {/* Folds every branch back to the roots. Enabled only while a
                branch is open and the tree is a tree (a filter flattens it). */}
            {pages.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className={SIDEBAR_HEADER_ACTION_CLASS}
                    aria-label={t("collapseAll")}
                    disabled={query.trim() !== "" || !hasOpenBranch(pages, treeExpansion.expanded)}
                    onClick={treeExpansion.collapseAll}>
                    <HugeiconsIcon icon={ListChevronsDownUpIcon} className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("collapseAll")}</TooltipContent>
              </Tooltip>
            )}
            {canWrite ? (
              <PageCreateMenu onCreate={(database) => void create(null, database)} trigger={
                <Button variant="ghost" size="icon" className={SIDEBAR_HEADER_ACTION_CLASS}
                  aria-label={tCommon("create")}><HugeiconsIcon icon={Add01Icon} className="size-4" /></Button>
              } />
            ) : null}
          </>
        }
      >
        {loading ? (
          <div className="flex flex-col gap-1.5 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-7 rounded-md" />
            ))}
          </div>
        ) : pages.length === 0 ? (
          // No page in the project at all. A filter that empties the tree
          // without emptying the project is `PageTree`'s to say.
          <EmptyScene size="compact" icon={File02Icon} title={t("sidebarEmpty")} className="py-10">
            {canWrite ? (
              <PageCreateMenu onCreate={(database) => void create(null, database)} trigger={
                <Button size="sm">
                  <HugeiconsIcon icon={Add01Icon} />
                  {t("newPage")}
                </Button>
              } />
            ) : null}
          </EmptyScene>
        ) : (
          <PageTree
            projectId={projectId}
            pages={pages}
            tree={tree}
            expansion={treeExpansion}
            activePageId={activePageId}
            query={query}
            onCreateChild={(parentId) => void create(parentId)}
            onOpen={openPage}
            onPrefetch={prefetchPage}
            onMove={move}
            onTrash={trash}
            onToggleFavorite={toggleFavorite}
            onPlaceFavorite={placeFavorite}
            isPicked={browse ? undefined : pageSelection.isSelected}
            onTogglePicked={browse ? undefined : pageSelection.toggle}
          />
        )}
      </CollectionSidebar>
  );

  if (browse) return <PagePresenceProvider projectId={projectId} pageId={null}><PagePromotionProvider>{sidebar}</PagePromotionProvider></PagePresenceProvider>;

  return (
    // The PRESENCE is open here, and not in the page: the shell crosses
    // navigations, open page no (MIN-271).
    <PagePresenceProvider projectId={projectId} pageId={validPreview?.id ?? activePageId}>
    {/* One promotion registry: the tree may promote a page open beside it. */}
    <PagePromotionProvider>
    <div className="flex h-full min-h-0">
      {sidebar}

      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {/* The view's name for headings navigation (WCAG 1.3.1, 2.4.6): the
            tree's title sits in the secondary sidebar, outside <main>. */}
        <h1 className="sr-only">{activePage ? activePage.title || t("untitled") : t("title")}</h1>
        <RetainedPageDocuments projectId={projectId} pageId={activePageId} eligible={eligible} active={!validPreview}
          renderPage={(id, active) => !isUuid(id) && awaitingTree
            // A cold URL carries the page's short code, which only the tree
            // expands: mounting the page on it sent its watch and session
            // reads for a code the API does not know, then again (MIN-875).
            ? <PageDocumentSkeleton />
            : <PageView projectId={projectId} pageId={id} active={active} onNavigate={openPage} />}
          home={
          <PagesHome
            projectId={projectId}
            pages={pages}
            byId={byId}
            loading={loading}
            onCreate={(database) => void create(null, database)}
          />
          } />
      </div>
    </div>
    <PagePeekPanel
      open={!!validPreview}
      title={shownPreview?.title || tDatabase("newEntry")}
      expandLabel={tDatabase("extend")}
      onExpand={() => void leavePreview(true)}
      newTabHref={shownPreview ? pageHref(projectId, shownPreview.id) : pagesHref(projectId)}
      beforeNewTab={() => previewFlush.current()}
      onClose={() => void leavePreview()}
      actionsSlot={setPreviewMenuSlot}
    >
      {shownPreview && <PageView panel panelMenu={previewMenu} key={shownPreview.id} projectId={projectId} pageId={shownPreview.id} onNavigate={openPage} onNavigationReady={registerPreviewFlush} />}
    </PagePeekPanel>
    <BulkIssueActionsPresence>
      {selectedPages.length > 0 && (
        <BulkEntityActions
          key="bulk-page-actions"
          surface="pages"
          placeholder={tBulk("pagesPlaceholder", { count: selectedPages.length })}
          label={tBulk("selectedPages", { count: selectedPages.length })}
          count={selectedPages.length}
          actions={bulkPageActions}
          trash={canWrite ? {
            title: tBulk("trashPagesConfirm", { count: selectedPages.length }),
            onConfirm: trashSelectedPages,
          } : undefined}
          onAskNumo={askNumoAboutPages}
          onClear={pageSelection.clear}
        />
      )}
    </BulkIssueActionsPresence>
    </PagePromotionProvider>
    </PagePresenceProvider>
  );
}
