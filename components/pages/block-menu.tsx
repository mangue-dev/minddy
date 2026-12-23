"use client";

// The menu ⋯ of a page block.
//
// What to see when reading it: there is NO list of blocks here. THE
// submenu “transform to” is `turnIntoItems(editor)`, that is to say the
// register (MIN-267) filtered on what is convertible, in its order, with
// its active entry checked and its shortcut displayed. The day we add a
// array block, this file does not move — and the shortcut it displays is
// exactly the one that the keyboard triggers, since both read the same
// descriptor field.
//
// The same for the colors: the palette comes from blocks/color.ts, therefore from
// that of the product labels, and each color's NAME is painted with the CSS
// tokens that will paint the text (PageColorName): the entry cannot lie about
// the result.
//
// Everything related to the document is in block-actions.ts: this component does not
// only calls, so that the behavior remains testable without an interface.

import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { CheckIcon, CodeSimpleIcon, ColorPickerIcon, Copy01Icon, DatabaseIcon, Delete02Icon, Link02Icon, MessageAdd01Icon, RepeatOne02Icon } from "@hugeicons/core-free-icons";
import * as React from "react";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { NumoIcon } from "@/components/numo-icon";
import { useBuildActions } from "@/components/agent/build-actions";
import { useTaskSurface, type TaskSurface } from "@/components/scratchpad/task-surface";
import { useAuthOptional } from "@/lib/auth-context";
import { resolvePromptCopyAutoStart } from "@/lib/prompt-copy-auto-start";
import { useAskNumoAboutSelection } from "@/lib/use-ask-numo-about-selection";
import type { Editor } from "@tiptap/core";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSearchScope,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { writeClipboardText } from "@/lib/clipboard";
import { KbdShortcut } from "@/components/ui/kbd";
import {
  PAGE_COLORS,
  activeCalloutColor,
  activePageColor,
  setCalloutColor,
  setPageColor,
  turnIntoItems,
  type PageColor,
  type PageColorKind,
} from "@/components/pages/blocks";
import {
  blockAnchorAt,
  blockMenuAbilities,
  blockRange,
  blockLink,
  copyBlocks,
  deleteBlocks,
  focusBlockRange,
  insertSubpageAfter,
  selectedBlockCount,
  selectedBlockId,
  selectedSectionRange,
  selectedSubpageId,
  selectionIsMediaOnly,
  takeSelectedSection,
  turnBlocksInto,
} from "@/components/pages/block-actions";
import { headingAbove, linkDatabase, selectedTable, tableHasImage, tableText } from "@/components/pages/table-to-database";
import { usePagesLookup } from "@/components/pages/pages-lookup";
import { PageColorName, type PageCommentAnchor } from "@/components/pages/page-comment-bubble";
import { ActionMenuSearchField, ActionPathLabel, useActionMenuSearch, type ContextMenuAction } from "@/components/issue-context-menu";
import { searchActionTree } from "@/lib/action-menu-search";

/** The color a kind currently has, and how to set it: a callout's background
 *  is the callout's own color. */
function colorChoice(editor: Editor, kind: PageColorKind) {
  const calloutColor =
    kind === "background" ? activeCalloutColor(editor) : undefined;
  const active =
    calloutColor === undefined ? activePageColor(editor, kind) : calloutColor;
  const setColor = (color: PageColor | null) =>
    calloutColor === undefined
      ? setPageColor(editor, kind, color)
      : setCalloutColor(editor, color);
  return { active, setColor };
}

/**
 * An entry of the menu as its search sees it (MIN-845). A top-level entry
 * carries the very element the menu shows (`node`); a nested one is drawn as
 * a flat result row behind its path (Turn into › Heading 1).
 */
interface BlockMenuEntry {
  id: string;
  label: string;
  keywords?: string[];
  node?: React.ReactNode;
  icon?: React.ReactNode;
  /** Painted label (a color's name in its color); `label` stays the text searched. */
  labelNode?: React.ReactNode;
  checked?: boolean;
  shortcut?: string;
  children?: BlockMenuEntry[];
  onSelect?: () => void;
}

function ColorItems({
  editor,
  kind,
  onDone,
}: {
  editor: Editor;
  kind: PageColorKind;
  onDone: () => void;
}) {
  const t = useTranslations("Pages");
  const colorName = useTranslations("Categories.colors");
  const { active, setColor } = colorChoice(editor, kind);

  return (
    <>
      <DropdownMenuItem
        onSelect={() => {
          setColor(null);
          onDone();
        }}
      >
        <span className="min-w-0 flex-1"><PageColorName kind={kind} color={null} label={t("colorNone")} /></span>
        {active === null && <HugeiconsIcon icon={CheckIcon} className="ml-auto size-3" />}
      </DropdownMenuItem>
      {PAGE_COLORS.map((color) => (
        <DropdownMenuItem
          key={`${kind}:${color}`}
          onSelect={() => {
            setColor(color);
            onDone();
          }}
        >
          <span className="min-w-0 flex-1"><PageColorName kind={kind} color={color} label={colorName(color)} /></span>
          {active === color && <HugeiconsIcon icon={CheckIcon} className="ml-auto size-3" />}
        </DropdownMenuItem>
      ))}
    </>
  );
}

/**
 * What the menu read from the selection at its last opening, kept while it
 * closes. Recomputing on close made a reduced menu (an image, a subpage)
 * repopulate with its hidden entries during the exit animation.
 */
function useHeldWhileClosed<T>(open: boolean, value: T): T {
  const held = useRef(value);
  if (open) held.current = value;
  return held.current;
}

interface BlockMenuProps {
  editor: Editor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComment?: (anchor: PageCommentAnchor) => void;
  /** Offer “Copy link to block”: only where the document has an address. */
  blockLinks?: boolean;
  /** The trigger — the margin handle, or any button. */
  children: React.ReactNode;
}

/** The Agent submenu of a section: its label and its destinations. */
interface SectionAgent {
  label: string;
  menuActions: ContextMenuAction[];
}

/**
 * A section (one top-level heading) goes to an agent as a task does: at
 * minddy's code agent, in a connected app or copied, through the surface the
 * editor sits on (components/pages/page-task-surface.tsx). Without one,
 * nothing says what handing it over means here, and the menu mounts none of
 * the agent's hooks.
 */
export function BlockMenu(props: BlockMenuProps) {
  const surface = useTaskSurface();
  return surface
    ? <BlockMenuWithSectionAgent {...props} surface={surface} />
    : <BlockMenuBody {...props} sectionAgent={null} />;
}

function BlockMenuWithSectionAgent({ surface, ...props }: BlockMenuProps & { surface: TaskSurface }) {
  const { editor } = props;
  const startOnCopy = resolvePromptCopyAutoStart(useAuthOptional()?.user?.user_metadata);
  const t = useTranslations("Scratchpad");
  const moved = useRef(0);
  const build = useBuildActions({
    prompt: () => {
      const section = takeSelectedSection(editor, startOnCopy);
      if (!section) return null;
      moved.current = section.moved;
      return surface.copyPrompt(section.markdown);
    },
    agent: surface.agent,
    copiedMessage: () => moved.current > 0
      ? t("copiedSectionMovedToast", { count: moved.current })
      : t("copiedSectionToast"),
    movedCount: () => moved.current,
  });
  const sectionAgent = useMemo(() => ({ label: build.label, menuActions: build.menuActions }),
    [build.label, build.menuActions]);
  return <BlockMenuBody {...props} sectionAgent={sectionAgent} />;
}

function BlockMenuBody({
  editor,
  open,
  onOpenChange,
  onComment,
  blockLinks = true,
  children,
  sectionAgent,
}: BlockMenuProps & { sectionAgent: SectionAgent | null }) {
  const t = useTranslations("Pages");
  const tCommon = useTranslations("Common");
  const [pendingDelete, setPendingDelete] = useState<{
    range: { from: number; to: number };
    count: number;
  } | null>(null);

  // Recalculated at each OPENING: the selection has moved between two, and one
  // “transform to” which checks the block before is worse than no check.
  const items = useMemo(() => (open ? turnIntoItems(editor) : []), [open, editor]);
  const count = useHeldWhileClosed(
    open,
    useMemo(() => (open ? selectedBlockCount(editor) : 0), [open, editor])
  );

  /**
 * A single subpage block in selection: the menu changes VOCABULARY
 * (MIN-272).
 *
 * What we remove — “transform into” and the colors — is not a
 * comfort simplification: a link to a document does not convert en
 * quote, and its text is not text to paint, it is the title of a
 * other page, reread at each rendering. Both entries acted on a block
 * which has neither.
 *
 * And what remains speaks of the PAGE: duplicate the copy, it and its
 * subpages; delete puts it in the trash — hence the wording of the
 * sidebar, word for word, because it's the same gesture.
 */
  const subpageId = useHeldWhileClosed(
    open,
    useMemo(() => (open ? selectedSubpageId(editor) : null), [open, editor])
  );

  /**
 * An image or a file, alone in selection (MIN-282): the menu is reduced
 * for the same reason as on a subpage - what is removed has no meaning
 * on this block.
 *
 * “Transform into” and the colors, as for the subpage: a file does not
 * does not become a quote, and it has no text to paint. And DUPLICATE in
 * more, what the subpage keeps: duplicating a subpage really copies the
 * page, whereas duplicating an image does not copy any bytes — it sets a second reference to the same file, which reads as a copy without being one, and deleting one side does not release any the other.
 */
  const mediaOnly = useHeldWhileClosed(
    open,
    useMemo(() => (open ? selectionIsMediaOnly(editor) : false), [open, editor])
  );
  const plain = !subpageId && !mediaOnly;
  // Beyond those two vocabularies, an action shows only where it can act:
  // no “Turn into” or colors on a divider or an equation, no Numo where
  // there is no text (blockMenuAbilities).
  const can = useHeldWhileClosed(
    open,
    useMemo(
      () => (open ? blockMenuAbilities(editor) : { turnInto: false, color: false, text: false }),
      [open, editor]
    )
  );
  const showTurnInto = plain && can.turnInto;
  const showColor = plain && can.color;
  const canComment = Boolean(onComment) && count === 1;
  // A table alone in the selection, where a database can be created.
  const pages = usePagesLookup();
  const createDatabase = pages?.createDatabase;
  const isTable = useHeldWhileClosed(
    open,
    useMemo(() => (open ? selectedTable(editor) !== null : false), [open, editor])
  );
  const showToDatabase = Boolean(createDatabase) && isTable;
  // The selected blocks' text, as the selection toolbar sends a passage;
  // absent where Numo is not.
  const askNumo = useAskNumoAboutSelection();
  const tBulk = useTranslations("BulkActions");
  const tPicker = useTranslations("Picker");
  const colorName = useTranslations("Categories.colors");
  const askAboutBlocks = () => {
    const range = blockRange(editor);
    const text = range ? editor.state.doc.textBetween(range.from, range.to, "\n", " ").trim() : "";
    if (askNumo && text) askNumo({ text });
    close();
  };

  const isSection = useHeldWhileClosed(
    open,
    useMemo(() => (open && sectionAgent ? selectedSectionRange(editor) !== null : false), [open, editor, sectionAgent])
  );
  const showAgent = sectionAgent !== null && isSection;
  const convertToDatabase = async () => {
    // Read before the menu closes; the selection can move during the round trip.
    const table = selectedTable(editor);
    close();
    if (!table || !createDatabase) return;
    const id = await createDatabase({
      title: headingAbove(editor.state.doc, table.pos) || t("blockTable"),
      table: tableText(editor, table),
    });
    if (!id || !linkDatabase(editor, table, id)) return;
    if (tableHasImage(table.node)) toast.info(t("tableKeptForImages"));
    pages?.opened?.(id);
  };
  const sendSection = (onSelect: (() => void) | undefined) => () => {
    onSelect?.();
    onOpenChange(false);
  };

  // The separator divides the actions from Delete: with nothing above it (an
  // image or a file without a block link), it would underline nothing.
  const hasActionsAbove = showTurnInto || showToDatabase || showColor || !mediaOnly || blockLinks || canComment || showAgent;

  const duplicateSubpage = async (pageId: string) => {
    const duplicate = editor.storage.subpage?.duplicate;
    // The copy's place is retained NOW: copying is a round trip
    // to the server, and the selection may have moved when he returns control.
    const at = blockRange(editor)?.to;
    if (!duplicate || at === undefined) return;
    const copy = await duplicate(pageId);
    // The block is ONLY placed if the copy was successful: a block to a page which
    // does not exist would be rendered as an orphan, for an error already reported.
    if (copy && !editor.isDestroyed) insertSubpageAfter(editor, copy, at);
  };

  const close = () => onOpenChange(false);
  const closeAndFocus = () => {
    onOpenChange(false);
    focusBlockRange(editor, blockRange(editor));
  };

  // “Copy” only fills the clipboard; the document is unchanged until a
  // paste. A subpage keeps “Duplicate”, which copies the page itself: a
  // copied subpage block would paste a second link to the same page.
  const copySelection = async () => {
    try {
      if (await copyBlocks(editor)) toast.success(t("blockCopied"));
    } catch {
      toast.error(t("blockCopyFailed"));
    }
  };

  const copyLink = async () => {
    const id = selectedBlockId(editor);
    if (!id) return;
    if (!(await writeClipboardText(blockLink(window.location.href, id)))) {
      toast.error(tCommon("copyFailed"));
      return;
    }
    toast.success(t("blockLinkCopied"));
  };

  const turnInto = (block: (typeof items)[number]["block"]) => {
    turnBlocksInto(editor, block);
    close();
  };
  const copyOrDuplicate = () => {
    if (subpageId) void duplicateSubpage(subpageId);
    else void copySelection();
    close();
  };
  const copyLinkAndClose = () => {
    void copyLink();
    close();
  };
  const commentBlock = () => {
    const range = blockRange(editor);
    const anchor = range ? blockAnchorAt(editor.state.doc, range.from) : null;
    if (anchor && onComment) onComment({ ...anchor, startNew: true });
    close();
  };
  const deleteSelection = () => {
    if (subpageId) {
      deleteBlocks(editor);
      closeAndFocus();
      return;
    }
    const range = blockRange(editor);
    if (range) setPendingDelete({ range, count: Math.max(1, count) });
    close();
  };

  const turnIntoNode = (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <HugeiconsIcon icon={RepeatOne02Icon} />
        <span className="truncate">{t("turnInto")}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-56">
        {items.map(({ block, active }) => {
          const Icon = block.icon;
          return (
            <DropdownMenuItem key={block.id} onSelect={() => turnInto(block)}>
              <AppIcon icon={Icon} />
              <span className="truncate">{t(block.labelKey)}</span>
              {active && <HugeiconsIcon icon={CheckIcon} className="size-3" />}
              {block.shortcut && (
                <DropdownMenuShortcut>
                  <KbdShortcut shortcut={block.shortcut.display} />
                </DropdownMenuShortcut>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );

  const backgroundLabel = activeCalloutColor(editor) === undefined
    ? t("colorBackground")
    : t("calloutColor");
  const colorNode = (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <HugeiconsIcon icon={ColorPickerIcon} />
        <span className="truncate">{t("color")}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-80 w-52 overflow-y-auto">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("colorText")}
        </DropdownMenuLabel>
        <ColorItems editor={editor} kind="text" onDone={close} />
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {backgroundLabel}
        </DropdownMenuLabel>
        <ColorItems editor={editor} kind="background" onDone={close} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );

  const toDatabaseNode = (
    <DropdownMenuItem onSelect={() => void convertToDatabase()}>
      <HugeiconsIcon icon={DatabaseIcon} />
      <span className="truncate">{t("tableToDatabase")}</span>
    </DropdownMenuItem>
  );
  const copyNode = (
    <DropdownMenuItem onSelect={copyOrDuplicate}>
      <HugeiconsIcon icon={Copy01Icon} />
      <span className="truncate">{subpageId ? t("duplicateBlock") : tCommon("copy")}</span>
    </DropdownMenuItem>
  );
  const linkNode = (
    <DropdownMenuItem onSelect={copyLinkAndClose}>
      <HugeiconsIcon icon={Link02Icon} />
      <span className="truncate">{t("copyBlockLink")}</span>
    </DropdownMenuItem>
  );
  const commentNode = (
    <DropdownMenuItem onSelect={commentBlock}>
      <HugeiconsIcon icon={MessageAdd01Icon} />
      <span className="truncate">{t("commentSelection")}</span>
    </DropdownMenuItem>
  );
  const askNumoNode = (
    <DropdownMenuItem onSelect={askAboutBlocks}>
      <NumoIcon animated={false} className="size-4" />
      <span className="truncate">{tBulk("askNumo")}</span>
    </DropdownMenuItem>
  );
  const agentNode = (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <HugeiconsIcon icon={CodeSimpleIcon} />
        <span className="truncate">{sectionAgent?.label}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56 max-w-80">
        {(sectionAgent?.menuActions ?? []).map((action) => (
          <DropdownMenuItem key={action.id} onSelect={sendSection(action.onSelect)}>
            {action.icon}
            <span className="truncate">{action.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
  const deleteNode = (
    <DropdownMenuItem variant="destructive" onSelect={deleteSelection}>
      <HugeiconsIcon icon={Delete02Icon} />
      {/* On a subpage, the gesture does not delete a block: it places a
 PAGE in the trash, with its descendants. The wording is that of
 the sidebar, word for word — it's the same gesture, it should not
 have two names depending on where it is triggered from. */}
      <span className="truncate">
        {subpageId ? tCommon("moveToTrash") : tCommon("delete")}
      </span>
    </DropdownMenuItem>
  );

  // Typing searches every level: a block type or a color is one row away,
  // behind the path of the submenu that holds it.
  const search = useActionMenuSearch(open);
  const colorEntries = (kind: PageColorKind, heading: string): BlockMenuEntry => {
    const { active, setColor } = colorChoice(editor, kind);
    const choose = (color: PageColor | null) => () => {
      setColor(color);
      close();
    };
    return {
      id: `color-${kind}`,
      label: heading,
      children: [
        {
          id: `${kind}:none`,
          label: t("colorNone"),
          labelNode: <PageColorName kind={kind} color={null} label={t("colorNone")} />,
          checked: active === null,
          onSelect: choose(null),
        },
        ...PAGE_COLORS.map((color) => ({
          id: `${kind}:${color}`,
          label: colorName(color),
          labelNode: <PageColorName kind={kind} color={color} label={colorName(color)} />,
          checked: active === color,
          onSelect: choose(color),
        })),
      ],
    };
  };
  const entries = (): BlockMenuEntry[] => [
    ...(showTurnInto ? [{
      id: "turn-into",
      label: t("turnInto"),
      node: turnIntoNode,
      children: items.map(({ block, active }) => ({
        id: block.id,
        label: t(block.labelKey),
        keywords: block.slash.keywords,
        icon: <AppIcon icon={block.icon} />,
        checked: active,
        shortcut: block.shortcut?.display,
        onSelect: () => turnInto(block),
      })),
    }] : []),
    ...(showToDatabase ? [{ id: "to-database", label: t("tableToDatabase"), node: toDatabaseNode }] : []),
    ...(showColor ? [{
      id: "color",
      label: t("color"),
      node: colorNode,
      children: [colorEntries("text", t("colorText")), colorEntries("background", backgroundLabel)],
    }] : []),
    ...(!mediaOnly ? [{ id: "copy", label: subpageId ? t("duplicateBlock") : tCommon("copy"), node: copyNode }] : []),
    ...(blockLinks ? [{ id: "link", label: t("copyBlockLink"), node: linkNode }] : []),
    ...(canComment ? [{ id: "comment", label: t("commentSelection"), node: commentNode }] : []),
    ...(askNumo && can.text ? [{ id: "ask-numo", label: tBulk("askNumo"), node: askNumoNode }] : []),
    ...(showAgent && sectionAgent ? [{
      id: "agent",
      label: sectionAgent.label,
      keywords: ["agent", "code", "prompt", "section"],
      node: agentNode,
      children: sectionAgent.menuActions.map((action) => ({
        id: action.id,
        label: action.label,
        keywords: action.keywords,
        icon: action.icon,
        onSelect: sendSection(action.onSelect),
      })),
    }] : []),
    { id: "delete", label: subpageId ? tCommon("moveToTrash") : tCommon("delete"), node: deleteNode },
  ];
  const results = search.query.trim() ? searchActionTree(entries(), search.query) : null;

  return (
    <>
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent
        // To the LEFT of the handle, in the margin, top-aligned with it: the
        // menu opens away from the text rather than over it. Radix flips it to
        // the right when the margin has no room for it.
        align="start"
        side="left"
        sideOffset={4}
        // Search results carry their path (Turn into › Heading 1): the menu
        // widens while it lists them rather than cutting the entry's name.
        className={results ? "w-72" : "w-60"}
        // Escape and click outside returns the cursor to the block: otherwise, the focus
        // stays on a trigger that disappears on hover, and hits
        // suivante se perd.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          focusBlockRange(editor, blockRange(editor));
        }}
      >
        <DropdownMenuSearchScope>
        <ActionMenuSearchField search={search} />

        {count > 1 && (
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            {t("blocksSelected", { count })}
          </DropdownMenuLabel>
        )}

        {results ? (
          results.length === 0 ? (
            <div className="px-2.5 py-1.5 text-sm text-muted-foreground">
              {tPicker("noResults")}
            </div>
          ) : results.map(({ action: entry, path }) => path.length === 0 ? (
            <React.Fragment key={entry.id}>{entry.node}</React.Fragment>
          ) : (
            <DropdownMenuItem key={[...path, entry.id].join("/")} onSelect={entry.onSelect}>
              {entry.icon}
              <ActionPathLabel path={path} label={entry.labelNode ?? entry.label} />
              {entry.checked && <HugeiconsIcon icon={CheckIcon} className="ml-auto size-3" />}
              {entry.shortcut && (
                <DropdownMenuShortcut>
                  <KbdShortcut shortcut={entry.shortcut} />
                </DropdownMenuShortcut>
              )}
            </DropdownMenuItem>
          ))
        ) : (
          <>
            {showTurnInto && turnIntoNode}
            {showToDatabase && toDatabaseNode}
            {showColor && colorNode}
            {(showTurnInto || showToDatabase || showColor) && <DropdownMenuSeparator />}
            {!mediaOnly && copyNode}
            {blockLinks && linkNode}
            {canComment && commentNode}
            {askNumo && can.text ? askNumoNode : null}
            {showAgent && agentNode}
            {hasActionsAbove && <DropdownMenuSeparator />}
            {deleteNode}
          </>
        )}
        </DropdownMenuSearchScope>
      </DropdownMenuContent>
    </DropdownMenu>

    <AlertDialog
      open={pendingDelete !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setPendingDelete(null);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader icon={Delete02Icon} tone="destructive">
          <AlertDialogTitle>
            {t("blockDeleteTitle", { count: pendingDelete?.count ?? 1 })}
          </AlertDialogTitle>
          <AlertDialogDescription>{t("blockDeleteBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("blockDeleteCancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              const range = pendingDelete?.range;
              if (range) editor.chain().focus().deleteRange(range).run();
              setPendingDelete(null);
              focusBlockRange(editor, range ?? null);
            }}
          >
            {tCommon("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
