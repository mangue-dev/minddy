const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Largest first. No month: its narrow form reads as minutes in English ("3m"). */
const UNITS = [["year", 365 * DAY], ["week", 7 * DAY], ["day", DAY], ["hour", HOUR], ["minute", MINUTE]] as const;

/**
 * How long ago something happened, in the fewest characters the locale has
 * ("2h", "3d"), for a narrow row; under a minute, its word for now. Give the
 * full sentence (`useTimeAgo`) to screen readers next to it.
 */
export function compactAge(ageMs: number, locale: string): string {
  for (const [unit, length] of UNITS) {
    if (ageMs >= length) {
      return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(Math.floor(ageMs / length));
    }
  }
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "second");
}
