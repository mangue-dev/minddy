import "server-only";

/**
 * How long a row a backfill already attempted stays out of its queue.
 *
 * A backfill stamps its attempt column on every row it reads, sealed or not,
 * so the row moves behind the rest of the queue. Without a floor, a small
 * table cycles through its whole queue every hourly pass and each sealed row
 * is rewritten every hour (a new `content_revision`, a dead tuple, WAL) for no
 * change of content. Rows never attempted (`null`) still come first, so new
 * rows are sealed on the next pass; a key rotation (every 90 days) is applied
 * to existing rows within this delay.
 */
export const BACKFILL_RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1_000;

/** PostgREST `or` filter: rows never attempted, or attempted before the floor. */
export function dueForBackfill(column: string, now = Date.now()): string {
  if (!/^[a-z_]+$/.test(column)) throw new Error("Invalid backfill attempt column");
  const floor = new Date(now - BACKFILL_RECHECK_INTERVAL_MS).toISOString();
  return `${column}.is.null,${column}.lt.${floor}`;
}
