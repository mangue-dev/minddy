import { intlLocaleByLocale, type Locale } from "@/i18n/config";
import type { ChangelogReleaseSummary } from "./changelog-types";

/** Historical anchors and pagination share one chronological, unique release list. */
export function mergeChangelogReleases(
  current: ChangelogReleaseSummary[], incoming: ChangelogReleaseSummary[],
): ChangelogReleaseSummary[] {
  const releases = new Map(current.map(release => [release.version, release]));
  for (const release of incoming) releases.set(release.version, release);
  return [...releases.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Latest verified historical publication; live content is loaded on the server. */
export { lastPublishedDate as CHANGELOG_LAST_MODIFIED } from "@/content/changelog/metadata.json";

/** Readable date in the language served, without depending on the server's time zone. */
export function formatChangelogDate(iso: string, locale: Locale): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocaleByLocale[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * “Two days ago” rather than “July 26, 2026”: what we're looking for when opening a changelog is not the date, it's the freshness. The exact date
 * remains in the `datetime` attribute, which the analyzers read, and in the tooltip.
 *
 * **To the day, never to the hour.** An entry only carries a date: saying
 * "20 hours ago" would give it a precision that it doesn't have. The floor
 * at zero sets the time difference, which would otherwise announce a delivery of the day "in four hours" to a drive east of UTC.
 */
export function formatChangelogAge(
  iso: string,
  locale: Locale,
  now: number = Date.now(),
): string {
  const published = Date.parse(`${iso}T00:00:00Z`);
  const format = new Intl.RelativeTimeFormat(intlLocaleByLocale[locale], {
    numeric: "auto",
  });

  const days = Math.max(0, Math.floor((now - published) / 86_400_000));
  if (days < 30) return format.format(-days, "day");
  const months = Math.floor(days / 30.44);
  if (months < 12) return format.format(-months, "month");
  return format.format(-Math.floor(days / 365.25), "year");
}
