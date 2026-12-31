import { eventKey } from "@/lib/keyboard/event-key";
import { resolveKeyToken } from "@/lib/keyboard/shortcuts";

/**
 * Control+`, on a Mac too: what GitHub Desktop opens a repository's terminal
 * with, and VS Code its own. Many layouts have no bare backtick, so the key
 * under Escape counts whatever it types; a Mac with an ISO keyboard calls that
 * key `IntlBackslash`, which on a PC is the one next to the left Shift.
 */
export function isTerminalShortcut(
  e: Pick<KeyboardEvent, "key" | "code" | "repeat" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">,
): boolean {
  if (e.repeat || !e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return false;
  return eventKey(e) === "`" || e.code === "Backquote" || (e.code === "IntlBackslash" && resolveKeyToken("mod") === "⌘");
}
