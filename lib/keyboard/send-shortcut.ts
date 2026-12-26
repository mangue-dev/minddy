/**
 * The SEND shortcut, decided in one place for the whole application
 * (MIN-1333). The key depends on what is being written:
 *
 * - a **message** (`composer`): a chat message, a comment, a reply. Enter
 *   sends it, as everywhere people talk. An account can ask for ⌘/Ctrl + Enter
 *   instead (`mod-enter`), and a touch screen breaks the line on Enter
 *   (use-send-mode.tsx);
 * - a **long text** (`form`): a description, a wizard step, instructions for
 *   an agent, a review. Enter belongs to the paragraph, and only ⌘/Ctrl + Enter
 *   sends, whatever the account chose.
 *
 * **⌘/Ctrl + Enter sends everywhere.** The setting adds a key and never takes
 * that one away.
 *
 * **Shift + Enter never sends.** It is the newline key of every field.
 *
 * The rule is pure, so it is tested without a DOM, and this module depends on
 * neither React nor Supabase: the server reads it too (account settings).
 */

import { isImeComposing, type ImeKeyEvent } from "./ime";

/** The two modes, in the order in which the settings screen offers them. */
export const SEND_MODES = ["enter", "mod-enter"] as const;

export type SendMode = (typeof SEND_MODES)[number];

/** What sends a message for an account that chose nothing. */
export const DEFAULT_SEND_MODE: SendMode = "enter";

/** What is being written: a message, or a long text that only ⌘/Ctrl + Enter sends. */
export type SendScope = "composer" | "form";

/** The key of `user_metadata` where the preference lives, like its neighbors
    (`smart_fill`, `numo_default_status`, …). */
export const SEND_MODE_META_KEY = "send_shortcut";

export const isSendMode = (v: unknown): v is SendMode =>
  typeof v === "string" && (SEND_MODES as readonly string[]).includes(v);

/** The send mode of the account, read in its `user_metadata`. An absence (a
    new account has no metadata at all) reads as the default. */
export function resolveSendMode(
  meta: Record<string, unknown> | null | undefined,
): SendMode {
  const value = meta?.[SEND_MODE_META_KEY];
  return isSendMode(value) ? value : DEFAULT_SEND_MODE;
}

export type SendKeyEvent = {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
} & ImeKeyEvent;

/**
 * Is this keyboard event the send shortcut?
 *
 * Without a `mode`, only ⌘/Ctrl + Enter counts: the contract of a long text.
 * A message passes the mode in effect (`useIsSendShortcut`).
 */
export function isSendShortcut(e: SendKeyEvent, mode: SendMode = "mod-enter"): boolean {
  if (e.key !== "Enter") return false;
  // The Enter that confirms an IME candidate (Japanese, Chinese, Korean) is
  // not a send. Safari reports it after `compositionend`, with `isComposing`
  // already false but `keyCode` 229, hence both checks.
  if (isImeComposing(e)) return false;
  // Shift+Enter breaks the line, always: that is what makes `enter` livable.
  if (e.shiftKey) return false;
  if (e.metaKey || e.ctrlKey) return true;
  // ⌥Enter remains with the editor (soft line break).
  return mode === "enter" && !e.altKey;
}

/**
 * The send key with one more modifier: sends without opening what it starts
 * (a new code agent conversation). ⌘/Ctrl + Enter where Enter sends; where
 * ⌘/Ctrl + Enter is already the send key, ⌘/Ctrl + Shift + Enter, as the
 * other way to submit a form (use-submit-shortcut.ts).
 */
export function isBackgroundSendShortcut(e: SendKeyEvent, mode: SendMode): boolean {
  if (e.key !== "Enter" || isImeComposing(e) || e.altKey) return false;
  return (e.metaKey || e.ctrlKey) && !!e.shiftKey === (mode === "mod-enter");
}
