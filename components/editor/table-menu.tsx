"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Delete02Icon,
  DeleteColumnIcon,
  DeleteRowIcon,
  InsertColumnLeftIcon,
  InsertColumnRightIcon,
  InsertRowDownIcon,
  InsertRowUpIcon,
  MoreHorizontalIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { onEditorDom } from "@/components/editor/editor-dom";
import {
  alignColumns,
  columnAlign,
  selectionInTable,
  tableAround,
  type ColumnAlign,
} from "@/components/pages/table-editing";

const ALIGNMENTS = [
  { value: "left", icon: TextAlignLeftIcon, labelKey: "tableAlignLeft" },
  { value: "center", icon: TextAlignCenterIcon, labelKey: "tableAlignCenter" },
  { value: "right", icon: TextAlignRightIcon, labelKey: "tableAlignRight" },
] as const;

/** Rows and columns act on the cells selected, or on the caret's cell. The
    last row or column takes the table with it. */
function deleteOrTable(editor: Editor, command: "deleteRow" | "deleteColumn"): void {
  if (!editor.chain().focus()[command]().run()) editor.chain().focus().deleteTable().run();
}

/**
 * The rows, columns and alignment of the table the caret is in: one button on
 * the table's top right corner, there only while the table is being edited.
 *
 * It is laid out in the editor's own flow rather than floated on the body, so
 * it scrolls and is clipped with the text. Alt+F10, the usual key of an
 * editor's toolbar, opens it from the keyboard: Tab moves between cells.
 */
export function TableMenu({ editor }: { editor: Editor }) {
  const t = useTranslations("Pages");
  const layerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);

  const { tablePos, align, doc } = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      tablePos: tableAround(current.state.selection.$from)?.pos ?? null,
      align: selectionInTable(current.state) ? columnAlign(current.state) : null,
      // A new row or a longer line moves the button.
      doc: current.state.doc,
    }),
    equalityFn: (a, b) => a.tablePos === b?.tablePos && a.align === b?.align && a.doc === b?.doc,
  });

  useEffect(
    () =>
      onEditorDom(editor, (dom) => {
        const enter = () => setFocused(true);
        const leave = () => setFocused(false);
        const keydown = (event: KeyboardEvent) => {
          if (event.key !== "F10" || !event.altKey || !selectionInTable(editor.state)) return;
          event.preventDefault();
          setOpen(true);
        };
        setFocused(dom.contains(document.activeElement));
        dom.addEventListener("focusin", enter);
        dom.addEventListener("focusout", leave);
        dom.addEventListener("keydown", keydown);
        return () => {
          dom.removeEventListener("focusin", enter);
          dom.removeEventListener("focusout", leave);
          dom.removeEventListener("keydown", keydown);
        };
      }),
    [editor]
  );

  const shown = tablePos !== null && (focused || open);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!shown || !layer || tablePos === null || editor.isDestroyed) return;
    const table = editor.view.nodeDOM(tablePos);
    if (!(table instanceof HTMLElement)) return;
    const measure = () => {
      const box = table.getBoundingClientRect();
      const origin = layer.getBoundingClientRect();
      const next = { top: box.top - origin.top, right: origin.right - box.right };
      setPlace((prev) => (prev?.top === next.top && prev.right === next.right ? prev : next));
    };
    measure();
    // An image that loads above the table, or a pane that is resized.
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    observer.observe(editor.view.dom);
    return () => observer.disconnect();
  }, [editor, shown, tablePos, doc]);

  const run = (command: "addRowBefore" | "addRowAfter" | "addColumnBefore" | "addColumnAfter" | "deleteTable") =>
    editor.chain().focus()[command]().run();

  return (
    <div ref={layerRef} className="relative h-0">
      {shown && place && (
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("tableMenu")}
              shortcut={["Alt", "F10"]}
              // The press keeps the caret in its cell: without the editor's
              // focus the button would leave before the menu opens.
              onMouseDown={(event) => event.preventDefault()}
              className="absolute z-10 size-6 -translate-y-3/4"
              style={{ top: place.top, right: place.right }}
            >
              <HugeiconsIcon icon={MoreHorizontalIcon} className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!editor.isDestroyed) editor.commands.focus(undefined, { scrollIntoView: false });
            }}
          >
            <DropdownMenuItem onSelect={() => run("addRowBefore")}>
              <HugeiconsIcon icon={InsertRowUpIcon} />
              {t("tableRowAbove")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run("addRowAfter")}>
              <HugeiconsIcon icon={InsertRowDownIcon} />
              {t("tableRowBelow")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run("addColumnBefore")}>
              <HugeiconsIcon icon={InsertColumnLeftIcon} />
              {t("tableColumnLeft")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => run("addColumnAfter")}>
              <HugeiconsIcon icon={InsertColumnRightIcon} />
              {t("tableColumnRight")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={align ?? ""}
              onValueChange={(value) => alignColumns(value as ColumnAlign)(editor.state, editor.view.dispatch)}
            >
              {ALIGNMENTS.map(({ value, icon, labelKey }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  <HugeiconsIcon icon={icon} />
                  {t(labelKey)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            {/* No confirmation: ⌘Z restores an edit of the text (DESIGN.md). */}
            <DropdownMenuItem onSelect={() => deleteOrTable(editor, "deleteRow")}>
              <HugeiconsIcon icon={DeleteRowIcon} />
              {t("tableDeleteRow")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => deleteOrTable(editor, "deleteColumn")}>
              <HugeiconsIcon icon={DeleteColumnIcon} />
              {t("tableDeleteColumn")}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => run("deleteTable")}>
              <HugeiconsIcon icon={Delete02Icon} />
              {t("tableDelete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
