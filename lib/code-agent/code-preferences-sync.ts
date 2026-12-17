import { hasCodePreferences, sameCodePreferences, type CodePreferences } from "./cli-preference";

/**
 * What `CodePreferencesSync` does with one copy of the account or one pick on
 * this computer: the account value now known (`seen`), the picks to write here
 * (`apply`) and those to write to the account (`push`).
 *
 * Every comparison is made against the last account value seen, never against
 * the computer alone: a copy of the account that only repeats what was seen
 * changes nothing here, so a pick made on this computer is never put back by
 * an older copy, and a pick made on another computer still arrives.
 */
export interface CodePreferencesStep {
  seen: CodePreferences | null;
  apply: CodePreferences | null;
  push: CodePreferences | null;
}

/**
 * A copy of the account. `seen` is undefined for the first copy after sign-in:
 * the account's picks then win, and an account without any takes this
 * computer's, once.
 */
export function stepFromAccount(seen: CodePreferences | null | undefined, account: CodePreferences | null,
  local: CodePreferences): CodePreferencesStep {
  const stored = account && hasCodePreferences(account) ? account : null;
  if (seen === undefined) {
    if (stored) return { seen: stored, apply: sameCodePreferences(stored, local) ? null : stored, push: null };
    return hasCodePreferences(local) ? { seen: local, apply: null, push: local } : { seen: null, apply: null, push: null };
  }
  if (!stored || sameCodePreferences(stored, seen)) return { seen, apply: null, push: null };
  return { seen: stored, apply: sameCodePreferences(stored, local) ? null : stored, push: null };
}

/** A pick on this computer: the account takes it when it differs from what the account holds. */
export function stepFromDevice(seen: CodePreferences | null, local: CodePreferences): CodePreferencesStep {
  if (!hasCodePreferences(local) || sameCodePreferences(local, seen)) return { seen, apply: null, push: null };
  return { seen: local, apply: null, push: local };
}
