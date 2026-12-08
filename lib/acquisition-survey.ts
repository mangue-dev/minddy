/**
 * The "how did you hear about minddy?" question of the first-run profile
 * screen (MIN-1056). It measures where new minddy Cloud accounts come from,
 * including AI assistants, whose visits often arrive without a referrer.
 *
 * It runs on the official minddy hosts only, named one by one: never on a
 * self-hosted instance, localhost, a Vercel deployment or another subdomain.
 * `isPrimaryHost` (lib/public-hosts.ts) is too broad for this, since it also
 * accepts all of those.
 */
export const ACQUISITION_SURVEY_HOSTS: ReadonlySet<string> = new Set([
  "minddy.app",
  "www.minddy.app",
  "preview.minddy.app",
]);

export function isAcquisitionSurveyHost(hostname: string): boolean {
  return ACQUISITION_SURVEY_HOSTS.has(hostname.trim().toLowerCase().replace(/\.$/, ""));
}

/** The answers, in display order. Each is a catalog key `Auth.acquisition_<value>`. */
export const ACQUISITION_SOURCES = [
  "search",
  "ai",
  "social",
  "word_of_mouth",
  "github",
  "article",
  "other",
] as const;

export type AcquisitionSource = (typeof ACQUISITION_SOURCES)[number];

/** Longest free-text answer kept for "Other". */
export const ACQUISITION_DETAIL_MAX = 80;

/**
 * The person properties to set once, or null when nothing was chosen. The
 * free text is kept only for "Other", trimmed and capped.
 */
export function acquisitionProperties(source: AcquisitionSource | null, detail: string): Record<string, string> | null {
  if (!source) return null;
  const text = source === "other" ? detail.trim().slice(0, ACQUISITION_DETAIL_MAX) : "";
  return text ? { acquisition_source: source, acquisition_source_detail: text } : { acquisition_source: source };
}

/**
 * The same answer as a patch of the account's user metadata (MIN-1093), so
 * that minddy keeps it whatever the cookie choice. Like `$set_once`, a first
 * answer is never replaced: null when the account already holds one.
 */
export function acquisitionMetadata(
  meta: Record<string, unknown>,
  properties: Record<string, string> | null,
): Record<string, string> | null {
  if (!properties) return null;
  const stored = meta.acquisition_source;
  return typeof stored === "string" && stored.trim() ? null : properties;
}
