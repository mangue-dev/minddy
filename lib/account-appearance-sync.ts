/**
 * What changed in the account's appearance since this device last saw it
 * (MIN-1077). Pure: `ThemeAccountSync` feeds it every copy of the account it
 * receives, from the auth context or from a read on return to the foreground.
 *
 * Only a CHANGE of the account value counts, never a mere difference with the
 * device: the device may hold a choice whose write has not landed yet, and an
 * account copy that has not moved since the last one says nothing new.
 */

import { resolveAccountTheme, type AccountTheme } from "./account-theme";
import { resolveThemeAppearance, type ThemeAppearance } from "./theme-presets";

export interface SeenAccountAppearance {
  /** `null` when the account has no saved mode: the device keeps its own. */
  theme: AccountTheme | null;
  appearance: ThemeAppearance;
}

export function readAccountAppearance(
  meta: Record<string, unknown> | null | undefined,
): SeenAccountAppearance {
  return {
    theme: resolveAccountTheme(meta),
    appearance: resolveThemeAppearance(meta),
  };
}

export interface AccountAppearanceChange {
  /** What to remember as the account's state from now on. */
  seen: SeenAccountAppearance;
  /** The mode to apply, when the account's mode moved to a saved value. */
  theme: AccountTheme | null;
  /** The palettes to apply, when any of them moved. */
  appearance: ThemeAppearance | null;
}

function sameAppearance(a: ThemeAppearance, b: ThemeAppearance): boolean {
  return a.light === b.light && a.dark === b.dark && a.transparency === b.transparency;
}

export function accountAppearanceChange(
  seen: SeenAccountAppearance,
  meta: Record<string, unknown> | null | undefined,
): AccountAppearanceChange {
  const next = readAccountAppearance(meta);
  return {
    seen: next,
    theme: next.theme && next.theme !== seen.theme ? next.theme : null,
    appearance: sameAppearance(next.appearance, seen.appearance) ? null : next.appearance,
  };
}
