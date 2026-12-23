"use client";

import { useEffect, useState, type ComponentProps, type ComponentType } from "react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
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

const loadTableMenu = () => import("@/components/editor/table-menu").then((module) => module.TableMenu);

/** The table menu, from the first time the caret is in a table. */
export function DeferredTableMenu({ editor }: { editor: Editor }) {
  const inTable = useEditorState({
    editor,
    selector: ({ editor: current }) => tableAround(current.state.selection.$from) !== null,
  });
  const TableMenu = usePart(inTable, loadTableMenu);
  return TableMenu && <TableMenu editor={editor} />;
}

type MobileToolbar = typeof import("@/components/editor/mobile-editor-toolbar").MobileEditorToolbar;

const loadMobileToolbar = () =>
  import("@/components/editor/mobile-editor-toolbar").then((module) => module.MobileEditorToolbar);

/** The keyboard toolbar: mounted on a phone only, and loaded there at once. */
export function DeferredMobileEditorToolbar(props: ComponentProps<MobileToolbar>) {
  const Toolbar = usePart(true, loadMobileToolbar);
  return Toolbar && <Toolbar {...props} />;
}
