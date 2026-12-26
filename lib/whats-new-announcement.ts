import type { ChangelogIllustration, ChangelogReleaseSummary } from "./changelog-types";

/**
 * The band Home shows after a release (MIN-1354): the latest one that has
 * illustrated highlights, for a week, until the account closes it or opens
 * the changelog from it. Closing is for good and for the whole account; the
 * next release gets a band of its own. An account created within the week
 * sees it too.
 */
export const WHATS_NEW_DAYS = 7;
/** Windows in the band, at most. */
export const WHATS_NEW_FIGURES = 3;
/** The last release whose band the account closed, in its user metadata. */
export const WHATS_NEW_DISMISSED_META_KEY = "whats_new_dismissed_version";

/** Figures painted dark: at the back, where the band fades its last window, they would smear. */
const DARK_FIGURES: ReadonlySet<string> = new Set(["self-host"]);

export interface WhatsNewAnnouncement {
  version: string;
  /** "0.60" for 0.60.0, "0.60.2" for a patch. */
  label: string;
  title: string;
  /** From the front window to the back one. */
  illustrations: ChangelogIllustration[];
}

function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

const isVersion = (value: unknown): value is string => typeof value === "string" && /^\d+\.\d+\.\d+$/.test(value);

export function whatsNewAnnouncement({ releases, dismissed, now, drawable }: {
  /** Published releases, in any order. */
  releases: readonly ChangelogReleaseSummary[];
  /** What the account's metadata holds under `WHATS_NEW_DISMISSED_META_KEY`. */
  dismissed: unknown;
  now: number;
  /** Whether this build can show an illustration: older ones name retired drawings. */
  drawable: (illustration: ChangelogIllustration) => boolean;
}): WhatsNewAnnouncement | null {
  const latest = releases
    .map((release) => ({
      release,
      illustrations: release.features.map((feature) => feature.illustration).filter(drawable).slice(0, WHATS_NEW_FIGURES),
    }))
    .filter(({ illustrations }) => illustrations.length > 0)
    .sort((a, b) => compareVersions(b.release.version, a.release.version))[0];
  if (!latest) return null;

  const { release, illustrations } = latest;
  if (now - Date.parse(release.publishedAt) >= WHATS_NEW_DAYS * 86_400_000) return null;
  if (isVersion(dismissed) && compareVersions(release.version, dismissed) <= 0) return null;
  return {
    version: release.version,
    label: release.version.replace(/\.0$/, ""),
    title: release.title,
    illustrations: withDarkInside(illustrations),
  };
}

function withDarkInside(illustrations: ChangelogIllustration[]): ChangelogIllustration[] {
  const last = illustrations.at(-1);
  if (illustrations.length < 2 || last?.kind !== "code" || !DARK_FIGURES.has(last.name)) return illustrations;
  return [...illustrations.slice(0, -2), last, illustrations[illustrations.length - 2]];
}

/**
 * What to store when the band closes. A tab left open on an older release
 * must not bring back the band of a newer one closed elsewhere.
 */
export function dismissedWhatsNew(current: unknown, version: string): Record<string, string> {
  const newest = isVersion(current) && compareVersions(current, version) > 0 ? current : version;
  return { [WHATS_NEW_DISMISSED_META_KEY]: newest };
}
