"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { useAuth } from "./auth-context";
import { LIBRARY_MAX_PAGE_SIZE, type LibraryItem, type LibraryPage } from "./library";

async function fetchLibraryPage(cursor: string | null): Promise<LibraryPage> {
  const params = new URLSearchParams({ limit: String(LIBRARY_MAX_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);
  const response = await fetch(`/api/library?${params.toString()}`);
  if (!response.ok) throw new Error("Request failed");
  return (await response.json()) as LibraryPage;
}

/** While the index catches up on older texts, ask again this often. */
const INDEXING_REFETCH_MS = 5_000;

/**
 * The attachment library (MIN-1044), unfiltered and page by page: the view
 * loads every page and filters in the browser, so changing a filter is
 * instant. `hasMore` says whether pages remain to load.
 */
export function useLibrary() {
  const { user } = useAuth();
  const result = useInfiniteQuery({
    queryKey: ["library"],
    queryFn: ({ pageParam }) => fetchLibraryPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: !!user?.id,
    refetchInterval: (state) =>
      state.state.data?.pages.some((page) => page.indexing) ? INDEXING_REFETCH_MS : false,
  });
  const pages = result.data?.pages ?? [];
  const items: LibraryItem[] = pages.flatMap((page) => page.items);
  return {
    items,
    loading: result.isPending,
    error: result.error,
    indexing: pages.some((page) => page.indexing),
    hasMore: result.hasNextPage,
    loadingMore: result.isFetchingNextPage,
    loadMore: result.fetchNextPage,
  };
}
