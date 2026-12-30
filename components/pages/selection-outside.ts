/** Marks the selection toolbar (page-comment-bubble.tsx). */
export const SELECTION_TOOLBAR_ATTR = "data-selection-toolbar";

/** What floats over an editor without being the outside of it. */
const SURFACES = [
  `[${SELECTION_TOOLBAR_ATTR}]`,
  "[data-floating-surface]",
  "[role=dialog]",
  // A confirmation acts on the selection too: the table column it deletes is the selected one.
  "[role=alertdialog]",
  "[data-slot=alert-dialog-overlay]",
  "[role=menu]",
  "[role=listbox]",
  "[data-radix-popper-content-wrapper]",
].join(",");

/** Whether a press on `target` is outside the editor, and so ends its selection. */
export function pressedOutsideEditor(target: Element, editorDom: Element): boolean {
  if (editorDom.contains(target)) return false;
  // The editor's own chrome — the block handle and `+`, the comment button,
  // its margins — is not the outside: the handle acts on the selected blocks,
  // so pressing it must keep them selected.
  if (editorDom.closest(".page-editor")?.contains(target)) return false;
  // A surface the editor does not live in — the card, a menu, a dialog it
  // opened — keeps the selection. The dialog AROUND the editor (the
  // notebook's sheet) is just more of the outside.
  const surface = target.closest(SURFACES);
  return !surface || surface.contains(editorDom);
}
