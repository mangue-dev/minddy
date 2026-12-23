/**
 * Deletions made one after the other (MIN-1266). A confirmation repeated on
 * every item stops being read, so its dialog can offer to stay away for a few
 * minutes. Only for a deletion the person sees happen and can take back, from
 * the trash or with undo; the choice covers one kind of item, never another.
 *
 * Kept in memory: a reload, or a new window, asks again.
 */
export type RepeatableDeletion =
  | "issue"
  | "objective"
  | "page"
  | "feedback"
  | "tableLine"
  | "databaseProperty";

export const REPEAT_DELETION_MINUTES = 5;

const allowedUntil = new Map<RepeatableDeletion, number>();

export function allowRepeatDeletions(kind: RepeatableDeletion): void {
  allowedUntil.set(kind, Date.now() + REPEAT_DELETION_MINUTES * 60_000);
}

export function repeatDeletionsAllowed(kind: RepeatableDeletion): boolean {
  return Date.now() < (allowedUntil.get(kind) ?? 0);
}

/** Ask again from now on. */
export function resetRepeatDeletions(): void {
  allowedUntil.clear();
}
