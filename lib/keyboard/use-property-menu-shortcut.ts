"use client";

import { useEffect, useRef } from "react";
import { matchesModShiftCombo } from "@/lib/keyboard/mod-combo";
import { captureWritingSpot, restoreWritingSpot, type WritingSpot } from "@/lib/keyboard/writing-spot";

/** ⌘⇧F / Ctrl+Shift+F opens the property menu of a creation form (F for Fill:
 *  P, R, A, L, D and K already belong to the creation dialog). */
export const PROPERTY_MENU_SHORTCUT_KEY = "f";

/**
 * Opens and closes a creation form's property menu from the keyboard. Closing
 * a menu the shortcut opened returns to the text exactly where the caret was,
 * so the author goes on writing.
 *
 * Returns the menu's own handlers: spread them on `IssueActionsMenu`.
 */
export function usePropertyMenuShortcut({
  open,
  onOpenChange,
  trigger,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The menu's button: covered by a dialog stacked above, it does not answer. */
  trigger: React.RefObject<HTMLElement | null>;
}) {
  // Set only when the shortcut opened the menu, as for the project picker.
  const writingSpot = useRef<WritingSpot | null>(null);
  const latest = useRef({ open, onOpenChange });
  useEffect(() => {
    latest.current = { open, onOpenChange };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !matchesModShiftCombo(event, PROPERTY_MENU_SHORTCUT_KEY)) return;
      const { open: isOpen, onOpenChange: change } = latest.current;
      // A modal layer hides what is behind it; the menu's own does too.
      if (!isOpen && trigger.current?.closest('[aria-hidden="true"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!isOpen) writingSpot.current = captureWritingSpot();
      change(!isOpen);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [trigger]);

  return {
    onOpenChange: (next: boolean) => {
      if (next) writingSpot.current = null;
      onOpenChange(next);
    },
    onCloseAutoFocus: (event: Event) => {
      const spot = writingSpot.current;
      writingSpot.current = null;
      if (!spot) return;
      event.preventDefault();
      restoreWritingSpot(spot);
    },
  };
}
