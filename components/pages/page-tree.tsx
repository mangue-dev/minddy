"use client";

// The TREE of the project pages, in the secondary sidebar (MIN-270).
//
// It is reconstructed from the flat list (`buildPageTree`): a request for
// the entire project, unlimited depth, and no notion of “load the
// children” — they are already there. What persists is therefore not the data but
// the OPEN state, by project, in `localStorage`: return to a project
// must find the tree unfolded as we left it, otherwise we go back
// time to reopen the same three branches.
//
// Drag and drop is driven by the pointer (page-tree-drag.ts) rather than
// dnd-kit: what decides the gesture here is the VERTICAL position of the
// cursor IN the line hovered over (top third / middle / bottom third →
// before / inside / after, cf. lib/pages-move.ts), read line by line.

import { pagePath } from "@/lib/app-urls";
import { SIDEBAR_COMPOSITE_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight01Icon, DatabaseIcon, File02Icon, MoreHorizontalIcon, StarIcon } from "@hugeicons/core-free-icons";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "@/components/app-link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";
import { MIN_HIT_AREA } from "@/components/ui/touch-target";
import type { PageSummary } from "@/lib/pages-api";
import type { PageTreeNode } from "@/lib/pages";
import { revealedAncestorsOf, splitFavoritePageTree } from "@/lib/pages";
import { favoriteDropEffect, favoritePlacement, type PageDropMode } from "@/lib/pages-move";
import { usePageTreeDrag } from "@/components/pages/page-tree-drag";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { isPlainNavigationClick } from "@/components/editor-node-link";
import {
  IssueActionsMenu,
  IssueContextMenu,
  type ContextMenuAction,
} from "@/components/issue-context-menu";
import {
  PagePresenceDot,
  usePresentOn,
} from "@/components/pages/page-presence";
import {
  usePageDocumentMenu,
  type PageMenuTarget,
} from "@/components/pages/page-document-actions";
import { useNavigationContextActions } from "@/components/navigation-context-actions";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { TruncatedText } from "@/components/ui/truncated-text";
import { commentTarget } from "@/lib/comment-focus";
import { PageIconGlyph } from "@/components/page-icon";

/** Tree row: 28 px tall, indented 16 px per level. */
const INDENT = 16;

/** Open state persistence key — one per project. */
function expandedKey(projectId: string): string {
  return `minddy.pages.expanded.${projectId}`;
}

function readExpanded(projectId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(expandedKey(projectId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return new Set(Array.isArray(parsed) ? (parsed as string[]) : []);
  } catch {
    return new Set();
  }
}

/**
 * Which branches of a project's page tree are open, remembered per project.
 * The Pages shell owns it so its header can fold every branch at once.
 */
export function usePageTreeExpansion(projectId: string) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  // Read after editing: `localStorage` does not exist in server rendering, and
  // starting from a state different from that of the HTML would cause the hydration to diverge.
  useEffect(() => {
    setExpanded(readExpanded(projectId));
  }, [projectId]);

  const persist = useCallback(
    (next: Set<string>) => {
      setExpanded(next);
      try {
        window.localStorage.setItem(
          expandedKey(projectId),
          JSON.stringify([...next])
        );
      } catch {
        // Private mode, full quota: the tree works, it doesn't remember.
      }
    },
    [projectId]
  );

  const collapseAll = useCallback(() => persist(new Set()), [persist]);
  return { expanded, setExpanded, persist, collapseAll };
}

export type PageTreeExpansion = ReturnType<typeof usePageTreeExpansion>;

/** Whether at least one open branch actually shows children. */
export function hasOpenBranch(pages: PageSummary[], expanded: Set<string>): boolean {
  return pages.some((page) => page.parent_id !== null && expanded.has(page.parent_id));
}

export interface PageTreeProps {
  projectId: string;
  pages: PageSummary[];
  tree: PageTreeNode<PageSummary>[];
  /** Open branches, owned by the shell (`usePageTreeExpansion`). */
  expansion: PageTreeExpansion;
  /** The open page, highlighted and whose ancestors unfold. */
  activePageId: string | null;
  /** Title line text filter — not empty, the tree becomes a list. */
  query: string;
  onCreateChild: (parentId: string) => void;
  /** Switch documents inside the persistent Pages shell. */
  onOpen: (pageId: string) => void;
  /** Fetch the body while pointer or keyboard intent precedes navigation. */
  onPrefetch: (pageId: string) => void;
  /** `unpin` also takes the page out of the favorites (a favorite dropped
   *  in the regular tree). */
  onMove: (dragId: string, targetId: string, mode: PageDropMode, options?: { unpin?: boolean }) => boolean;
  onTrash: (page: PageMenuTarget) => void;
  /** Pin/unpin. The favorite is SHARED by the project (lib/pages.ts). */
  onToggleFavorite: (page: PageMenuTarget) => void;
  /** Pins `pageId` where it was dropped among the favorites, or reorders
   *  them: the favorite keys to write (`favoritePlacement`). */
  onPlaceFavorite: (pageId: string, keys: { id: string; favorite_position: string }[]) => void;
  /** Whether a page is taken in the multi-selection (MIN-873). */
  isPicked?: (pageId: string) => boolean;
  /** ⇧-click on a row: adds the page to the selection or takes it out. */
  onTogglePicked?: (pageId: string) => void;
}

export function PageTree({
  projectId,
  pages,
  tree,
  expansion,
  activePageId,
  query,
  onCreateChild,
  onOpen,
  onPrefetch,
  onMove,
  onTrash,
  onToggleFavorite,
  onPlaceFavorite,
  isPicked,
  onTogglePicked,
}: PageTreeProps) {
  const t = useTranslations("Pages");
  const tCommon = useTranslations("Common");
  // Project readers (MIN-693) browse the tree: no reorder, no new subpage.
  const { canWrite } = useProjectCapabilities(projectId);

  const { expanded, setExpanded, persist } = expansion;

  const toggle = useCallback(
    (pageId: string) => {
      const next = new Set(expanded);
      if (!next.delete(pageId)) next.add(pageId);
      persist(next);
    },
    [expanded, persist]
  );

  // The open page is ALWAYS visible: open a subpage from the
  // search or a block link unfolds its parent chain. Without that, the line
  // selected is folded under a closed parent, and nothing on the screen says where
  // we are. A favorite unfolds only within the favorites section: its
  // non-favorite parents in the regular tree stay closed.
  useEffect(() => {
    if (!activePageId) return;
    const chain = revealedAncestorsOf(pages, activePageId).map((page) => page.id);
    if (chain.length === 0) return;
    setExpanded((current) => {
      if (chain.every((id) => current.has(id))) return current;
      const next = new Set(current);
      for (const id of chain) next.add(id);
      try {
        window.localStorage.setItem(
          expandedKey(projectId),
          JSON.stringify([...next])
        );
      } catch {
        /* see persist */
      }
      return next;
    });
  }, [activePageId, pages, projectId]);

  /* ── The filter ──────────────────────────── ─────────────────────────────
     Filtering a tree while keeping it as a tree requires deciding what to do with it.
     parent who does not match but has a child who matches. The answer
     retained is NOT to decide: under filter, the tree becomes a LIST to
     Flat pages that match. We are looking for a page, not a branch. */
  const filtered = useMemo(() => {
    const needle = query.trim();
    if (!needle) return null;
    return pages
      .filter((page) => matchesFilter(needle, [page.title]))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [pages, query]);

  /* ── Favorites ──────────────────────────────────────────────────────────
     Each favorite becomes a root in the upper forest and brings its complete
     subtree with it. The lower forest excludes those nodes, so a nested favorite
     and every one of its descendants appear exactly once in the sidebar.

     There is no section title: the star on favorite rows and the separator make
     the distinction without spending another line of sidebar space. */
  const { favorites, regular } = useMemo(
    () => splitFavoritePageTree(tree),
    [tree]
  );

  /* ── The drop ───────────────────────────────────────────────────────────
     A drop that crosses the separator pins or unpins the page
     (`favoriteDropEffect`); any other drop moves it in the tree. */
  const favoriteSection = useMemo(() => {
    const roots = new Set(favorites.map((node) => node.id));
    const all = new Set<string>();
    const walk = (nodes: PageTreeNode<PageSummary>[]) => {
      for (const node of nodes) {
        all.add(node.id);
        walk(node.children);
      }
    };
    walk(favorites);
    return { roots, all };
  }, [favorites]);
  const dropPage = useCallback(
    (dragId: string, targetId: string, mode: PageDropMode) => {
      const dragged = pages.find((page) => page.id === dragId);
      if (!dragged) return false;
      const effect = favoriteDropEffect({
        draggedId: dragId,
        draggedFavorite: dragged.favorite,
        targetId,
        mode,
        favoriteRootIds: favoriteSection.roots,
        favoriteSectionIds: favoriteSection.all,
      });
      if (effect === "pin" || effect === "reorder") {
        // `favoriteDropEffect` only answers these beside a root, never inside.
        const keys = favoritePlacement(favorites, dragId, targetId, mode as "before" | "after");
        if (!keys) return false;
        onPlaceFavorite(dragId, keys);
        return true;
      }
      return onMove(dragId, targetId, mode, effect === "unpin-and-move" ? { unpin: true } : undefined);
    },
    [pages, favorites, favoriteSection, onMove, onPlaceFavorite]
  );
  const { dragId, drop, onPointerDown: dragFrom } = usePageTreeDrag({ enabled: canWrite, onMove: dropPage });

  const createChild = useCallback(
    (parentId: string) => {
      if (!expanded.has(parentId)) {
        const next = new Set(expanded);
        next.add(parentId);
        persist(next);
      }
      onCreateChild(parentId);
    },
    [expanded, onCreateChild, persist]
  );

  // One action list serves the hover menu, the context menu, and the open page.
  const { actionsFor, dialogs } = usePageDocumentMenu({
    projectId,
    pages,
    onCreateChild: createChild,
    onToggleFavorite,
    onTrash,
  });

  if (filtered) {
    return filtered.length === 0 ? (
      <p className="px-4 py-6 text-center text-sm text-muted-foreground">
        {tCommon("noFilterMatch")}
      </p>
    ) : (
      <div className="flex flex-col gap-0.5 pt-2 pb-4">
        {filtered.map((page) => (
          <PageRow
            key={page.id}
            page={page}
            depth={0}
            hasChildren={false}
            open={false}
            active={page.id === activePageId}
            drop={null}
            dragging={false}
            untitled={t("untitled")}
            actions={actionsFor(page)}
            onToggle={() => {}}
            onCreateChild={canWrite ? createChild : undefined}
            onOpen={onOpen}
            onPrefetch={onPrefetch}
            picked={isPicked?.(page.id) ?? false}
            onTogglePicked={onTogglePicked}
          />
        ))}
        {dialogs}
      </div>
    );
  }

  const renderRows = (
    nodes: PageTreeNode<PageSummary>[],
    favoriteSection: boolean
  ): React.ReactNode[] => {
    const rendered: React.ReactNode[] = [];
    const walk = (branch: PageTreeNode<PageSummary>[]) => {
      for (const node of branch) {
        const open = expanded.has(node.id);
        rendered.push(
          <PageRow
            key={node.id}
            page={node}
            depth={node.depth}
            hasChildren={node.children.length > 0}
            open={open}
            active={node.id === activePageId}
            drop={drop?.id === node.id ? drop.mode : null}
            dragging={dragId === node.id}
            untitled={t("untitled")}
            actions={actionsFor(node)}
            pinned={favoriteSection && node.favorite}
            onToggle={() => toggle(node.id)}
            onCreateChild={canWrite ? createChild : undefined}
            onOpen={onOpen}
            onPrefetch={onPrefetch}
            onDragPointerDown={canWrite ? dragFrom(node.id) : undefined}
            picked={isPicked?.(node.id) ?? false}
            onTogglePicked={onTogglePicked}
          />
        );
        if (open) walk(node.children);
      }
    };
    walk(nodes);
    return rendered;
  };
  const favoriteRows = renderRows(favorites, true);
  const regularRows = renderRows(regular, false);

  return (
    <div className="flex flex-col gap-0.5 pt-2 pb-4">
      {favorites.length > 0 && (
        <>
          {favoriteRows}
          {regularRows.length > 0 && (
            <div className="mx-2 my-1.5 h-px shrink-0 bg-border" aria-hidden />
          )}
        </>
      )}
      {regularRows}
      {dialogs}
    </div>
  );
}

function PageRow({
  page,
  depth,
  hasChildren,
  open,
  active,
  drop,
  dragging,
  untitled,
  actions,
  pinned = false,
  onToggle,
  onCreateChild,
  onOpen,
  onPrefetch,
  onDragPointerDown,
  picked = false,
  onTogglePicked,
}: {
  page: PageSummary;
  depth: number;
  hasChildren: boolean;
  open: boolean;
  active: boolean;
  /** The current drop target, when THIS line is hovered over. */
  drop: PageDropMode | null;
  dragging: boolean;
  untitled: string;
  /** The complete menu, shared with the open page. */
  actions: ContextMenuAction[];
  /** Whether this row itself is a favorite in the upper tree. */
  pinned?: boolean;
  onToggle: () => void;
  /** Absent for project readers: the row has no "+" subpage button. */
  onCreateChild?: (parentId: string) => void;
  onOpen: (pageId: string) => void;
  onPrefetch: (pageId: string) => void;
  /** Starts a drag of this row (page-tree-drag.ts); absent for readers. */
  onDragPointerDown?: (event: React.PointerEvent<HTMLElement>) => void;
  /** Taken in the multi-selection (MIN-873). */
  picked?: boolean;
  /** ⇧-click: adds the page to the selection or takes it out. */
  onTogglePicked?: (pageId: string) => void;
}) {
  const t = useTranslations("Pages");
  const href = pagePath(page.project_id, page.id);
  const navigationActions = useNavigationContextActions(href);
  const [menuOpen, setMenuOpen] = useState(false);
  // Right click: the position of the pointer, or `null` when the menu is closed.
  const [menuPosition, setMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  // OTHERS, never me (sorting at the source): my own tabs
  // lit a tablet in front of pages that no one else was reading. There
  // active line remains excluded in principle — that's the one I'm reading.
  const present = usePresentOn(active ? null : page.id);

  return (
    <>
    <div data-sidebar-page-row data-sidebar-row
      className={cn(
        // Opacity and the "inside" ring ease too: the dragged row fades back
        // as its ghost lands, and the ring does not flash on each row passed.
        "group/page relative flex items-center rounded-md pr-1 transition-[color,background-color,opacity,box-shadow] duration-150",
        // Taken in the selection, the triage's shade alone says it.
        picked ? "bg-primary/10" : active ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_COMPOSITE_ROW_HOVER_CLASS,
        dragging && "opacity-40",
        // “Inside” is said by the bottom of the target line, “before/after” by
        // a line on its edge: two different signals for two gestures
        // different, readable without having to aim at the pixel.
        drop === "inside" && "ring-1 ring-inset ring-primary"
      )}
      // Right-clicking opens the line menu, wherever it falls on it: on the
      // title, on the icon, on the blank on the right. Aiming for “⋯” requires
      // hover over the line to make it appear, then reach a square of
      // 24px; the right click does not need anything.
      //
      // `preventDefault` assumed: we replace the browser menu, like the
      // make the board maps and the primary sidebar. What he offered
      // useful here — open in a new tab — remains ⌘-click and click
      // from the middle on the link, which are real anchors.
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuPosition({ x: event.clientX, y: event.clientY });
      }}
      data-page-row-id={page.id}
      data-picked={picked || undefined}
      // A ⇧-click toggles the selection: it must not start a drag.
      onPointerDown={(event) => {
        if (event.shiftKey && onTogglePicked) return;
        onDragPointerDown?.(event);
      }}
      // The link and icons inside would start the browser's own drag, which
      // takes the pointer away from ours.
      onDragStart={(event) => event.preventDefault()}
    >
      {drop === "before" || drop === "after" ? (
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-1 h-0.5 rounded-full bg-primary",
            // Both lines sit in the 2px gap between rows, so "after this row"
            // and "before the next one" draw the same line instead of two
            // lines 2px apart that jitter as the pointer crosses the gap.
            drop === "before" ? "-top-0.5" : "-bottom-0.5"
          )}
        />
      ) : null}

      {/* The shrinkage is carried by a wedge to the left of the rafter, not by a
          padding on the line: the hover background must run over the entire
          width of the column, at all levels. */}
      <div style={{ width: depth * INDENT }} className="shrink-0" />

      <AppTooltip label={t("toggleChildren")}>
        <button
          type="button"
          onClick={oncePerPress(onToggle)}
          aria-expanded={hasChildren ? open : undefined}
          aria-label={t("toggleChildren")}
          tabIndex={hasChildren ? 0 : -1}
          className={cn(
            "relative flex size-5 shrink-0 items-center justify-center rounded outline-none",
            MIN_HIT_AREA,
            !hasChildren && "invisible"
          )}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} className={cn(
                                "size-3 text-muted-foreground transition-transform",
                                open && "rotate-90"
                              )} />
        </button>
      </AppTooltip>

      <Link
        href={href}
        prefetch={false}
        data-sidebar-filter-result
        data-comment-target={commentTarget("page", page.id)}
        aria-current={active ? "page" : undefined}
        onMouseEnter={() => onPrefetch(page.id)}
        onFocus={() => onPrefetch(page.id)}
        onPointerDown={() => onPrefetch(page.id)}
        onClick={(event) => {
          // ⇧-click would open the link in a new window: here it selects.
          if (event.shiftKey && onTogglePicked && event.button === 0) {
            event.preventDefault();
            onTogglePicked(page.id);
            return;
          }
          if (!isPlainNavigationClick(event)) return;
          event.preventDefault();
          onOpen(page.id);
        }}
        className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pr-1 text-left outline-none"
      >
        <span className="flex size-4 shrink-0 items-center justify-center text-sm leading-none">
          <PageIconGlyph icon={page.icon} className="size-4" fallback={
            page.database_schema != null ? <HugeiconsIcon icon={DatabaseIcon} className="size-3.5 text-muted-foreground" /> : <HugeiconsIcon icon={File02Icon} className="size-3.5 text-muted-foreground" />
          } />
        </span>
        {/* A title the sidebar cuts shows in full on hover. */}
        <TruncatedText
          text={page.title || untitled}
          side="right"
          className={cn(
            "flex-1 truncate text-sm",
            active && "font-medium",
            !page.title && "text-muted-foreground"
          )}
        />
        {/* Someone else is reading this page right now (MIN-271). A dot,
            not an avatar: here the useful information is binary — who it is
            shows once the page is open. */}
        <PagePresenceDot count={present.length} />
      </Link>

      {/* Both hover gestures. They reserve their place (`opacity`, not
          `hidden`): without this the title would be shortened when the mouse passes. */}
      <div data-sidebar-page-row-actions
        className={cn(
          "flex shrink-0 items-center opacity-0 transition-opacity",
          "group-hover/page:opacity-100 group-focus-within/page:opacity-100 touch:opacity-100",
          // The ⋯ only appears on hover: otherwise it would disappear under the
          // menu that he himself has just opened, the mouse having left the line.
          menuOpen && "opacity-100"
        )}
      >
        <IssueActionsMenu
          onOpenChange={setMenuOpen}
          // Three entries: the menu search field would only do
          // noise, hover and Radix typeahead are enough.
          searchable={false}
          align="start"
          actions={actions}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label={t("pageOptions")}
            >
              <HugeiconsIcon icon={MoreHorizontalIcon} className="size-3.5" />
            </Button>
          }
        />
        {onCreateChild && (
          <Button
            variant="ghost"
            size="icon"
            className="size-6"
            aria-label={t("newSubpage")}
            onClick={() => onCreateChild(page.id)}
          >
            <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
          </Button>
        )}
      </div>

      {/* The star CLOSES the line, after the ⋯ and the + — it is the right edge of
          the column, where the eye sweeps to find what is pinned.
          It's out of the hover gesture block, so it doesn't fade
          not with them; and as this block reserves its place (`opacity`, not
          `hidden`), it does not move a pixel when the mouse passes.

          The BOX is that of `+` just to its left — `size-6`, contents
          centered: this is what separates it from the edge. Posed naked, the star did not
          than its 12 px and stuck to the `pr-1` of the line, while the
          two buttons breathe in their square. One more icon in
          the same row fits in the same square, otherwise the row no longer has
          de rythme. */}
      {pinned && (
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center"
        >
          <HugeiconsIcon icon={StarIcon} className="size-3 fill-amber-400 text-amber-400" />
        </span>
      )}
    </div>

    {/* The SAME menu, anchored to the pointer. Out of the line on purpose: it
        places an invisible anchor in `position: fixed` at the click, and the
        drag copies the line (page-tree-drag.ts) — an anchor inside would be
        copied along. Out of the flow, it costs nothing here. */}
    <IssueContextMenu
      position={menuPosition}
      onClose={() => setMenuPosition(null)}
      actions={[...actions, ...navigationActions]}
      searchable={false}
    />
    </>
  );
}
