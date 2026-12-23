import { locales, type Locale } from "@/i18n/config";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { VERSION_PATTERN } from "@/scripts/changelog-lib.mjs";

/**
 * One public page per changelog version (MIN-1136): `/changelog/0.45.0`, and
 * the same version under each localized changelog path (`/fr/nouveautes/0.45.0`).
 *
 * Versions are published at runtime from the changelog store, so these pages
 * cannot be rows of the static routes table. The proxy recognizes their shape
 * here, and the page itself answers 404 for a version that is not published.
 */

/** Localized path of one version's page. */
export function changelogVersionPath(version: string, locale: Locale): string {
  return `${publicPathForLocale(routeByKey("changelog"), locale)}/${version}`;
}

/** Anchor of one version in the list of releases (`#v0-45-0`). */
export function releaseAnchor(version: string): string {
  return `v${version.replaceAll(".", "-")}`;
}

export interface ChangelogVersionMatch {
  version: string;
  locale: Locale;
  /** Canonical English path, which the page implementation serves. */
  englishPath: string;
}

/** Locale and version of a version page path, or `null` for any other path. */
export function resolveChangelogVersionPath(pathname: string): ChangelogVersionMatch | null {
  const slash = pathname.lastIndexOf("/");
  if (slash <= 0) return null;
  const version = pathname.slice(slash + 1);
  if (!VERSION_PATTERN.test(version)) return null;
  const base = pathname.slice(0, slash);
  const locale = locales.find((candidate) => publicPathForLocale(routeByKey("changelog"), candidate) === base);
  return locale ? { version, locale, englishPath: changelogVersionPath(version, "en") } : null;
}
