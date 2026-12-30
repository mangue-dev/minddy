/**
 * SearchView - Main search view of the palette.
 *
 * Displays search results with filtering and keyboard navigation.
 * Uses a virtualized list for performance.
 *
 * With an empty field the rows are browsed: what was used last, then every
 * row grouped by category, in the categories' order. A query turns them into one list ranked by relevance
 * (search/engine.ts), so the best answer comes first whatever its category.
 * ArrowUp in the empty field recalls previous queries.
 */

"use client";

import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { useMobileLayout } from "@/lib/use-mobile-layout";

import React, { useMemo, useCallback, useState, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { usePaletteConfig } from "../config";
import { listenToNewKeydowns } from "../hooks/new-keydowns";
import { ActionsPopover } from "../components/ActionsPopover";
import { Footer } from "../components/Footer";
import { ResultsList, type ItemGroup } from "../components/ResultsList";
import { SearchBar } from "../components/SearchBar";
import { rankItems, type SearchContext } from "../search/engine";
import { loadUsageStats, recordUsage } from "../search/usage";
import { useKeyboardNavigation } from "../hooks/useKeyboardNavigation";
import { useMobileGestures, useIsTouchDevice } from "../hooks/useMobileGestures";
import { eventKey } from "../hooks/usePalette";
import { usePaletteStore } from "../store";
import { orderByCategoryRank } from "../category-order";
import styles from "../styles/SearchView.module.css";
import type { ActionExecutionContext } from "../registry/types";
import type { PaletteItem } from "../types";
import { haptic } from "@/lib/mobile/haptics";

// =============================================================================
// HOOKS
// =============================================================================

/** Debounced value with configurable delay. */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// =============================================================================
// TYPES
// =============================================================================

export interface SearchViewProps {
  /** All available items (unfiltered). */
  items: PaletteItem[];
  /** Extra results appended after the scored ones (see CommandPaletteProps). */
  supplemental?: { items: PaletteItem[]; categories?: string[]; status?: ReactNode };
  /** Context for action execution. */
  actionContext: ActionExecutionContext;
  /** Callback when the palette should close. */
  onClose: () => void;
  /** Callback when item is selected (overrides default action execution). */
  onSelectItem?: (item: PaletteItem) => void;
  /** Callback when the user presses Tab (enters the tab view with the query). */
  onEnterTabView?: (query: string) => void;
  /** Hint label next to the Tab kbd. */
  tabHint?: string;
  /**
   * Quick-AI affordance at the right of the search input: the AI's icon and a
   * Tab kbd. Empty query → opens the AI surface; filled query → hands the
   * query to it.
   */
  quickAi?: { icon: ReactNode; onSelect: (query: string) => void };
  /** Compact mode: show only the search bar until the user types. */
  compactMode?: boolean;
  /** Current history navigation index (-1 = not navigating). */
  historyIndex?: number;
  /** Navigate history (up/down), returns the query string or null. */
  onHistoryNavigate?: (direction: "up" | "down") => string | null;
  /** Reset history navigation when user types or submits. */
  onHistoryReset?: () => void;
  /** Record a query when the user selects an item. */
  onQuerySubmit?: (query: string) => void;
  /** Called for the highlighted item and on mouse hover — the host may
   *  prefetch the destination behind the item. */
  onHoverPrefetch?: (item: PaletteItem) => void;
  /** Whether the item is what the user is looking at (see CommandPaletteProps). */
  isOnScreen?: (itemId: string) => boolean;
}

// =============================================================================
// COMPONENT
// =============================================================================

/** Few enough for the commands below to stay in sight. */
const MAX_RECENT_ITEMS = 5;

const NO_ITEMS: PaletteItem[] = [];

/** Stable reorder by `searchTier`, lowest first, for the browsed list. */
function orderByTier(items: PaletteItem[]): PaletteItem[] {
  if (!items.some((item) => item.searchTier !== undefined)) return items;
  return items
    .map((item, index) => ({ item, index, rank: item.searchTier ?? 0 }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => item);
}

export function SearchView({
  items,
  supplemental,
  actionContext,
  onClose,
  onSelectItem,
  onEnterTabView,
  tabHint,
  quickAi,
  compactMode = false,
  historyIndex = -1,
  onHistoryNavigate,
  onHistoryReset,
  onQuerySubmit,
  onHoverPrefetch,
  isOnScreen,
}: SearchViewProps) {
  const { t, registry, categories, categoryOrder, shortcuts, storagePrefix } =
    usePaletteConfig();

  // Zustand selectors (prevent re-renders on unrelated state changes)
  const query = usePaletteStore((state) => state.query);
  const categoryFilter = usePaletteStore((state) => state.categoryFilter);
  const activeIndex = usePaletteStore((state) => state.activeIndex);
  const isActionsPopoverOpen = usePaletteStore((state) => state.isActionsPopoverOpen);
  const actionTargetItem = usePaletteStore((state) => state.actionTargetItem);
  const setQuery = usePaletteStore((state) => state.setQuery);
  const openActionsForItem = usePaletteStore((state) => state.openActionsForItem);
  const openFormForAction = usePaletteStore((state) => state.openFormForAction);
  const closeActionsPopover = usePaletteStore((state) => state.closeActionsPopover);
  const selectItem = usePaletteStore((state) => state.selectItem);

  // Debounce query for expensive scoring (50ms)
  const debouncedQuery = useDebouncedValue(query, 50);

  const isTouchDevice = useIsTouchDevice();
  const mobileLayout = useMobileLayout() === true;
  // On a phone the palette is a sheet of a set height: the list takes all the
  // room under the search field, instead of the desktop's cap, which left
  // the bottom of the sheet empty while more results waited below the fold.
  const [resultsContainer, setResultsContainer] = useState<HTMLDivElement | null>(null);
  const [resultsHeight, setResultsHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!mobileLayout || !resultsContainer) {
      setResultsHeight(undefined);
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      const height = Math.floor(entry.contentRect.height);
      setResultsHeight(height > 0 ? height : undefined);
    });
    observer.observe(resultsContainer);
    return () => observer.disconnect();
  }, [mobileLayout, resultsContainer]);

  // Manual expansion in compact mode (ArrowDown)
  const [isManuallyExpanded, setIsManuallyExpanded] = useState(false);
  const [hasNavigatedResults, setHasNavigatedResults] = useState(false);

  // Refs: search input (focus restore) + container (popover anchor)
  const searchInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close popover and restore focus to the search input
  const handleCloseActionsPopover = useCallback(() => {
    closeActionsPopover();
    setTimeout(() => {
      if (allowInputAutoFocus()) searchInputRef.current?.focus();
    }, 50);
  }, [closeActionsPopover]);

  // What was used, as of this opening: the recent rows and a relevance boost
  const usageStats = useMemo(() => loadUsageStats(storagePrefix), [storagePrefix]);

  // Search context for relevance boosting
  const currentContextId = actionContext.meta.contextId as string | undefined;
  const currentSubContextId = actionContext.meta.subContextId as string | undefined;
  const searchContext = useMemo<SearchContext>(
    () => ({ currentContextId, currentSubContextId }),
    [currentContextId, currentSubContextId]
  );

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const searching = debouncedQuery.trim().length > 0;

  // What was used last, above the browsed groups. A search-only row is welcome
  // here: having been opened is what keeps it from crowding the list.
  const recentItems = useMemo(() => {
    if (searching || categoryFilter !== "all") return NO_ITEMS;
    const lastUsed = (item: PaletteItem) => usageStats.get(item.id)?.lastUsed ?? 0;
    return items
      .filter((item) => usageStats.has(item.id) &&
        categoryById.get(item.filterCategory)?.recent && !isOnScreen?.(item.id))
      .sort((a, b) => lastUsed(b) - lastUsed(a))
      .slice(0, MAX_RECENT_ITEMS);
  }, [items, searching, categoryFilter, usageStats, categoryById, isOnScreen]);

  // The browsed or ranked rows, before the supplemental ones.
  const mainItems = useMemo(() => {
    const inCategory = categoryFilter === "all"
      ? items
      : items.filter((item) => item.filterCategory === categoryFilter);

    if (searching) {
      return rankItems(debouncedQuery, inCategory, {
        context: searchContext,
        usageStats,
        categoryOf: (item) => {
          const category = categoryById.get(item.filterCategory);
          return category && { label: category.label, boost: category.searchBoost };
        },
      });
    }

    // Search-only rows stay out unless their own tab asked for them, and a
    // recent row is not repeated in its category.
    const recent = new Set(recentItems.map((item) => item.id));
    const browsed = categoryFilter === "all"
      ? inCategory.filter((item) => !item.searchOnly && !recent.has(item.id))
      : inCategory;
    return orderByCategoryRank(orderByTier(browsed), categoryOrder);
  }, [items, searching, debouncedQuery, categoryFilter, searchContext, usageStats, categoryById, categoryOrder, recentItems]);

  // Supplemental results go LAST, never between ranked rows: when they
  // arrive, every row already shown keeps its index.
  const extraItems = useMemo(() => {
    const extra = supplemental?.items ?? [];
    if (!searching || extra.length === 0) return [];
    if (categoryFilter !== "all" && !(supplemental?.categories ?? []).includes(categoryFilter)) return [];
    const shown = new Set(mainItems.map((item) => item.id));
    return extra.filter((item) => !shown.has(item.id));
  }, [mainItems, supplemental, searching, categoryFilter]);

  // Flat order of the groups below: activeIndex is an index in this list.
  const orderedItems = useMemo(
    () => extraItems.length === 0 && recentItems.length === 0
      ? mainItems
      : [...recentItems, ...mainItems, ...extraItems],
    [recentItems, mainItems, extraItems]
  );

  // Groups of the virtualized list. Ranked results are one group without a
  // heading: each row says its type instead.
  const groups = useMemo<ItemGroup[]>(() => {
    const byCategory = (list: PaletteItem[]): ItemGroup[] => {
      const map = new Map<string, PaletteItem[]>();
      for (const item of list) {
        const group = map.get(item.filterCategory);
        if (group) group.push(item);
        else map.set(item.filterCategory, [item]);
      }
      return Array.from(map, ([id, groupItems]) => ({
        category: categoryById.get(id)?.label ?? t("categories.other"),
        items: groupItems,
      }));
    };
    if (!searching) return [
      ...(recentItems.length > 0 ? [{ category: t("categories.recent"), items: recentItems }] : []),
      ...byCategory(mainItems),
    ];
    return [
      ...(mainItems.length > 0 ? [{ category: null, items: mainItems }] : []),
      ...byCategory(extraItems),
    ];
  }, [recentItems, mainItems, extraItems, searching, categoryById, t]);

  // Rows mixed with other types say theirs; a category heading says it already.
  const typeLabelOf = useCallback(
    (item: PaletteItem) => item.typeLabel ??
      (searching || recentItems.includes(item) ? categoryById.get(item.filterCategory)?.resultLabel : undefined),
    [searching, recentItems, categoryById]
  );

  // Starting indices of each group for Cmd+Arrow navigation
  const groupStartIndices = useMemo(() => {
    const indices: number[] = [];
    let currentIndex = 0;
    for (const group of groups) {
      indices.push(currentIndex);
      currentIndex += group.items.length;
    }
    return indices;
  }, [groups]);

  // The highlight follows its ROW, not its index: rows that load late (pages,
  // async groups, search by meaning) are inserted above or between the shown
  // ones, and an index kept as is would land on another row under the
  // keyboard. A new query or category starts from the top, as the store sets,
  // and the browsed list stays there until the user moves: a recent row that
  // loads late is then the first one.
  const setActiveIndex = usePaletteStore((state) => state.setActiveIndex);
  const highlightRef = useRef<{ id: string | null; items: PaletteItem[]; query: string; category: string } | null>(null);
  useLayoutEffect(() => {
    const previous = highlightRef.current;
    const listMoved = previous !== null && previous.items !== orderedItems &&
      previous.query === debouncedQuery && previous.category === categoryFilter &&
      (searching || activeIndex > 0 || hasNavigatedResults);
    if (listMoved && previous.id !== null) {
      const index = orderedItems.findIndex((item) => item.id === previous.id);
      if (index >= 0 && index !== activeIndex) {
        highlightRef.current = { ...previous, items: orderedItems };
        setActiveIndex(index);
        return;
      }
    }
    highlightRef.current = {
      id: orderedItems[activeIndex]?.id ?? null,
      items: orderedItems,
      query: debouncedQuery,
      category: categoryFilter,
    };
  }, [orderedItems, activeIndex, debouncedQuery, categoryFilter, setActiveIndex, searching, hasNavigatedResults]);

  // The highlighted row is the row Enter will open: give the host a chance
  // to prefetch its destination while the user keeps navigating (the same
  // trade as hovering, for the keyboard). Mount fires it for the first row.
  useEffect(() => {
    const item = orderedItems[activeIndex];
    if (item) onHoverPrefetch?.(item);
  }, [activeIndex, orderedItems, onHoverPrefetch]);

  // Compact mode: only show results when there's a query or manual expand
  const isExpanded = !compactMode || query.trim().length > 0 || isManuallyExpanded;

  // Item select (shared by click and keyboard)
  const handleSelect = useCallback(
    async (item: PaletteItem) => {
      // A chosen row ticks in the mobile app (MIN-959).
      haptic("selection");
      if (item.trackUsage !== false) recordUsage(storagePrefix, item.id);
      const trimmedQuery = query.trim();
      if (trimmedQuery && onQuerySubmit) {
        onQuerySubmit(trimmedQuery);
      }
      if (onSelectItem) {
        onSelectItem(item);
      } else {
        // A default action without execute but with a form opens the inline
        // form directly (e.g. a "change setting" item selected with Enter)
        const defaultAction = registry.getDefaultAction(item, actionContext);
        if (defaultAction && !defaultAction.execute && defaultAction.requiresForm) {
          openFormForAction(defaultAction, item);
          return;
        }
        const result = await registry.executeDefaultAction(item, actionContext);
        if (result.closeMenu) {
          onClose();
        }
      }
    },
    [registry, actionContext, onClose, onQuerySubmit, onSelectItem, query, openFormForAction, storagePrefix]
  );

  // Keyboard navigation.
  // ArrowUp disabled while history navigation owns it:
  // - history mode active (historyIndex >= 0)
  // - empty query at the first item (ArrowUp should recall history, not wrap)
  useKeyboardNavigation({
    items: orderedItems,
    actionContext,
    onClose,
    onSelectItem: handleSelect,
    enabled: true,
    allowSelection: isExpanded,
    groupStartIndices,
    disableArrowUp:
      historyIndex >= 0 || (query === "" && activeIndex === 0 && !hasNavigatedResults),
  });

  // Mobile gestures
  const gestures = useMobileGestures({
    onSwipeLeft: (item) => {
      if (registry.hasActionsForItem(item, actionContext)) openActionsForItem(item);
    },
    enabled: isTouchDevice,
  });

  // Check if item has actions
  const hasActions = useCallback(
    (item: PaletteItem) => registry.hasActionsForItem(item, actionContext),
    [registry, actionContext]
  );

  // Clicking the actions pill opens the popover on the highlighted item,
  // exactly like the keyboard shortcut does
  const handleOpenActions = useCallback(
    (item: PaletteItem) => {
      openActionsForItem(item);
    },
    [openActionsForItem]
  );

  const handleOpenActionsPill = useCallback(() => {
    const item = orderedItems[activeIndex];
    if (!item || !hasActions(item) || isActionsPopoverOpen) return;
    selectItem(item);
    openActionsForItem(item);
  }, [orderedItems, activeIndex, hasActions, isActionsPopoverOpen, selectItem, openActionsForItem]);

  // ⌘/Ctrl + actionsKey opens the actions popover on the highlighted item
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (eventKey(e) !== shortcuts.actionsKey) return;
      if (isActionsPopoverOpen) return;

      const item = orderedItems[activeIndex];
      if (item && hasActions(item)) {
        e.preventDefault();
        selectItem(item);
        openActionsForItem(item);
      }
    };

    return listenToNewKeydowns(document, handler);
  }, [shortcuts.actionsKey, isActionsPopoverOpen, orderedItems, activeIndex, hasActions, selectItem, openActionsForItem]);

  // Touch handlers for an item
  const getTouchHandlers = useCallback(
    (item: PaletteItem) => {
      if (!isTouchDevice || !hasActions(item)) return {};
      return {
        onTouchStart: (e: React.TouchEvent) => gestures.onTouchStart(e, item),
        onTouchMove: gestures.onTouchMove,
        onTouchEnd: gestures.onTouchEnd,
      };
    },
    [isTouchDevice, gestures, hasActions]
  );

  // ArrowDown expands in compact mode
  const handleArrowDown = useCallback(() => {
    if (compactMode && !isExpanded) {
      setIsManuallyExpanded(true);
    }
    setHasNavigatedResults(true);
  }, [compactMode, isExpanded]);

  // History navigation updates the query
  const handleHistoryNavigate = useCallback(
    (direction: "up" | "down") => {
      if (!onHistoryNavigate) return;
      const historyQuery = onHistoryNavigate(direction);
      if (historyQuery !== null) {
        setQuery(historyQuery);
      }
    },
    [onHistoryNavigate, setQuery]
  );

  // Query change resets history navigation
  const handleQueryChange = useCallback(
    (newQuery: string) => {
      setQuery(newQuery);
      onHistoryReset?.();
      setHasNavigatedResults(false);
    },
    [setQuery, onHistoryReset]
  );

  return (
    <div ref={containerRef} className={styles.searchView}>
      {/* Search bar */}
      <SearchBar
        value={query}
        onChange={handleQueryChange}
        categoryFilter={categoryFilter}
        onEscape={onClose}
        onTab={onEnterTabView}
        tabHint={tabHint}
        quickAi={quickAi}
        onArrowDown={handleArrowDown}
        autoFocus
        inputRef={searchInputRef}
        historyIndex={historyIndex}
        onHistoryNavigate={handleHistoryNavigate}
        disableHistoryOnArrowUp={hasNavigatedResults}
      />

      {/* With no results there is NOTHING below the input: the palette then
      shrinks to the search bar's height. Strips and pill need rows to make
      sense, so they follow the same condition. */}
      {isExpanded && groups.length > 0 && (
        <>
          {/* Results */}
          <div ref={setResultsContainer} className={styles.resultsContainer}>
            <ResultsList
              groups={groups}
              height={resultsHeight}
              activeIndex={activeIndex}
              onSelect={handleSelect}
              onOpenActions={handleOpenActions}
              hasActions={hasActions}
              typeLabelOf={typeLabelOf}
              onHoverPrefetch={onHoverPrefetch}
              isMobile={isTouchDevice}
              highlightActive={!mobileLayout}
              getTouchHandlers={isTouchDevice ? getTouchHandlers : undefined}
            />
          </div>

          {/* Reserved bottom strip: a soft fade the actions pill sits in. Always
          visible — with or without actions — so the rows behind stay readable
          through its gradient while the highlighted row paints above it. */}
          <div className={styles.bottomStrip} aria-hidden="true" />
        </>
      )}

      {/* Nothing else to show: say where the extra results stand (on their
      way, or none) rather than leaving the bar alone. */}
      {isExpanded && groups.length === 0 && supplemental?.status && (
        <div className={styles.supplementalStatus}>{supplemental.status}</div>
      )}

      {/* Floating actions shortcut pill — hidden while the popover is open,
      since the popover takes its exact slot */}
      {!isActionsPopoverOpen && (
        <Footer
          hasActions={
            orderedItems[activeIndex] ? hasActions(orderedItems[activeIndex]) : false
          }
          isMobile={isTouchDevice}
          isExpanded={isExpanded}
          onOpen={handleOpenActionsPill}
        />
      )}

      {/* Actions popover - only when expanded */}
      {isExpanded && (
        <ActionsPopover
          item={actionTargetItem}
          isOpen={isActionsPopoverOpen}
          onClose={handleCloseActionsPopover}
          actionContext={actionContext}
          onActionExecuted={onClose}
          anchorRef={containerRef}
        />
      )}
    </div>
  );
}

export default SearchView;
