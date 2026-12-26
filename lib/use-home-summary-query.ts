"use client";

import { useQuery } from "@tanstack/react-query";
import { browserTimeZone } from "./global-board-api";
import type { HomeSummaryResponse } from "./types";
import { HOME_SUMMARY_KEY } from "./query-keys";

async function fetchHomeSummaryApi(): Promise<HomeSummaryResponse> {
  const response = await fetch(
    `/api/me/summary?tz=${encodeURIComponent(browserTimeZone())}`
  );
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      (data as { error?: string } | null)?.error || text.trim() || "Request failed";
    throw new Error(message);
  }
  if (data == null) throw new Error("Empty response");
  return data as HomeSummaryResponse;
}

/**
 * Dashboard payload (MIN-89).
 *
 * Home was going up `useGlobalBoardQuery()` — i.e. GET /api/me/board,
 * all full tickets for all my projects — to show three counters
 * and three cycle lines. This query reads the same thing from
 * GET /api/me/summary, where the counters are `count` SQL and where only the
 * tickets of the current cycle are materialized, in reduced columns.
 *
 * Freshness: the realtime bridge invalidates this key on every ticket, cycle
 * or feedback event (lib/realtime-keys.ts), so no staleTime is needed.
 */
export function useHomeSummaryQuery({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, isPending, isError } = useQuery({
    queryKey: HOME_SUMMARY_KEY,
    queryFn: fetchHomeSummaryApi,
    enabled,
  });

  return {
    counts: data?.counts ?? { created: 0 },
    cycles: data?.cycles ?? null,
    cycleIssues: data?.cycleIssues ?? [],
    dueSoon: data?.dueSoon ?? [],
    assigned: data?.assigned ?? [],
    hasIssues: data?.hasIssues ?? false,
    recentPages: data?.recentPages ?? [],
    /** Nothing to show, and not because there is nothing: the read failed. */
    failed: isError && !data,
    // A disabled query stays pending: it is not loading.
    loading: enabled && isPending,
  };
}
