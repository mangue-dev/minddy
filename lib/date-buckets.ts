/** How long ago something happened, in the headings of a list sorted latest first. */
export const DATE_BUCKETS = ["today", "yesterday", "last7", "last30", "older"] as const;
export type DateBucket = (typeof DATE_BUCKETS)[number];

/** The heading `at` goes under, by calendar day in the reader's time zone. */
export function dateBucket(at: string, now: Date): DateBucket {
  const time = Date.parse(at);
  const daysAgo = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days).getTime();
  if (time >= daysAgo(0)) return "today";
  if (time >= daysAgo(1)) return "yesterday";
  if (time >= daysAgo(7)) return "last7";
  if (time >= daysAgo(30)) return "last30";
  return "older";
}
