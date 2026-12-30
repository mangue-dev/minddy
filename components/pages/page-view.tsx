"use client";

import { useLastingFlag } from "@/lib/use-lasting-flag";
import { PageMentionScope } from "@/lib/page-mention-scope";
import { PAGE_COLUMN } from "@/components/pages/page-column";
import { useOptionalPagePanelActions } from "@/lib/page-panel-context";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert01Icon, Message01Icon, MoreHorizontalIcon, CheckIcon, Delete02Icon } from "@hugeicons/core-free-icons";
import { hasVisibleOpenDialog } from "@/lib/visible-overlays";

// An open PAGE (MIN-270): its header, its body, and what links them to the
// base.
//
// Each document has its own keyed React surface. The project shell can retain
// two small documents; Activity suspends their hidden effects and Tiptap
// recreates its editor. Autosave rebinds the reconciled document to that editor.
//
// The BACKUP is VERSIONED (MIN-271): each body writing says on
// which `version` it relies on, the server refuses if the page has moved, and the
// refusal is resolved by a block-by-block merger rather than by a choice. All
// this mechanism lives in `usePageAutosave` — here we just plug it in,
// display it (the recording status, the conflict banner) and give it
// the editor, the only surface capable of adopting a merged document.

import { useAppNavigation } from "@/lib/use-app-router";
import { useAppTabDeparture } from "@/lib/app-tabs-context";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStableCallback } from "@/lib/use-stable-callback";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DatabaseSkeleton, PageDocumentSkeleton } from "@/components/route-skeletons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { Editor, JSONContent } from "@tiptap/react";

import { eventKey } from "@/lib/keyboard/event-key";
import { matchesModShiftCombo } from "@/lib/keyboard/mod-combo";

import {
  discardPageOnUnload,
  fetchPageShareApi,
  updatePageOnUnload,
} from "@/lib/pages-api";
import {
  cancelDraftDiscard,
  forgetDraftPage,
  isDraftPage,
  markDraftPage,
  scheduleDraftDiscard,
} from "@/lib/pages-draft";
import { ancestorsOf, descendantIds, type Page } from "@/lib/pages";
import {
  PAGE_NAVIGATION_FRESH_MS,
  pageKey,
  pagesKey,
  usePageSurfaceReady,
  createPageSurfaceRead,
  PageWriteBasisError,
  usePagesQuery,
} from "@/lib/use-pages-query";
import { useMembersQuery } from "@/lib/use-members-query";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { commentTarget, useCommentSurface } from "@/lib/comment-focus";
import { useAuth } from "@/lib/auth-context";
import { displayName } from "@/lib/display-name";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { useContextMentions } from "@/lib/use-context-mentions";
import { useDescriptionMentions } from "@/lib/use-mention-sources";
import { PageDatabaseView } from "./page-database-view";
import { DatabaseSetupBanner } from "./database-setup-banner";
import { PageDatabaseProperties } from "./page-database-properties";
import { DatabaseMentions, type DatabaseTextMentions } from "./database-mentions-context";
import { MentionLinksProvider } from "@/components/mention-links";
import { PageEditor } from "@/components/pages/page-editor";
import { AppContentHeader } from "@/components/app-content-header";
import { usePageUploads } from "@/components/pages/page-uploads";
import {
  focusDocumentStart,
  posOfBlockId,
  revealBlock,
} from "@/components/pages/block-actions";
import { PageHeader } from "@/components/pages/page-header";
import { focusLastLine } from "@/lib/textarea-caret";
import { focusFirstLine } from "@/lib/use-title-body-link";
import { IssueActionsMenu } from "@/components/issue-context-menu";
import {
  usePageDocumentMenu,
  type PageMenuTarget,
} from "@/components/pages/page-document-actions";
import {
  PageHistorySheet,
  type PageHistoryTab,
} from "@/components/pages/page-history";
import { PageTaskSurface } from "@/components/pages/page-task-surface";
import { useShare } from "@/lib/share-context";
import { useLocalPageMetadata } from "@/components/pages/use-local-page-metadata";
import { useRegisterPagePromotionSource } from "@/components/pages/page-promotion-context";
import { useAssistantContext } from "@/lib/assistant-panel-context";
import { PageBreadcrumb } from "@/components/pages/page-breadcrumb";
import { PageCommentLayer, useDocumentBlockIds } from "@/components/pages/page-comment-layer";
import { setMarginCommentsShown, useMarginCommentsShown } from "@/lib/page-comment-margin-pref";
import { SplitButton } from "@/components/ui/split-button";
import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import type { PageCommentAnchor } from "@/components/pages/page-comment-bubble";
import { PageConflictBanner } from "@/components/pages/page-conflict-banner";
import { PageToc } from "@/components/pages/page-toc";
import { PagePresence, usePresentOn } from "@/components/pages/page-presence";
import { ProjectShareButton } from "@/components/project-share-button";
import { pageShareKey } from "@/components/pages/page-publish-dialog";
import { projectLinkQuery } from "@/lib/project-share-panel";
import { usePageActivityWarmup } from "@/lib/page-activity-cache";
import {
  pageHref,
  pagesHref,
  pushPagesHistory,
  replacePagesHistory,
} from "@/lib/pages-navigation";
import {
  afterPageCreation,
  isPageCreationPending,
} from "@/lib/page-creation-settlement";
import {
  usePageAutosave,
  type PageSaveState,
} from "@/components/pages/use-page-autosave";
import type { PagesLookup } from "@/components/pages/pages-lookup";
import { usePageCollaboration } from "@/lib/use-page-collaboration";
import { pagePath } from "@/lib/app-urls";
import { usePaletteVisit } from "@/lib/palette-visits";
import { useRecordVisitedPlace } from "@/lib/record-visited-place";
import { PageScroll } from "@/components/page-scroll";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Delay before writing, from the last keystroke. */
const SAVE_DELAY_MS = 1_000;

/** Save state and last editor, exposed as the header shortcut to versions. */
function PageStatus({
  state: saveState,
  updatedAt,
  lastEdit,
  onOpenHistory,
}: {
  state: PageSaveState;
  updatedAt: string | null;
  /** WHO wrote last, and when. Absent until name is resolved:
      a name that changes before the eyes reads like an error. */
  lastEdit: { name: string; at: string } | null;
  onOpenHistory: () => void;
}) {
  const t = useTranslations("Pages");
  const format = useFormatter();
  // A save that ends in a moment, as each keystroke starts one, stays quiet.
  const saving = useLastingFlag(saveState === "saving");
  const state: PageSaveState = saveState === "saving" && !saving ? "saved" : saveState;
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  // The two timestamps that this line knows. They are most often the
  // SAME moment — the last writing is the one just recorded —
  // but not always: writing from elsewhere moves `lastEdit` without
  // that nothing was recorded. The two pull the clock, below.
  const at = updatedAt ? new Date(updatedAt).getTime() : NaN;
  const editedAt = lastEdit ? new Date(lastEdit.at).getTime() : NaN;
  /**
   * The REFERENCE moment for relative durations, and it must never be
   * overwhelmed by what it measures.
   *
   * The clock only beats every 15 seconds: between two beats, one
   * record that has just completed has a timestamp AFTER it, and
   * the relative formatter then says “in 1 second”. The maximum reduces it to
   * “at the moment”, which is what we just did.
   */
  const now = Math.max(
    tick,
    Number.isFinite(at) ? at : 0,
    Number.isFinite(editedAt) ? editedAt : 0
  );
  // The conflict remains in this same icon, and does not become a fourth
  // thing to read: the page IS saved — it's the banner, just above
  // of the document, which contains what is to be decided.
  const label =
    state === "saving"
      ? t("saving")
      : state === "error"
        ? t("saveFailed")
        : state === "conflict"
          ? t("savedWithConflict")
          : t("saved");

  const edited = lastEdit
    ? t("lastEditedBy", {
        name: lastEdit.name,
        time: format.relativeTime(editedAt, now),
      })
    : null;

  // A share guest has no versions to open: the button leads to the comments.
  const guest = !!useShare();
  const accessibleLabel = `${guest ? t("comments") : t("historyTabVersions")} — ${label}${
    edited ? ` — ${edited}` : ""
  }`;

  return (
    <>
    {/* A live region announces its text, not an `aria-label` change, and a
        button hides its children: the state is spoken from here (4.1.3). */}
    <span role="status" className="sr-only">{label}</span>
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenHistory}
          aria-label={accessibleLabel}
          className={cn(
            // On a phone it is a header button like the others beside it,
            // its icon read at arm's length.
            "app-mobile:size-11 app-mobile:[&_svg]:size-5",
            state === "error"
              ? "text-destructive hover:text-destructive"
              : state === "conflict"
                ? "text-amber-600 hover:text-amber-600 dark:text-amber-500"
                : "text-muted-foreground hover:text-foreground"
          )}
        >
          <span aria-hidden className="flex shrink-0">
            {state === "saving" ? (
              <Spinner className="size-3.5" role={undefined} aria-label={undefined} />
            ) : state === "conflict" || state === "error" ? (
              <HugeiconsIcon icon={Alert01Icon} className="size-3.5" />
            ) : (
              <HugeiconsIcon icon={CheckIcon} className="size-3.5" />
            )}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end">
        <span>{label}</span>
        {edited ? (
          <span className="ml-1.5 text-muted-foreground">{edited}</span>
        ) : null}
      </TooltipContent>
    </Tooltip>
    </>
  );
}

/** An empty body, or one that only has an empty paragraph — what a page renders
    that we have just created, whatever the path by which we created it. */
function isEmptyDoc(content: unknown): boolean {
  const blocks = (content as { content?: unknown[] } | null)?.content;
  if (!Array.isArray(blocks) || blocks.length === 0) return true;
  if (blocks.length > 1) return false;
  const only = blocks[0] as { type?: string; content?: unknown[] };
  return only?.type === "paragraph" && !only.content?.length;
}

/**
 * The shell that makes the SURFACE remountable (MIN-277).
 *
 * Restore a version rewrites the body and advances the `version`: the
 * displayed document and the counter on which the recording is based are
 * then both expire, and tiptap does not reread its `content`. Rather than
 * to catch both by hand, we go back up - exactly what a
 * navigation from one page to another.
 */
/** Where a page open in the side panel puts its menu: the panel's header
    owns the slot, and trashing the page closes the panel instead of leaving
    the screen underneath. */
export interface PanelMenu {
  slot: HTMLElement | null;
  onTrashed: () => void;
}

/** The side panel's closing animation, before the history unmounts. */
const HISTORY_CLOSE_MS = 400;

/** A page: its surface, inside the scope that offers share guests to mention. */
export function PageView(props: Parameters<typeof PageViewRoot>[0]) {
  return (
    <PageMentionScope.Provider value>
      <PageViewRoot {...props} />
    </PageMentionScope.Provider>
  );
}

function PageViewRoot({
  projectId,
  pageId,
  onNavigate,
  onNavigationReady,
  active = true,
  panel = false,
  panelMenu,
}: {
  projectId: string;
  pageId: string;
  onNavigate?: (pageId: string, databaseId?: string) => void;
  onNavigationReady?: (flush: () => Promise<boolean>) => void;
  active?: boolean;
  panel?: boolean;
  panelMenu?: PanelMenu;
}) {
  const [reload, setReload] = useState(0);
  return (
    <PageSurface
      key={reload}
      projectId={projectId}
      pageId={pageId}
      active={active}
      panel={panel}
      panelMenu={panelMenu}
      onNavigate={onNavigate}
      onNavigationReady={onNavigationReady}
      onRestored={() => setReload((n) => n + 1)}
    />
  );
}

function PageSurface({
  projectId,
  pageId,
  onRestored,
  onNavigate,
  onNavigationReady,
  active = true,
  panel = false,
  panelMenu,
}: {
  projectId: string;
  pageId: string;
  panelMenu?: PanelMenu;
  /** A version has just been put back in place: the surface is going back up. */
  onRestored: () => void;
  onNavigate?: (pageId: string, databaseId?: string) => void;
  onNavigationReady?: (flush: () => Promise<boolean>) => void;
  active?: boolean;
  panel?: boolean;
}) {
  const t = useTranslations("Pages");
  const tCommon = useTranslations("Common");
  const tPublish = useTranslations("PublishPage");
  const tDatabase = useTranslations("PageDatabase");
  const shareViewer = useShare();
  usePaletteVisit("wiki", active ? pageId : null);
  useRecordVisitedPlace(active && !shareViewer ? pagePath(projectId, pageId) : null);
  const queryClient = useQueryClient();
  const { siteName } = useRuntimeConfig();
  const { user } = useAuth();
  const {
    pages,
    byId,
    loading: pagesLoading,
    updatePage,
    previewPage,
    createPage,
    duplicatePage,
    trashPage,
    discardPage,
    restorePage,
  } = usePagesQuery(projectId);
  const pagesLoaded = !pagesLoading;
  const { members, loading: membersLoading } = useMembersQuery(projectId, true);
  // Project readers (MIN-693) read the page: no editing, no document writes.
  const { canWrite, canComment } = useProjectCapabilities(projectId);
  const pagePanel = useOptionalPagePanelActions();
  const present = usePresentOn(pageId);
  // The page's own sub-pages come first in its "@" menu.
  const subpageIds = useMemo(
    () => pages.filter((page) => page.parent_id === pageId).map((page) => page.id),
    [pages, pageId]
  );
  const mentionSources = useContextMentions(
    useDescriptionMentions(projectId, members),
    { subject: "page", subpages: subpageIds }
  );
  const mentions = useMemo(
    () => ({
      items: () => mentionSources.options,
      onQuery: mentionSources.onQuery,
      scan: mentionSources.scan,
    }),
    [mentionSources]
  );
  // The database's text cells read the same sources through a handle that
  // never changes, so loading them renders no cell again (MIN-1187).
  const latestMentions = useRef(mentionSources);
  useEffect(() => {
    latestMentions.current = mentionSources;
  }, [mentionSources]);
  const databaseMentions = useMemo<DatabaseTextMentions>(() => ({
    items: () => latestMentions.current.options,
    onQuery: () => latestMentions.current.onQuery?.(),
    label: (type, id, meta) => latestMentions.current.links?.label?.(type, id, meta) ?? null,
  }), []);

  // Display an accepted, scoped body immediately. Mount validation still
  // acquires the fresh write basis unless explicit preparation supplied it.
  const surfaceRead = useMemo(() => createPageSurfaceRead(queryClient, projectId, pageId), [queryClient, projectId, pageId]);
  const {
    data: cachedPage,
    dataUpdatedAt,
    isPending,
    isFetchedAfterMount,
    error: queryError,
  } = useQuery({
    queryKey: pageKey(pageId),
    queryFn: surfaceRead.queryFn,
    staleTime: PAGE_NAVIGATION_FRESH_MS,
    refetchOnMount: (query) =>
      !query.state.isInvalidated && surfaceRead.canUsePrepared(query.state.data as Page | undefined, query.state.dataUpdatedAt) ? false : "always",
  });
  const page = cachedPage?.id === pageId && cachedPage.project_id === projectId && cachedPage.version > 0
    ? cachedPage : undefined;
  // Optimistic setQueryData clears Query.error without validating access. Keep
  // read failures visible until an actual accepted response repairs this surface.
  const lastReadError = useRef<unknown>(undefined);
  const hadReadError = useRef(false);
  surfaceRead.observeFailure(queryError);
  const observedError = queryError ?? surfaceRead.failure();
  if (observedError) lastReadError.current = observedError;
  else if (surfaceRead.hasAccepted(page)) lastReadError.current = undefined;
  const error = observedError ?? lastReadError.current;
  if (error) hadReadError.current = true;
  const readyForThisSurface = usePageSurfaceReady(
    pageId,
    dataUpdatedAt,
    isFetchedAfterMount && surfaceRead.hasAccepted(page),
    queryClient.getQueryState(pageKey(pageId))?.isInvalidated,
    surfaceRead.canUsePrepared(page, dataUpdatedAt),
  );

  const warmPageActivity = usePageActivityWarmup(projectId, pageId, page);

  // The LIST line is the source of the displayed title and icon: it is
  // it that the sidebar, the breadcrumbs and the subpage block read, and the
  // three must move from the first letter typed here.
  //
  // As soon as you type, on the other hand, it is THIS component which is authentic. Without this,
  // the response of a PATCH left a second earlier rewritten in the field
  // title BEFORE the last letters — a quick typing was seen returning
  // backwards with each recording. That precedence lasts only until the save
  // is acknowledged (see `useLocalPageMetadata` below).
  const summary = byId.get(pageId);

  /* ── The live session (MIN-688) ─────────────────────────────────────────
     Body and title are edited together with every collaborator, Numo and the
     MCP: steps go to the page's operation authority and come back in order,
     with each collaborator's caret. When the session cannot start, the surface
     falls back to the snapshot saving below — which the server routes through
     the same authority, so the others still see those edits live. */
  const collaboration = usePageCollaboration({
    projectId,
    pageId,
    userId: user?.id ?? null,
    canWrite,
    active,
    members,
    onRefused: () => toast.error(t("liveEditRefused")),
    onFatal: () => toast.error(t("saveFailed")),
  });
  const live = collaboration.status === "ready";
  const liveTitle = live ? collaboration.title : null;

  /* ── The title and body, sewn on the keyboard ─────────────────────────── */
  //
  // The title is a separate field, but for those writing it is the line above
  // of the first line of the body: ⌫ at the very beginning of the document goes
  // back to the END of the title, ↑ from its first line to the title's last
  // line at the same x, and ↓ from the title goes back down to the body, at the
  // same x too (MIN-756). The "document" half of the passage lives in
  // title-bridge.ts; it is here that it joins the field, the only place that
  // holds both.
  const titleFieldRef = useRef<HTMLTextAreaElement | null>(null);
  const focusTitle = useCallback((x?: number) => {
    const field = titleFieldRef.current;
    if (field) focusLastLine(field, x);
  }, []);

  /* ── Writing, grouped and VERSIONED (MIN-271) ──────────────────────── */
  const editorRef = useRef<Editor | null>(null);
  // Images and files pasted or dropped in the body (MIN-280). Mounted
  // here, with the editor, because this is where the project, the page and the
  // publisher's ref — a successful submission must find its block.
  const uploads = usePageUploads(projectId, pageId, editorRef);
  // ↓ DOWN — the cursor goes to the first line of the body, as it is.
  const focusBodyStart = useCallback((x?: number) => {
    const editor = editorRef.current;
    if (editor) focusFirstLine(editor, x);
  }, []);
  // Enter OPENS a line, like anywhere else in the document: one line
  // empty at the head of the body, cursor inside (see `focusDocumentStart`).
  const openBodyLine = useCallback(() => {
    const editor = editorRef.current;
    if (editor) focusDocumentStart(editor);
  }, []);
  const onSaveError = useCallback(
    (err: unknown) => {
      toast.error(err instanceof Error && !(err instanceof PageWriteBasisError) ? err.message : t("saveFailed"));
    },
    [t]
  );
  const autosave = usePageAutosave({
    pageId,
    page,
    // Cached display captures a local draft; only a validated base authorizes
    // its merged, versioned write. A flush joins the ordinary mounted read.
    fresh: readyForThisSurface && !error && (!hadReadError.current || surfaceRead.hasAccepted(page)),
    acquireFresh: surfaceRead.acquire,
    readError: error,
    delayMs: SAVE_DELAY_MS,
    save: updatePage,
    editorRef,
    onError: onSaveError,
    collaborative: live,
  });
  const { schedule, flush: flushSnapshot, takePending, resumeEditor } = autosave;
  // Once every local write is acknowledged, the list line takes over again
  // (MIN-704), so a later rename from elsewhere reaches this header.
  const [edited, setEdited] = useLocalPageMetadata(autosave);
  const title = liveTitle?.value ?? edited.title ?? summary?.title ?? page?.title ?? "";
  // The sidebar row and the app tab follow the live title as it changes, from
  // this keyboard or a teammate's. The value read on opening is the server's.
  const liveTitleValue = active ? liveTitle?.value ?? null : null;
  const shownLiveTitle = useRef<string | null>(null);
  useEffect(() => {
    const previous = shownLiveTitle.current;
    shownLiveTitle.current = liveTitleValue;
    if (liveTitleValue === null || previous === null || previous === liveTitleValue) return;
    previewPage(pageId, { title: liveTitleValue });
  }, [liveTitleValue, pageId, previewPage]);
  const icon =
    // The list line when there is one, even without an icon: falling back to
    // the loaded page would keep an icon someone else just removed.
    edited.icon !== undefined ? edited.icon : (summary ? summary.icon : page?.icon ?? null);
  const collaborationFlush = collaboration.flush;
  // Everything this surface still has to save: metadata through the PATCH,
  // body and title through the live session.
  const flush = useCallback(async () => {
    await flushSnapshot();
    await collaborationFlush();
  }, [flushSnapshot, collaborationFlush]);
  const autosaveBeforeNavigation = autosave.flushBeforeNavigation;
  const flushBeforeNavigation = useCallback(async () => {
    const saved = await autosaveBeforeNavigation();
    return (await collaborationFlush()) && saved;
  }, [autosaveBeforeNavigation, collaborationFlush]);

  /* ── Departure: write, or act as if nothing had happened ───────────────
     Leave the page WRITE what remained — otherwise, type then click immediately
     on another page in the tree loses the last second of typing.
     Unless the page is a DRAFT that remains empty (lib/pages-draft.ts): it
     has just been created, nothing has been put into it, and there should be nothing left.
     What we read when dismantling goes through refs: at this moment there is no longer
     rendering, and the editor can already be unmounted. */
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useAppTabDeparture(flushBeforeNavigation);
  useEffect(() => { onNavigationReady?.(flushBeforeNavigation); }, [onNavigationReady, flushBeforeNavigation]);
  const titleRef = useRef(title);
  titleRef.current = title;
  // Promoting this page from any menu first writes what this editor holds.
  useRegisterPagePromotionSource(pageId, {
    title: () => titleRef.current,
    prepare: flushBeforeNavigation,
  });
  const iconRef = useRef(icon);
  iconRef.current = icon;
  const contentRef = useRef<unknown>(null);
  useEffect(() => {
    if (page) contentRef.current = page.content;
  }, [page]);
  const discardRef = useRef(discardPage);
  discardRef.current = discardPage;

  /** Nothing has been written on this page since we created it. */
  const stillBlank = useCallback(
    () =>
      isDraftPage(pageId) &&
      !titleRef.current.trim() &&
      !iconRef.current &&
      isEmptyDoc(contentRef.current),
    [pageId]
  );
  const blankRef = useRef(stillBlank);
  blankRef.current = stillBlank;

  useEffect(() => {
    // Here we are: nothing that was programmed in the previous dismantling should
    // succeed. This is what makes destruction safe in Strict Mode, where React
    // disassemble and reassemble immediately (see lib/pages-draft.ts).
    cancelDraftDiscard(pageId);
    return () => {
      if (blankRef.current()) {
        scheduleDraftDiscard(pageId, () => void discardRef.current(pageId));
        return;
      }
      // Written: it is no longer a draft, and it will not become one again.
      forgetDraftPage(pageId);
      void flushRef.current();
    };
  }, [pageId]);

  // The tab that leaves (refresh, close, external navigation).
  //
  // `pagehide` is the only event we can count on — `beforeunload`
  // does not always trigger on mobile, and at that time a `fetch`
  // ordinary dies with the document. Hence the writing `keepalive`, which starts
  // without being expected: without it, the last second of the shot was
  // lost and the page reopened to its previous version.
  //
  // `visibilitychange` completes the table: move to another written tab
  // right away, with a normal PATCH, rather than waiting for a response that may
  // never arrive.
  const collaborationBeacon = collaboration.beacon;
  const collaborationUnsaved = collaboration.hasUnsavedChanges;
  useEffect(() => {
    const onHide = () => {
      // Same rule as for disassembly: an empty draft does not go to base, it
      // fades away. `takePending` is not called — there is nothing to write.
      if (blankRef.current()) {
        forgetDraftPage(pageId);
        afterPageCreation(pageId, () =>
          discardPageOnUnload(projectId, pageId)
        );
        return;
      }
      const patch = takePending();
      if (patch) {
        afterPageCreation(pageId, () =>
          updatePageOnUnload(projectId, pageId, patch)
        );
      }
      // Live steps leave with keepalive too. Delivery is not confirmation:
      // the unsaved-work guard below still warns while they are pending.
      collaborationBeacon();
    };
    const onVisibility = () => {
      if (
        document.visibilityState === "hidden" &&
        !isPageCreationPending(pageId)
      ) {
        void flushRef.current();
      }
    };
    const protectLive = (event: BeforeUnloadEvent) => {
      if (!collaborationUnsaved()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", protectLive);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", protectLive);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [projectId, pageId, takePending, collaborationBeacon, collaborationUnsaved]);

  // ⌘S / Ctrl+S now writes, as in the notebook. The recording is
  // already automatic: what the gesture brings is not safeguarding, it is
  // to SEE it — the reflex is too ingrained for us to leave the browser
  // respond for him through his “save page” box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        active && (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        eventKey(event) === "s"
      ) {
        event.preventDefault();
        void flushRef.current();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active]);

  /* ── Body subpages (MIN-272) ───────────────────────────────── */
  //
  // The same information is carried in two places: `parent_id` in base, and the
  // `subpage` block in this document. The column makes the truth, the block is
  // a view — and it is here that the view comes back down to the truth.
  const base = pagesHref(projectId);
  const openDestination = useAppNavigation();
  const openPage = useCallback(
    (id: string) => {
      if (onNavigate) onNavigate(id);
      else {
        const href = pageHref(projectId, id);
        openDestination(href, () => pushPagesHistory(href));
      }
    },
    [projectId, onNavigate, openDestination]
  );
  // A stable handler keeps the memoized database view (150 rows of menus,
  // tooltips and cell editors) out of this page's own re-renders (MIN-875).
  const openDatabaseEntry = useStableCallback((id: string) => onNavigate ? onNavigate(id, pageId) : openPage(id));

  const lookup = useMemo<PagesLookup>(
    () => ({
      ready: pagesLoaded,
      get: (id) => {
        const row = byId.get(id);
        return row ? { id: row.id, title: row.title, icon: row.icon } : undefined;
      },
      href: (id) => `${base}/${id}`,
      navigate: openPage,
      create: async () => {
        try {
          const child = await createPage({ parent_id: pageId });
          await child.settled;
          return child.id;
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("createFailed"));
          return null;
        }
      },
      // Under a page, never under a database, and by a member: the import that
      // fills it is not open to the guests of a share.
      createDatabase: !canWrite || shareViewer || byId.get(pageId)?.database_schema != null ? undefined : async ({ title, table }) => {
        const progress = toast.loading(t("tableConverting"));
        let created: string | null = null;
        try {
          const { planTableImport, importTable } = await import("@/lib/database-import/from-table");
          const plan = planTableImport(table, (number) => t("tableColumnName", { number }));
          const database = await createPage({ parent_id: pageId, title, database_schema: [] });
          created = database.id;
          const { database_revision } = await database.settled;
          await importTable({ projectId, databaseId: created, revision: database_revision ?? 0 }, plan);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: pagesKey(projectId) }),
            queryClient.invalidateQueries({ queryKey: pageKey(created) }),
          ]);
          return created;
        } catch (err) {
          // The table is still there: an empty database beside it is noise.
          if (created) await trashPage(created).catch(() => {});
          const reason = err instanceof Error ? err.message : "";
          toast.error(t("tableConvertFailed"), {
            description:
              reason === "importLongText" ? tDatabase("importLongText")
                : reason === "importInvalidMapping" ? t("tableTooWide")
                  : reason === "importFailed" ? undefined : reason,
          });
          return null;
        } finally {
          toast.dismiss(progress);
        }
      },
      opened: (id) => {
        // The mention has just been placed in THIS document: we write it
        // BEFORE the subpage opens. Without this `flush`, a navigation unmounts
        // the editor with, in the draft, a mention no one has recorded yet —
        // the subpage exists, its link in the parent does not.
        // The subpage opens in the side panel, beside the page it was written
        // from, so writing goes on here; the panel's “Expand” reaches the full
        // page. A page created from the sidebar still opens in full.
        void flushRef.current().finally(() =>
          pagePanel ? pagePanel.openPage(projectId, id) : openPage(id));
      },
      duplicate: async (id) => {
        try {
          const copy = await duplicatePage(id);
          void copy.settled.then(() => toast.success(t("duplicated"))).catch((error: unknown) =>
            toast.error(error instanceof Error ? error.message : t("duplicateFailed")));
          return copy.id;
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("duplicateFailed"));
          return null;
        }
      },
      restore: async (id) => {
        try {
          await restorePage(id);
          toast.success(t("restored"));
          return true;
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("restoreFailed"));
          return false;
        }
      },
    }),
    [pagesLoaded, byId, base, canWrite, shareViewer, createPage, duplicatePage, trashPage, pageId, restorePage, openPage, pagePanel, projectId, queryClient, t, tDatabase]
  );

  /* ── Delete block moves page to trash ─────────────────────── */
  //
  // The behavior of Notion, deliberately retained against “detach”: when
  // we delete the link to a subpage, this is most often what we want
  // delete the subpage. Letting her live would make her survive in a
  // sidebar that we don't look at all the time, without ever seeing it.
  //
  // What makes this choice tenable is the trash: nothing is destroyed,
  // everything comes back for 30 days (MIN-266). And what makes it honest is
  // that the confirmation announces the REAL account — the page we see and all its
  // descendants, who leave with her without being on screen.
  const [pendingTrash, setPendingTrash] = useState<string[] | null>(null);
  const pendingCount = useMemo(() => {
    if (!pendingTrash) return 0;
    const gone = new Set<string>();
    for (const id of pendingTrash) {
      gone.add(id);
      for (const child of descendantIds(pages, id)) gone.add(child);
    }
    return gone.size;
  }, [pendingTrash, pages]);

  const onSubpagesRemoved = useCallback(
    (ids: string[]) => {
      // An ORPHAN block that is deleted does not ask anyone for anything: its page
      // is already no longer there, there is only text to remove.
      const live = ids.filter((id) => byId.has(id));
      if (live.length === 0) return;
      setPendingTrash(live);
    },
    [byId]
  );

  // Confirm closes the box, and Radix announces any closure of the same
  // way. Without this mark, “yes” would go back the way of “no”
  // and undo the deletion that we have just accepted.
  const decided = useRef(false);

  const cancelTrash = useCallback(() => {
    setPendingTrash(null);
    // The block is ALREADY part of the document when the question arises: the
    // detection notices a deletion, it does not intercept it (there is a
    // dozen ways to delete a block, and intercept them one by one
    // it's forgetting). To cancel is therefore to undo — and the box being
    // modal, the undone gesture is indeed the last.
    editorRef.current?.commands.undo();
  }, []);

  const confirmTrash = useCallback(() => {
    const ids = pendingTrash;
    decided.current = true;
    setPendingTrash(null);
    if (!ids) return;
    void (async () => {
      try {
        let trashed = 0;
        for (const id of ids) trashed += await trashPage(id);
        toast.success(
          trashed > 1
            ? t("trashedWithChildren", { count: trashed })
            : t("trashedOne")
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t("deleteFailed"));
      }
    })();
  }, [pendingTrash, trashPage, t]);

  /* ── Who wrote last, and history (MIN-277) ────────────────── */
  //
  // On a ticket, no one asks for it; on the doc, this is the line that
  // makes one believe a page. The name comes from the MEMBERS of the project, already charged
  // for mentions and presence — never the raw email (lib/display-name).
  const [historyOpen, setHistoryOpen] = useState(false);
  // Mounted on demand (it may render a second editor), and kept past its
  // closing so the panel slides out instead of vanishing.
  const [historyMounted, setHistoryMounted] = useState(false);
  useEffect(() => {
    if (historyOpen) {
      setHistoryMounted(true);
      return;
    }
    const timer = setTimeout(() => setHistoryMounted(false), HISTORY_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [historyOpen]);
  const [historyTab, setHistoryTab] = useState<PageHistoryTab>("activity");
  const [historyRequest, setHistoryRequest] = useState(0);
  const openHistory = useCallback((tab: PageHistoryTab) => {
    setHistoryTab(tab);
    setHistoryRequest((n) => n + 1);
    setHistoryOpen(true);
  }, []);
  // ⇧C (MIN-803): the page thread lives in the Activity tab, mounted on demand.
  useCommentSurface(canComment ? commentTarget("page", pageId) : null, () =>
    openHistory("activity")
  );
  const lastWriterId =
    summary?.updated_by ?? page?.updated_by ?? summary?.created_by ?? page?.created_by ?? null;
  const lastWriterKind = summary?.updated_kind ?? page?.updated_kind ?? "human";
  const lastGuestId = (summary ?? page)?.updated_by
    ? null : (summary?.updated_guest_id ?? page?.updated_guest_id ?? null);
  const lastGuestName = [summary, page].find((source) =>
    source?.updated_guest_id === lastGuestId)?.updated_guest_name ?? null;
  const shareGuestMode = !!shareViewer;
  // A link that only reads has no thread to open and no one to follow: its
  // reader gets neither the comments nor who edited last.
  const readOnlyLink = shareViewer?.access === "read";
  const shareGuest = shareViewer?.guest ?? null;
  const lastEditName = useMemo(() => {
    // An agent entry carries the id of the account that authorized it; we don't
    // don't show — that's Minddy's whole identity rule.
    if (lastWriterKind === "agent") return siteName;
    // A share guest wrote last (MIN-1065): the page answers carry their name.
    if (lastGuestId) {
      const name = shareGuest?.id === lastGuestId ? shareGuest.name : lastGuestName;
      return name ? tCommon("guestName", { name }) : t("someone");
    }
    if (!lastWriterId) return null;
    // We wait for the members rather than writing “Someone” for a second then
    // the real name: a name that changes before the eyes reads like an error.
    if (membersLoading) return null;
    const member = members.find((m) => m.user_id === lastWriterId);
    // Leaving the project, or account deleted: the DATE remains the useful half of the
    // line, and “Someone” doesn’t claim anything false.
    return (member && displayName(member, "")) || t("someone");
  }, [members, membersLoading, lastWriterId, lastWriterKind, lastGuestId, lastGuestName, shareGuest, siteName, t, tCommon]);
  const lastEditAt =
    autosave.savedAt ?? summary?.updated_at ?? page?.updated_at ?? null;

  /* ── The way here ─────────────────────── ──────────────────────── */
  //
  // `ancestorsOf` goes back from the nearest to the root; breadcrumbs read
  // in the other direction. It is empty on a root page, and the component does not render
  // then nothing at all.
  const trail = useMemo(
    () => ancestorsOf(pages, pageId).reverse(),
    [pages, pageId]
  );

  /* ── The same page menu as the sidebar tree ───────────────────────────── */
  const createChildFromMenu = useCallback(
    (parentId: string) => {
      void (async () => {
        try {
          const child = await createPage({ parent_id: parentId });
          if (!byId.get(parentId)?.database_schema) markDraftPage(child.id);
          void child.settled.catch((err: unknown) => {
            forgetDraftPage(child.id);
            if (window.location.pathname === pageHref(projectId, child.id)) {
              replacePagesHistory(base);
            }
            toast.error(err instanceof Error ? err.message : t("createFailed"));
          });
          void flushRef
            .current()
            .finally(() => onNavigate && byId.get(parentId)?.database_schema != null ? onNavigate(child.id, parentId) : openPage(child.id));
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("createFailed"));
        }
      })();
    },
    [base, createPage, openPage, projectId, t, byId, onNavigate]
  );

  const toggleFavoriteFromMenu = useCallback(
    (target: PageMenuTarget) => {
      void updatePage(target.id, { favorite: !target.favorite }).catch(
        (err: unknown) => {
          toast.error(err instanceof Error ? err.message : t("favoriteFailed"));
        }
      );
    },
    [t, updatePage]
  );

  const trashFromMenu = useCallback(
    (target: PageMenuTarget) => {
      void (async () => {
        try {
          const trashed = await trashPage(target.id);
          // In the side panel the page underneath stays: only the panel goes.
          if (panelMenu) panelMenu.onTrashed();
          else pushPagesHistory(base);
          toast.success(
            trashed > 1
              ? t("trashedWithChildren", { count: trashed })
              : t("trashed", { title: target.title || t("untitled") })
          );
        } catch (err) {
          toast.error(err instanceof Error ? err.message : t("deleteFailed"));
        }
      })();
    },
    [base, t, trashPage, panelMenu]
  );

  const documentMenu = usePageDocumentMenu({
    projectId,
    pages,
    onCreateChild: createChildFromMenu,
    onToggleFavorite: toggleFavoriteFromMenu,
    onTrash: trashFromMenu,
  });
  const pageRef = useMemo<PageMenuTarget>(
    () => ({
      id: pageId,
      title,
      favorite: summary?.favorite ?? page?.favorite ?? false,
    }),
    [pageId, title, summary?.favorite, page?.favorite]
  );

  // The page's menu: in the header of a full page, and in the side panel's
  // own header (between Expand and Close) when the page is open there.
  const pageMenu = (
    <IssueActionsMenu
      searchable={false}
      // The key is ONLY displayed there: ⌘⇧L aims at the open page, which is
      // this one and not the tree line we are flying over.
      actions={documentMenu.actionsFor(pageRef, { shortcut: true })}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-foreground"
          aria-label={t("pageOptions")}
        >
          <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
        </Button>
      }
    />
  );

  /* ── ⌘⇧L: copy this page's link ─────────────────────────────────── */
  //
  // Notion's gesture, and for the same reason: handing over the page you are
  // reading is too frequent to go through a menu. It copies the same link as
  // the menu's Copy → Copy link.
  //
  // ⇧ IS MANDATORY, and not for looks: on a Mac the address bar takes a bare
  // ⌘L at the browser level, before the document, so its `keydown` never
  // arrives (verified on PR 67). The neighbors use ⌘⇧ for the same reason
  // (⌘⇧D, dictation, lib/create-context.tsx).
  //
  // It needs no particular focus: the listener sits on `window`, in capture,
  // and the caret may be in the editor, in the title or nowhere — the page
  // on screen is the one copied.
  //
  // `copyLinkRef`: the listener is not resubscribed on every keystroke in the
  // title, which renews `pageRef`.
  const copyLinkRef = useRef<() => void>(() => {});
  copyLinkRef.current = () => documentMenu.copyLink(pageRef, "shortcut");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!active || !matchesModShiftCombo(event, "l")) return;
      // A dialog owns the screen: the page behind it is not the one in view.
      if (hasVisibleOpenDialog()) return;
      event.preventDefault();
      copyLinkRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active]);

  /* ── What Numo sees when you are on this page ─────────────────────── */
  //
  // The open page becomes the ambient context of the assistant (MIN-273): “do
  // tickets on this page”, “corrects this paragraph” are then resolved
  // without having to name it, and Numo has the tools to read and write it.
  //
  // The title goes with the id: the pill says it without rereading the page, and the prompt
  // can name it before the first tool call. This is the DISPLAYED title, so
  // the one we may have just typed.
  // A database also says so, for the composer's suggestions only.
  const pageDatabase = (page ?? summary)?.database_schema != null;
  useAssistantContext(
    useMemo(
      () => active
        ? ({ projectId, pageId, pageTitle: title, pageIcon: icon, ...(pageDatabase ? { pageDatabase: true as const } : {}) })
        : null,
      [active, projectId, pageId, title, icon, pageDatabase]
    )
  );

  /* ── The floating table of contents ─────────────────────────────────── */
  //
  // It needs TWO things that the body does not provide on its own:
  // the editor instance (to read the titles and follow them when typing) and
  // the container that scrolls (to know where we are, and to get there).
  const scrollRef = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const onEditor = useCallback((next: Editor | null) => {
    if (next && !next.isDestroyed) resumeEditor();
    setEditor(next);
  }, [resumeEditor]);

  /* ── Comment on a passage (MIN-282) ───────────────────────────────────── */
  //
  // The selection bubble renders the block and extracts it; the layer opens on it
  // wire panel, next to the block. The state lives HERE because it connects two
  // children who don't know each other — the editor and the layer.
  const [draftAnchor, setDraftAnchor] = useState<PageCommentAnchor | null>(null);
  const onComment = useCallback((anchor: PageCommentAnchor) => {
    setDraftAnchor(anchor);
  }, []);
  const clearDraftAnchor = useCallback(() => setDraftAnchor(null), []);
  // Threads beside the text: whether this page could show them, and whether
  // this browser wants them (a local preference, for every page).
  const [marginAvailable, setMarginAvailable] = useState(false);
  const commentsBeside = useMarginCommentsShown();
  // The blocks on screen, for the activity panel to tell a live thread from a
  // detached one without waiting for the next load of the page.
  const liveBlockIds = useDocumentBlockIds(editor);

  /* ── The anchor of a block ───────────────────────────────────────────── */
  /** Margin above the block targeted by an anchor, once arrived. */
  const ANCHOR_MARGIN = 96;
  const bodyRef = useRef<HTMLDivElement>(null);
  const loaded = !!page;
  useEffect(() => {
    if (!loaded) return;
    const id = window.location.hash.slice(1);
    if (!id) return;
    // After painting: the targeted block only exists in the DOM once it has been
    // document mounted by tiptap, which arrives one step after the response.
    let unflash: (() => void) | null = null;
    const handle = requestAnimationFrame(() => {
      const view = editor;
      const container = scrollRef.current;
      if (!view || !container) return;
      // The anchor resolves to the DOCUMENT, not the DOM: blink
      // is a ProseMirror decoration, which is placed on a POSITION (cf.
      // block-flash.ts). The gesture is then exactly that of the table of
      // matters — only one path, only one place to go wrong.
      const pos = posOfBlockId(view, id);
      if (pos === null) return;
      unflash = revealBlock(view, container, pos, ANCHOR_MARGIN);
    });
    return () => {
      cancelAnimationFrame(handle);
      unflash?.();
    };
  }, [loaded, pageId, editor]);

  const saveState: PageSaveState = !live ? autosave.state
    : autosave.state === "error" || collaboration.saveState === "error" ? "error"
      : autosave.state === "saving" || collaboration.saveState === "saving" ? "saving"
        : autosave.state === "conflict" || collaboration.conflicts.length > 0 ? "conflict"
          : "saved";

  if (error) {
    return (
      <p className="px-6 py-16 text-center text-sm text-muted-foreground">
        {error instanceof Error ? error.message : t("loadFailed")}
      </p>
    );
  }

  // Network reconciliation does not hide an accepted body. Autosave separately
  // waits for its fresh basis, preserving immediate typing in the local overlay.
  // The editor is built on the session's snapshot: wait for it (or for its
  // failure, which falls back to the snapshot editor) rather than remounting.
  // A database renders no editor, so it does not wait for the live session.
  const isDatabase = (page ?? summary)?.database_schema != null;
  if (isPending || !page || (collaboration.status === "loading" && !isDatabase)) {
    // The same skeleton as the route's loading state: no spinner over it. The
    // page list already says when the page is a database.
    return summary?.database_schema != null
      ? <DatabaseSkeleton panel={!!panel} />
      : <PageDocumentSkeleton panel={!!panel} />;
  }

  return (
    <div data-page-surface-id={pageId} className="relative flex min-h-0 flex-1 flex-col">
      {/* A structural, non-scrolling header: breadcrumb on the left; presence,
          versions, comments, and document actions on the right. */}
      {!panel && <AppContentHeader contentClassName="gap-2">
        {/* The breadcrumb's links carry 4px of their own padding. */}
        <div className="ml-1 flex min-w-0 flex-1 items-center">
          <PageBreadcrumb
            trail={trail}
            hrefFor={(id) => `${base}/${id}`}
            onNavigate={openPage}
          />
        </div>
        {/* Desktop-sized icon buttons grow to a finger's size on touch screens. */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 pointer-coarse:gap-1">
          <PagePresence userIds={present} members={members} />
          {!readOnlyLink && <PageStatus
            state={saveState}
            updatedAt={autosave.savedAt ?? summary?.updated_at ?? page.updated_at}
            lastEdit={
              lastEditName && lastEditAt
                ? { name: lastEditName, at: lastEditAt }
                : null
            }
            onOpenHistory={() => openHistory(shareGuestMode ? "activity" : "versions")}
          />}
          {/* Where this page could show its threads beside the text, the
              button also offers that choice (lib/page-comment-margin-pref.ts). */}
          {!readOnlyLink && <Tooltip disableHoverableContent>
            <TooltipTrigger asChild>
              {marginAvailable ? (
                <SplitButton
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("comments")}
                  actionClassName="text-muted-foreground hover:text-foreground"
                  triggerClassName="text-muted-foreground hover:text-foreground"
                  menuLabel={t("commentOptions")}
                  onMouseEnter={warmPageActivity}
                  onFocus={warmPageActivity}
                  onClick={() => openHistory("activity")}
                  menu={
                    <DropdownMenuCheckboxItem
                      checked={commentsBeside}
                      onCheckedChange={(checked) => setMarginCommentsShown(checked === true)}
                    >
                      {t("showCommentsBeside")}
                    </DropdownMenuCheckboxItem>
                  }
                >
                  <HugeiconsIcon icon={Message01Icon} className="size-3.5" />
                </SplitButton>
              ) : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("comments")}
                  className="text-muted-foreground hover:text-foreground"
                  onMouseEnter={warmPageActivity}
                  onFocus={warmPageActivity}
                  onClick={() => openHistory("activity")}
                >
                  <HugeiconsIcon icon={Message01Icon} className="size-3.5" />
                </Button>
              )}
            </TooltipTrigger>
            <TooltipContent side="bottom">{t("comments")}</TooltipContent>
          </Tooltip>}
          {/* The one "Share" of a page (MIN-1089): inviting into the project,
              and this page's link for members who can write, as in the menu.
              The faces stay those of this page, on the left of the group. */}
          {!shareGuestMode && (
            <ProjectShareButton
              projectId={projectId}
              faces={false}
              linkShare={
                canWrite
                  ? {
                      kind: isDatabase ? "database" : "page",
                      name: title || t("untitled"),
                      label: tPublish("title"),
                      onOpen: () => documentMenu.openPublish(pageRef),
                      link: projectLinkQuery(
                        pageShareKey(pageId),
                        () => fetchPageShareApi(projectId, pageId),
                        ({ share }) => share && { url: `${window.location.origin}/p/${share.token}`, level: share.level },
                      ),
                    }
                  : undefined
              }
            />
          )}
          {pageMenu}
        </div>
      </AppContentHeader>}
      {documentMenu.dialogs}
      {panelMenu?.slot ? createPortal(pageMenu, panelMenu.slot) : null}

      {/* The table of contents floats at the right edge of the PANEL, therefore out of the
          container that moves by: it stays in its place while we go down
          in the document, and it's scrolling through it. */}
      {!panel && <PageToc editor={editor} scrollRef={scrollRef} />}

      {/* Every page fades at the edge it scrolls past, a database like a
          document, in the main pane as in the side panel and its bottom sheet
          on a phone. A database's floating scrollbar is portaled out of this
          scroller, so the fade leaves it whole. Its vertical bar is the app's
          own, like that floating one: `scrollbar-quiet` would set the
          standard `scrollbar-width`, which turns the WebKit scrollbar off in
          Chromium and with it the track margin that keeps the bar clear of
          the pane's rounded corners. */}
      <PageScroll
        ref={scrollRef}
        className="overscroll-none"
        // A panel has another background, and a page there is short-lived: it
        // keeps the mask.
        fadeFrom={panel ? undefined : "from-background"}
      >
        {/* The COLUMN of the document. She carries two things, and she's the only one
            be able to carry them together: the GUTTER reserve on the left (56 px,
            the exact width of the handle and the `+`) and the positioning of which
            the chrome is used to place itself there. Title and blocks therefore share the
            same left edge, and the hover margin falls into the reserve instead
            to shift the body under the title. */}
        <div data-page-column="" className={cn("page-column relative mx-auto w-full px-6 py-10", panel ? page.database_schema != null ? PAGE_COLUMN.panelDatabase : PAGE_COLUMN.panelDocument : page.database_schema != null ? PAGE_COLUMN.database : PAGE_COLUMN.document)}>
          {page.database_schema != null && canWrite && <DatabaseSetupBanner projectId={projectId} page={summary ?? page} />}
          <PageHeader
            projectId={projectId}
            pageId={pageId}
            title={title}
            icon={icon}
            // A NEW page — without a name and without content — puts the cursor in its
            // title. The test is about what the page IS, not how
            // which we arrived at: it's true that we come from the `/page` of the body
            // of the parent, of the `+` of the sidebar or of the menu of a line of the tree,
            // and that avoids making a “I have just been created” travel through
            // three components and navigation.
            autoFocus={canWrite && !title && isEmptyDoc(page.content)}
            readOnly={!canWrite}
            live={liveTitle}
            onTitleChange={(next) => {
              if (next.trim()) forgetDraftPage(pageId);
              // The sidebar, breadcrumbs and subpage block read the cache
              // of the LIST: without this local writing, they only moved one
              // second later, at group recording — we typed a title
              // looking at the old one in the left column.
              // A live title travels as steps and previews itself above.
              if (liveTitle) return;
              previewPage(pageId, { title: next });
              setEdited((current) => ({ ...current, title: next }));
              schedule({ title: next });
            }}
            onIconChange={(next) => {
              if (next) forgetDraftPage(pageId);
              setEdited((current) => ({ ...current, icon: next }));
              previewPage(pageId, { icon: next });
              schedule({ icon: next });
              void flush();
            }}
            onEnter={openBodyLine}
            onDown={focusBodyStart}
            fieldRef={titleFieldRef}
          />
          {/* Between the title and the body: above the document, because it is
              of the document it is talking about, and in the flow, because an overwrite
              silent is exactly what we refuse — it only closes when
              gesture from its reader. */}
          <PageConflictBanner
            conflicts={live ? collaboration.conflicts : autosave.conflicts}
            onRestore={live ? collaboration.restoreConflict : autosave.restore}
            onDismiss={live ? collaboration.dismissConflicts : autosave.dismiss}
          />
          {page.parent_id && byId.get(page.parent_id)?.database_schema != null && (
            <fieldset disabled={!canWrite} className="contents">
              {/* Linked pages open from their pills (MIN-1186). */}
              <DatabaseMentions.Provider value={databaseMentions}>
                <MentionLinksProvider value={mentionSources.links ?? null}>
                  <PageDatabaseProperties projectId={projectId} page={summary ?? page} database={byId.get(page.parent_id)!} />
                </MentionLinksProvider>
              </DatabaseMentions.Provider>
            </fieldset>
          )}
          {page.database_schema != null ? (
            <DatabaseMentions.Provider value={databaseMentions}>
              <MentionLinksProvider value={mentionSources.links ?? null}>
                <PageDatabaseView projectId={projectId} database={summary ?? page} compact={panel} onOpen={openDatabaseEntry} />
              </MentionLinksProvider>
            </DatabaseMentions.Provider>
          ) : <div ref={bodyRef} className="mt-6">
            {/* What “assign a task” means when it comes off a page
                rather than the notebook: the prompt names the page, and the navigation
                waits for what is pending to be written (MIN-274). */}
            <PageTaskSurface
              projectId={projectId}
              pageId={pageId}
              pageTitle={title}
              flush={flushBeforeNavigation}
            >
              <PageEditor
                // A new session (another page, a role change) builds a new editor.
                key={collaboration.body?.clientId ?? "snapshot"}
                editable={canWrite}
                initialContent={
                  live && collaboration.snapshot
                    ? collaboration.snapshot.body.doc
                    : ((page.content as JSONContent | null) ?? null)
                }
                collaboration={collaboration.body}
                onChange={(content) => {
                  if (!isEmptyDoc(content)) forgetDraftPage(pageId);
                  contentRef.current = content;
                  if (!live) schedule({ content });
                }}
                pages={lookup}
                uploads={uploads}
                mentions={mentions}
                mentionLinks={mentionSources.links}
                editorRef={editorRef}
                onEditor={onEditor}
                onSubpagesRemoved={onSubpagesRemoved}
                onLeaveTop={focusTitle}
                onComment={onComment}
              />
            </PageTaskSurface>
          </div>}
        </div>
      </PageScroll>

      {/* The announced account is the REAL account: the page that we see disappear
          plus all her descendants, who leave with her without being on screen.
          Saying “this page” when five are gone is trash
          a surprise rather than a trickle. */}
      {/* Activity and versions share one panel. It is mounted only when one of
          the header shortcuts requests it because it may render a second editor,
          and unmounted once its closing animation has played. */}
      {historyOpen || historyMounted ? (
        <PageHistorySheet
          projectId={projectId}
          pageId={pageId}
          open={historyOpen}
          initialTab={historyTab}
          tabRequest={historyRequest}
          onOpenChange={setHistoryOpen}
          onRestored={onRestored}
          liveBlockIds={liveBlockIds}
        />
      ) : null}

      {/* COMMENTS (MIN-282), in layer: nothing in the document flow.
          The thread of a block opens next to its block, that of the page lives in
          the “Activity” tab of the history. */}
      <PageCommentLayer
        projectId={projectId}
        pageId={pageId}
        editor={editor}
        members={members}
        currentUserId={user?.id ?? null}
        draftAnchor={draftAnchor}
        onDraftAnchorDone={clearDraftAnchor}
        onMarginAvailable={setMarginAvailable}
      />

      <AlertDialog
        open={pendingTrash !== null}
        onOpenChange={(open) => {
          if (open) return;
          if (decided.current) {
            decided.current = false;
            return;
          }
          cancelTrash();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader icon={Delete02Icon} tone="destructive">
            <AlertDialogTitle>
              {t("subpageDeleteTitle", { count: pendingCount })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("subpageDeleteBody", { count: pendingCount })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("subpageDeleteCancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmTrash}>
              {tCommon("moveToTrash")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
