import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

/** Every browser on iOS, and Safari on the Mac. The scroll below has no
    feature to detect; ProseMirror recognizes WebKit the same way. */
function isWebKit(): boolean {
  return /Apple Computer/.test(navigator.vendor);
}

/**
 * Keeps the text still under a press that brings the focus back.
 *
 * On a press, ProseMirror focuses the editor before it moves the caret, and
 * asks the browser not to scroll. WebKit reveals the editor's previous
 * selection all the same, or the start of the text when it kept none. The
 * note jumped under the pointer, and a press that moved by a pixel or two
 * then ended on another line and selected whole blocks.
 *
 * With the caret already where the press lands, WebKit has nothing to reveal.
 */
export function placeCaretBeforeFocus(view: EditorView, event: MouseEvent): void {
  if (event.button !== 0 || view.hasFocus()) return;
  const hit = view.posAtCoords({ left: event.clientX, top: event.clientY });
  if (!hit) return;
  const { node, offset } = view.domAtPos(hit.pos);
  view.dom.ownerDocument.getSelection()?.collapse(node, offset);
}

export const PressFocus = Extension.create({
  name: "pressFocus",

  addProseMirrorPlugins() {
    if (!isWebKit()) return [];
    let touch = false;
    return [
      new Plugin({
        key: new PluginKey("pressFocus"),
        props: {
          handleDOMEvents: {
            pointerdown: (_view, event) => {
              // A tap leaves the focus and the keyboard's scroll to the platform.
              touch = event.pointerType === "touch";
              return false;
            },
            mousedown: (view, event) => {
              if (!touch) placeCaretBeforeFocus(view, event);
              return false;
            },
          },
        },
      }),
    ];
  },
});
