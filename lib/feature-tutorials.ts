/**
 * Feature tutorials (MIN-1034): which ones exist, and which ones an account
 * has already seen.
 *
 * A tutorial opens the first time a person meets a feature, then never again.
 * "Seen" is a decision of the person, not of their browser, so it lives in
 * `user_metadata` like the other dismissals (lib/desktop/install-prompt.ts)
 * and follows the account to every device.
 *
 * Pure module: no React and no browser access, so the rules are testable
 * without a DOM. docs/feature-tutorials.md explains how to add, change and
 * remove a tutorial.
 */

/** Every tutorial of the app. Adding an id here is the first step of adding one. */
export const FEATURE_TUTORIAL_IDS = [
  "smart-fill",
  "smart-assign",
  "git-link",
  "issue-plan",
  "share",
  "mentions",
] as const;

export type FeatureTutorialId = (typeof FEATURE_TUTORIAL_IDS)[number];

/** The ids of the tutorials the account has seen, as an array. */
export const FEATURE_TUTORIALS_SEEN_META_KEY = "feature_tutorials_seen";

type Metadata = Record<string, unknown> | null | undefined;

const KNOWN = new Set<string>(FEATURE_TUTORIAL_IDS);

function isTutorialId(value: unknown): value is FeatureTutorialId {
  return typeof value === "string" && KNOWN.has(value);
}

/**
 * The tutorials the account has seen. Ids of tutorials that no longer exist
 * are ignored, so removing one needs no data cleanup.
 */
export function readSeenTutorials(meta: Metadata): ReadonlySet<FeatureTutorialId> {
  const stored = meta?.[FEATURE_TUTORIALS_SEEN_META_KEY];
  return new Set(Array.isArray(stored) ? stored.filter(isTutorialId) : []);
}

/** The metadata patch that records `id` as seen, keeping the ones already there. */
export function withSeenTutorial(meta: Metadata, id: FeatureTutorialId): Record<string, FeatureTutorialId[]> {
  const seen = new Set(readSeenTutorials(meta));
  seen.add(id);
  return { [FEATURE_TUTORIALS_SEEN_META_KEY]: FEATURE_TUTORIAL_IDS.filter((known) => seen.has(known)) };
}

/** The metadata patch that makes every tutorial open again at its next encounter. */
export function withTutorialsReset(): Record<string, FeatureTutorialId[]> {
  return { [FEATURE_TUTORIALS_SEEN_META_KEY]: [] };
}
