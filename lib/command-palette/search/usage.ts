/**
 * What was chosen in the palette or opened elsewhere, in localStorage: ids,
 * counts and dates only, never a title. It feeds the ranking (engine.ts) and
 * the recent rows of the browsed list.
 *
 * Every palette of the app has its own `prefix`, so that one kind of choice
 * says nothing about another.
 */

/** Usage statistics for an item */
export interface UsageStats {
  count: number;
  lastUsed: number;
}

const MAX_TRACKED_ITEMS = 300;
/** Coming back to a record this soon is still the same visit. */
const SAME_VISIT_MS = 5 * 60_000;

const storageKey = (prefix: string) => `${prefix}:usage`;

/** Load usage statistics from localStorage. */
export function loadUsageStats(prefix: string): Map<string, UsageStats> {
  try {
    const stored = localStorage.getItem(storageKey(prefix));
    if (!stored) return new Map();
    return new Map(Object.entries(JSON.parse(stored) as Record<string, UsageStats>));
  } catch {
    return new Map();
  }
}

function record(prefix: string, itemId: string, countOf: (existing: UsageStats | undefined, now: number) => number): void {
  const stats = loadUsageStats(prefix);
  const now = Date.now();
  stats.set(itemId, { count: countOf(stats.get(itemId), now), lastUsed: now });
  try {
    const kept = Array.from(stats)
      .sort((a, b) => b[1].lastUsed - a[1].lastUsed)
      .slice(0, MAX_TRACKED_ITEMS);
    localStorage.setItem(storageKey(prefix), JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Ignore storage errors
  }
}

/** Record that a row was chosen in the palette. */
export function recordUsage(prefix: string, itemId: string): void {
  record(prefix, itemId, (existing) => (existing?.count ?? 0) + 1);
}

/**
 * Record that the object behind a row came on screen, by any path. The date
 * always moves; the count only does for a new visit, so choosing a row then
 * landing on it, or switching between two tabs, counts once.
 */
export function recordVisit(prefix: string, itemId: string): void {
  record(prefix, itemId, (existing, now) => {
    if (!existing) return 1;
    return now - existing.lastUsed < SAME_VISIT_MS ? existing.count : existing.count + 1;
  });
}
