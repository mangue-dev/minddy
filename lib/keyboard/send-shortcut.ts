/**
 * The SEND shortcut, decided in one place for the whole application
 * (MIN-1333). There is no setting: the key depends on what is being written.
 *
 * - a **message** (`composer`): a chat message, a comment, a reply. Enter
 *   sends it, as everywhere people talk, except on a touch screen, where it
 *   breaks the line (use-send-shortcut.ts);
 * - a **long text** (`form`): a description, a wizard step, instructions for
 *   an agent, a review. Enter belongs to the paragraph, and only ⌘/Ctrl + Enter
 *   sends.
 *
 * **⌘/Ctrl + Enter sends everywhere.** In the composer of a new code agent
 * conversation, it starts the conversation without opening it.
 *
 * **Shift + Enter never sends.** It is the newline key of every field.
 *
 * The rule is pure, so it is tested without a DOM.
 */

import { isImeComposing, type ImeKeyEvent } from "./ime";

/** What is being written: a message, or a long text that only ⌘/Ctrl + Enter sends. */
export type SendScope = "composer" | "form";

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
 * By default only ⌘/Ctrl + Enter counts: the contract of a long text. A
 * message also accepts plain Enter (`useIsSendShortcut`).
 */
export function isSendShortcut(e: SendKeyEvent, enterSends = false): boolean {
  if (e.key !== "Enter") return false;
  // The Enter that confirms an IME candidate (Japanese, Chinese, Korean) is
  // not a send. Safari reports it after `compositionend`, with `isComposing`
  // already false but `keyCode` 229, hence both checks.
  if (isImeComposing(e)) return false;
  // Shift+Enter breaks the line, always: that is what makes Enter livable.
  if (e.shiftKey) return false;
  if (e.metaKey || e.ctrlKey) return true;
  // ⌥Enter remains with the editor (soft line break).
  return enterSends && !e.altKey;
}
