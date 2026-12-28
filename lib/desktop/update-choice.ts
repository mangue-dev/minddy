/**
 * What a person answers when an update waits (MIN-1368), for the app itself
 * and for the local instance it runs: install it, be asked again later, or
 * leave this version out and be asked for the next one.
 *
 * The app keeps one answer, in `userData` (`desktop/src/update-choice-store.ts`):
 * a newer version replaces the one it was about. The local instance keeps its
 * own in `instance.json` (`skippedRelease`).
 */

export const UPDATE_ANSWERS = ["update", "later", "skip"] as const;
export type UpdateAnswer = (typeof UPDATE_ANSWERS)[number];
/** The answers that put an update off. */
export type UpdateDismissal = Exclude<UpdateAnswer, "update">;

export function parseUpdateAnswer(value: unknown): UpdateAnswer | null {
  return UPDATE_ANSWERS.find((answer) => answer === value) ?? null;
}

export function parseUpdateDismissal(value: unknown): UpdateDismissal | null {
  return value === "later" || value === "skip" ? value : null;
}

/** How long "Later" keeps quiet about an update of the app. */
export const UPDATE_POSTPONE_MS = 24 * 60 * 60 * 1000;

/** Microsoft Store reports that an update exists, never its version. */
export const WINDOWS_STORE_UPDATE = "microsoft-store";

export interface DismissedUpdate {
  version: string;
  /** When to ask again; null leaves this version out for good. */
  until: number | null;
}

export function dismissedUpdate(answer: UpdateDismissal, version: string, now: number): DismissedUpdate {
  return { version, until: answer === "skip" ? null : now + UPDATE_POSTPONE_MS };
}

/** Reads the stored answer; anything else counts as no answer, so the app asks. */
export function parseDismissedUpdate(raw: unknown): DismissedUpdate | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { version, until } = raw as Partial<DismissedUpdate>;
  if (typeof version !== "string" || !version) return null;
  if (until !== null && (typeof until !== "number" || !Number.isFinite(until))) return null;
  return { version, until };
}

export function isUpdateDismissed(dismissed: DismissedUpdate | null, version: string, now: number): boolean {
  if (dismissed?.version !== version) return false;
  if (dismissed.until === null) return true;
  // Further away than a delay can be: the clock was set back since the answer.
  return now < dismissed.until && dismissed.until - now <= UPDATE_POSTPONE_MS;
}
