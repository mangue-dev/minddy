"use client";

import { useEffect, useState, type ComponentProps, type ComponentType } from "react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { onEditorDom } from "@/components/editor/editor-dom";
import { tableAround } from "@/components/pages/table-editing";

/**
 * Parts of the editor that load when they are first needed, so opening a page
 * does not download them (scripts/route-js-budget.json).
 *
 * Not `React.lazy`: a chunk that fails to load, offline for instance, would
 * throw and take the text being edited down with it. Here the part is missing
 * and the next need asks again.
 */
function usePart<Props>(
  needed: boolean,
  load: () => Promise<ComponentType<Props>>
): ComponentType<Props> | null {
  const [part, setPart] = useState<{ Component: ComponentType<Props> } | null>(null);
  useEffect(() => {
    if (!needed || part) return;
    let mounted = true;
    load().then(
      (Component) => {
        if (mounted) setPart({ Component });
      },
      () => {}
    );
    return () => {
      mounted = false;
    };
  }, [needed, part, load]);
  return part?.Component ?? null;
}

const loadTableControls = () =>
  import("@/components/editor/table-controls").then((module) => module.TableControls);

/** The handles of a table, from the first time the caret or the pointer is in
    one. */
export function DeferredTableControls({ editor }: { editor: Editor }) {
  const [pointed, setPointed] = useState(false);
  const inTable = useEditorState({
    editor,
    selector: ({ editor: current }) => tableAround(current.state.selection.$from) !== null,
  });
  useEffect(() => {
    if (pointed) return;
    return onEditorDom(editor, (dom) => {
      const over = (event: PointerEvent) => {
        if (event.target instanceof Element && event.target.closest(".page-table")) setPointed(true);
      };
      dom.addEventListener("pointerover", over, { passive: true });
      return () => dom.removeEventListener("pointerover", over);
    });
  }, [editor, pointed]);
  const TableControls = usePart(inTable || pointed, loadTableControls);
  return TableControls && <TableControls editor={editor} />;
}

type MobileToolbar = typeof import("@/components/editor/mobile-editor-toolbar").MobileEditorToolbar;

const loadMobileToolbar = () =>
  import("@/components/editor/mobile-editor-toolbar").then((module) => module.MobileEditorToolbar);

/** The keyboard toolbar: mounted on a phone only, and loaded there at once. */
export function DeferredMobileEditorToolbar(props: ComponentProps<MobileToolbar>) {
  const Toolbar = usePart(true, loadMobileToolbar);
  return Toolbar && <Toolbar {...props} />;
}
