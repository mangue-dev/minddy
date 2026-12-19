"use client";

// The KEYBOARD TOOLBAR of the editor on a phone, like Notion's or Notes':
// a strip held right above the software keyboard while an editor has the
// focus. It replaces what a touch screen cannot reach comfortably — the
// selection bubble, the block gutter, the “@” and “/” menus that open under a
// caret the keyboard hides:
// - the microphone, first, dictates at the caret, cleaned up as Markdown so
//   a dictated list or checklist lands as blocks (MIN-984);
// - “+” lists the blocks of this editor's catalog in a bottom sheet, and runs
//   the one picked at the caret like the “/” menu would;
// - “@” opens the mentions in a bottom sheet (typing “@” stays a letter);
// - the inline formats, indent/outdent inside a list, comment on a page;
// - the last button puts the keyboard away.
//
// It also keeps the caret in sight: after each change of selection, and when
// the keyboard opens, the line being written is scrolled above the toolbar
// with some room under it.
//
// Buttons prevent `pointerdown`/`mousedown`, so a tap never takes the focus
// away from the editor (which would close the keyboard and the toolbar).

import { useDictationAvailable } from "@/lib/use-ai-availability";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  AtIcon,
  CheckIcon,
  ChevronDownIcon,
  CodeSimpleIcon,
  Search01Icon,
  Link02Icon,
  MessageAdd01Icon,
  Mic01Icon,
  SquareIcon,
  TextBoldIcon,
  TextColorIcon,
  TextIndentLessIcon,
  TextIndentMoreIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { useEditorState } from "@tiptap/react";
import { AppIcon } from "@/components/icon";
import { Spinner } from "@/components/ui/spinner";
import { DictationPill } from "@/components/ai-elements/dictation-pill";
import { useDictationRecorder } from "@/components/ai-elements/use-dictation-recorder";
import { insertDictatedMarkdown } from "@/components/editor/dictation-insert";
import { useAuthOptional } from "@/lib/auth-context";
import { searchInputClass } from "@/components/search-menu";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { MobileSheetContent, MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import { cn } from "@/lib/utils";
import { MarkdownLinkEditDialog } from "@/components/markdown-link-menu";
import {
  MentionFigure,
  filterMentions,
  sectionedMentions,
  useMentionSectionLabel,
  type MentionOption,
} from "@/components/mention-suggest";
import { mentionAttrsFromOption } from "@/lib/mention-attributes";
import { isMentionLinkType } from "@/lib/mention-link";
import { primeMentionLabel } from "@/lib/mention-resolution";
import { dateMentionOptions, datesFirst, requestDatePicker } from "@/lib/mention-date";
import { withDateMentions } from "@/lib/mention-menu";
import {
  PAGE_COLORS,
  activePageColor,
  insertBlock,
  setPageColor,
  type PageColor,
  type PageColorKind,
} from "@/components/pages/blocks";
import { PageColorName } from "@/components/pages/page-comment-bubble";
import {
  filterSlashItems,
  sectionedSlashItems,
  type PageSlashItem,
} from "@/components/pages/page-slash-command";
import { useWeekStart } from "@/lib/use-week-start";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { ScrollFadeEdges } from "@/components/scroll-fade-edges";
import { useMergedRef } from "@/components/ui/menu-scroll-fade";
import { visibleBand } from "@/lib/visible-band";
import { isFocusingOffscreen } from "@/lib/use-mobile-layout";

/**
 * The island's height, and the gap it keeps around itself. Every field typed
 * in sits the same gap above the keyboard (app/globals.css, `[data-keyboard-dock]`).
 */
const TOOLBAR_HEIGHT = 52;
const TOOLBAR_GAP = 8;
/** What the sheets above the keyboard reserve for it (app/globals.css). */
const TOOLBAR_RESERVE = TOOLBAR_HEIGHT + TOOLBAR_GAP * 2;
/** The room kept between the caret's line and the toolbar. */
const CARET_ROOM = 48;

function scrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let element = node?.parentElement ?? null; element; element = element.parentElement) {
    const { overflowY } = getComputedStyle(element);
    if ((overflowY === "auto" || overflowY === "scroll") && element.scrollHeight > element.clientHeight) {
      return element;
    }
  }
  return null;
}

/**
 * Scroll the caret's line above the toolbar, with room to read what is typed.
 * The one scroll of the selection on mobile: ProseMirror hands its own over
 * (components/editor/rich-editor.tsx), so typing at the foot of the notebook
 * no longer jumped twice (MIN-870). Smooth, towards an absolute position: the
 * caret and the scroll move together, so a call made while an earlier scroll
 * is still running aims at the same place instead of adding to it.
 */
export function revealSelection(view: EditorView) {
  // A field taking the focus spends one frame off screen
  // (lib/use-mobile-layout.ts): its caret is read once it is back, or the
  // scroll aimed 2000px above and sent the panel to its top.
  if (isFocusingOffscreen(view.dom)) {
    requestAnimationFrame(() => {
      if (!view.isDestroyed) revealSelection(view);
    });
    return;
  }
  let caret: { top: number; bottom: number };
  try {
    caret = view.coordsAtPos(view.state.selection.head);
  } catch {
    return;
  }
  const band = visibleBand();
  const bottom = band.bottom - TOOLBAR_RESERVE - CARET_ROOM;
  const delta = caret.bottom > bottom ? caret.bottom - bottom : caret.top < band.top + 8 ? caret.top - band.top - 8 : 0;
  if (!delta) return;
  // Never the document: the app shell pins it, and a scrolled document is
  // what slid the whole app under the status bar.
  const parent = scrollParent(view.dom as HTMLElement);
  if (!parent) return;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  parent.scrollTo({ top: parent.scrollTop + delta, behavior: smooth ? "smooth" : "auto" });
}

export function revealCaret(editor: Editor) {
  if (editor.isDestroyed || !editor.isFocused) return;
  revealSelection(editor.view);
}

/** A section's header in a sheet, as in the “/” and “@” menus. */
function SheetSectionHeader({ label }: { label: string }) {
  return <div role="presentation" data-mobile-sheet-heading className="px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground group-first/section:pt-1">{label}</div>;
}

/** A row of the two sheets: the blocks' list sets the size for both. */
function SheetRow({ onPick, children }: { onPick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onPick}
      data-mobile-sheet-row
      className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-lg px-3 text-left text-sm active:bg-control"
    >
      {children}
    </button>
  );
}

/**
 * Lets the tools scroll inside a modal sheet. A Radix dialog locks scrolling
 * outside its content (react-remove-scroll, listening on the document), and
 * the strip is rendered on the body: every swipe on it was cancelled.
 * Stopping the move on the strip keeps it from that lock.
 */
function scrollableOutsideDialogs(node: HTMLDivElement | null) {
  if (!node) return;
  const keep = (event: TouchEvent) => event.stopPropagation();
  node.addEventListener("touchmove", keep, { passive: true });
  return () => node.removeEventListener("touchmove", keep);
}

function ToolbarButton({ label, active = false, disabled = false, pinned = false, onPress, children }: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  /** Outside the carousel, at the strip's end. */
  pinned?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cn(
        "group/tool flex h-full shrink-0 touch-manipulation items-center justify-center text-foreground/80 disabled:opacity-40",
        // A carousel slot: a quarter of the strip's content box, whose inline
        // padding is half a slot on each side (below), so the phone shows four
        // whole slots and half of the next one on every side that has more:
        // at the start on the right, at the end on the left, in between on
        // both. Each snaps half a slot from the left edge (`scroll-px`). On a
        // tablet a fixed slot instead: the strip is wide enough for every
        // tool at once, and a share of its width made each slot 300px wide.
        pinned ? "w-16" : "grow-0 basis-1/4 snap-start min-[744px]:basis-[4.5rem]",
      )}
    >
      {/* The highlight sits inside the touch target, with room around it. */}
      <span
        className={cn(
          "flex h-10 w-14 items-center justify-center rounded-full group-active/tool:bg-control",
          active && "bg-control text-foreground",
        )}
      >
        {children}
      </span>
    </button>
  );
}

export function MobileEditorToolbar({
  editor,
  slashItems,
  mentionItems,
  onMentionQuery,
  onComment,
  onDictate,
}: {
  editor: Editor;
  /** The “/” catalog of this editor, read when the sheet opens. */
  slashItems: () => PageSlashItem[];
  /** The mentions this surface offers; absent where it has none. */
  mentionItems?: () => MentionOption[];
  onMentionQuery?: () => void;
  /** Comment on the block under the caret (pages). */
  onComment?: () => void;
  /** The surface's own dictation (the notebook's tasks), in place of the
   *  Markdown one. */
  onDictate?: () => void;
}) {
  const locale = useLocale();
  const weekStart = useWeekStart();
  const t = useTranslations("Pages");
  const tPicker = useTranslations("Picker");
  const tDictate = useTranslations("Dictate");
  // /api/transcribe needs a session: no microphone where nobody is signed in.
  const signedIn = !!useAuthOptional()?.user;
  // Without speech to text (MIN-851) the microphone is not offered.
  const dictationAvailable = useDictationAvailable();
  const colorName = useTranslations("Categories.colors");
  const [focused, setFocused] = useState(() => editor.isFocused);
  const [sheet, setSheet] = useState<"blocks" | "mentions" | "color" | null>(null);
  const [query, setQuery] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  // Where the caret was when a sheet opened: the sheet takes the focus.
  const insertAt = useRef(0);
  // A finger on the strip. A tap moves the focus off the editor before its
  // click arrives, whatever `pointerdown` prevents: the strip must stay for
  // that click instead of hiding with the editor's blur.
  const pressing = useRef(false);
  // The carousel's edges fade where more tools hide, and only there.
  const { ref: fadeRef, scrollProps, edges } = useScrollFade<HTMLDivElement>("x");
  const carouselRef = useMergedRef(fadeRef, scrollableOutsideDialogs);
  // Where the caret was when the take started: the dictation pill takes the
  // focus while it runs, and the text lands back there.
  const dictateAt = useRef(0);
  const dictation = useDictationRecorder({
    context: "editor_markdown",
    onTranscription: (text) => insertDictatedMarkdown(editor, dictateAt.current, text),
  });

  useEffect(() => {
    let frame = 0;
    const reveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => revealCaret(editor));
    };
    // A short grace on blur: a tap on the toolbar or a sheet opening moves
    // the focus for an instant, and the strip must not flicker.
    let blurTimer: ReturnType<typeof setTimeout> | undefined;
    const onFocus = () => {
      clearTimeout(blurTimer);
      setFocused(true);
      reveal();
    };
    const onBlur = () => {
      blurTimer = setTimeout(() => {
        if (!pressing.current) setFocused(editor.isFocused);
      }, 120);
    };
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    editor.on("selectionUpdate", reveal);
    window.visualViewport?.addEventListener("resize", reveal);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(blurTimer);
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
      editor.off("selectionUpdate", reveal);
      window.visualViewport?.removeEventListener("resize", reveal);
    };
  }, [editor]);

  // The sheets above the keyboard make room for the strip while it shows.
  const visible = focused && sheet === null && !linkOpen;
  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    root.style.setProperty("--mobile-editor-toolbar", `${TOOLBAR_RESERVE}px`);
    // The bottom navigation steps aside: both sit right above the keyboard.
    root.dataset.mobileToolbarOpen = "";
    return () => {
      root.style.removeProperty("--mobile-editor-toolbar");
      delete root.dataset.mobileToolbarOpen;
    };
  }, [visible]);

  // Where the strip sits: right above the keyboard, through the keyboard
  // tokens lib/use-mobile-layout.ts publishes. It reads them like the sheets
  // do, so it rises with them when the keyboard opens instead of popping in
  // at its final place, and app/globals.css hides it once no keyboard is up
  // (MIN-870). Measuring the visual viewport here read `innerHeight`, which
  // iOS Safari shrinks with the keyboard.

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      strike: current.isActive("strike"),
      code: current.isActive("code"),
      link: current.isActive("link"),
      canIndent: current.can().sinkListItem("listItem") || current.can().sinkListItem("taskItem"),
      canOutdent: current.can().liftListItem("listItem") || current.can().liftListItem("taskItem"),
      text: activePageColor(current, "text"),
      background: activePageColor(current, "background"),
    }),
  });

  const open = (next: "blocks" | "mentions" | "color") => {
    insertAt.current = editor.state.selection.from;
    setQuery("");
    if (next === "mentions") onMentionQuery?.();
    setSheet(next);
  };
  const close = () => setSheet(null);
  const dictate = () => {
    if (onDictate) {
      onDictate();
      return;
    }
    if (dictation.status === "recording") dictation.stop();
    else if (dictation.status === "idle") {
      dictateAt.current = editor.state.selection.from;
      dictation.start();
    }
  };
  const at = () => Math.min(insertAt.current, editor.state.doc.content.size);

  // Grouped by the same sections as the “/” and “@” menus of a computer.
  const blockSections = useMemo(
    () => sectionedSlashItems(sheet === "blocks" ? filterSlashItems(slashItems(), query) : []).sections,
    [sheet, slashItems, query],
  );
  const mentionSections = useMemo(
    () => {
      if (sheet !== "mentions" || !mentionItems) return sectionedMentions([]).sections;
      const found = filterMentions(mentionItems(), query);
      const dates = dateMentionOptions(query, locale, new Date(), tPicker("mentionPickDate"), weekStart);
      return sectionedMentions(withDateMentions(found, dates, datesFirst(query, locale))).sections;
    },
    [sheet, mentionItems, query, locale, tPicker, weekStart],
  );
  const mentionSectionLabel = useMentionSectionLabel();

  const pickBlock = (item: PageSlashItem) => {
    close();
    const range = { from: at(), to: at() };
    editor.commands.focus(range.from);
    if (item.block) insertBlock(item.block, editor, range);
    else item.run(editor, range);
  };
  const pickMention = (option: MentionOption) => {
    close();
    if (isMentionLinkType(option.type)) {
      primeMentionLabel(option.type, option.id, option.label, option.objectiveStatus, option.meta);
    }
    if (option.openPicker) requestDatePicker();
    editor
      .chain()
      .focus(at())
      .insertContentAt(at(), [
        { type: "mention", attrs: mentionAttrsFromOption(option) },
        { type: "text", text: " " },
      ])
      .run();
  };
  // The selection stays in the editor's state while the sheet has the focus:
  // the color applies to it once the editor takes the focus back.
  const pickColor = (kind: PageColorKind, color: PageColor | null) => {
    close();
    setPageColor(editor, kind, color);
  };
  const indent = () =>
    editor.chain().focus().sinkListItem("taskItem").run() ||
    editor.chain().focus().sinkListItem("listItem").run();
  const outdent = () =>
    editor.chain().focus().liftListItem("taskItem").run() ||
    editor.chain().focus().liftListItem("listItem").run();

  const strip = visible && typeof document !== "undefined"
    ? createPortal(
        <div
          role="toolbar"
          aria-label={t("mobileToolbar")}
          data-mobile-editor-toolbar
          // Listed by lib/overlay-dismiss: a tap here is not "outside" for the
          // sheet or dialog around the editor (the notebook closed on it).
          onPointerDownCapture={() => {
            pressing.current = true;
          }}
          onPointerUpCapture={() => {
            // Past the click that follows, or the drag that scrolled the strip.
            setTimeout(() => {
              pressing.current = false;
              if (!editor.isDestroyed && !editor.isFocused && sheet === null && !linkOpen) {
                setFocused(false);
              }
            }, 400);
          }}
          // An island above the keyboard, its own surface with margins: the
          // tools scroll inside it, and hiding the keyboard stays pinned on the
          // right. `pointer-events-auto`: on the body, under a modal sheet (the
          // notebook) that sets `pointer-events: none` on everything else.
          className="pointer-events-auto fixed inset-x-2 z-[80] flex items-center overflow-hidden rounded-full border border-border bg-popover text-popover-foreground shadow-lg"
          style={{ height: TOOLBAR_HEIGHT, bottom: `calc(var(--mobile-keyboard-inset, 0px) + ${TOOLBAR_GAP}px)` }}
        >
          {/* A carousel, as in Apple Notes: wide slots that snap one by one,
              not a free scroll. */}
          <div className="relative flex h-full min-w-0 flex-1">
            <div ref={carouselRef} onScroll={scrollProps.onScroll}
              className="no-scrollbar flex h-full min-w-0 flex-1 snap-x snap-mandatory items-center overflow-x-auto overflow-y-hidden overscroll-x-contain max-[743px]:px-[10%] max-[743px]:scroll-px-[10%]"
              style={{ touchAction: "pan-x" }}>
              {signedIn && dictationAvailable && (
                <ToolbarButton
                  label={dictation.status === "recording" ? tDictate("stop") : tDictate("start")}
                  active={dictation.status !== "idle"}
                  disabled={dictation.status === "starting" || dictation.status === "processing"}
                  onPress={dictate}
                >
                  {dictation.status === "processing" ? (
                    <Spinner className="size-5" />
                  ) : dictation.status === "recording" ? (
                    <HugeiconsIcon icon={SquareIcon} className="size-5 fill-current" />
                  ) : (
                    <HugeiconsIcon icon={Mic01Icon} className="size-6" />
                  )}
                </ToolbarButton>
              )}
              <ToolbarButton label={t("mobileInsertBlock")} onPress={() => open("blocks")}>
                <HugeiconsIcon icon={Add01Icon} className="size-6" />
              </ToolbarButton>
              {mentionItems && (
                <ToolbarButton label={t("mobileMention")} onPress={() => open("mentions")}>
                  <HugeiconsIcon icon={AtIcon} className="size-6" />
                </ToolbarButton>
              )}
              <ToolbarButton label={t("selectionBold")} active={active?.bold}
                onPress={() => editor.chain().focus().toggleBold().run()}>
                <HugeiconsIcon icon={TextBoldIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("selectionItalic")} active={active?.italic}
                onPress={() => editor.chain().focus().toggleItalic().run()}>
                <HugeiconsIcon icon={TextItalicIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("selectionStrike")} active={active?.strike}
                onPress={() => editor.chain().focus().toggleStrike().run()}>
                <HugeiconsIcon icon={TextStrikethroughIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("selectionCode")} active={active?.code}
                onPress={() => editor.chain().focus().toggleCode().run()}>
                <AppIcon icon={CodeSimpleIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("color")} active={!!(active?.text || active?.background)}
                onPress={() => open("color")}>
                <HugeiconsIcon icon={TextColorIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={active?.link ? t("selectionEditLink") : t("selectionAddLink")}
                active={active?.link} onPress={() => setLinkOpen(true)}>
                <HugeiconsIcon icon={Link02Icon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("mobileOutdent")} disabled={!active?.canOutdent} onPress={outdent}>
                <HugeiconsIcon icon={TextIndentLessIcon} className="size-6" />
              </ToolbarButton>
              <ToolbarButton label={t("mobileIndent")} disabled={!active?.canIndent} onPress={indent}>
                <HugeiconsIcon icon={TextIndentMoreIcon} className="size-6" />
              </ToolbarButton>
              {onComment && (
                <ToolbarButton label={t("commentSelection")} onPress={onComment}>
                  <HugeiconsIcon icon={MessageAdd01Icon} className="size-6" />
                </ToolbarButton>
              )}
            </div>
            {/* Narrower than the half slot at the edge on a phone, so the
                half-cut button stays readable under it. */}
            <ScrollFadeEdges edges={edges} axis="x" from="from-popover" className="w-5 min-[744px]:w-10" />
          </div>
          <ToolbarButton pinned label={t("mobileHideKeyboard")} onPress={() => editor.commands.blur()}>
            <HugeiconsIcon icon={ChevronDownIcon} className="size-6" />
          </ToolbarButton>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      {strip}
      <Sheet open={sheet !== null} onOpenChange={(next) => { if (!next) close(); }}>
        <MobileSheetContent side="bottom" aria-describedby={undefined}
          className="mobile-picker-sheet gap-2 p-2 pt-12"
          // The search field would raise the keyboard over the list: the
          // list is reachable at once, the field on a tap.
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // The selection is the editor's: right after a pick, or where it
            // was when the sheet was dismissed.
            if (!editor.isDestroyed) editor.commands.focus();
          }}>
          <SheetTitle className="mobile-picker-title truncate">
            {sheet === "mentions" ? t("mobileMention") : sheet === "color" ? t("color") : t("mobileInsertBlock")}
          </SheetTitle>
          {/* The sheets' search field (app/globals.css), under the title. */}
          {sheet !== "color" && <div data-mobile-sheet-search>
            <HugeiconsIcon icon={Search01Icon} className="shrink-0" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tPicker("search")}
              aria-label={tPicker("search")}
              className={searchInputClass}
            />
          </div>}
          <MobileSheetScrollArea className="max-h-[min(50dvh,calc(var(--mobile-sheet-room,100dvh)-6rem))]">
            {sheet === "blocks" && blockSections.map((section) => (
              <div key={section.id ?? "none"} role="group" className="group/section" aria-label={section.items[0]?.section?.label}>
                {section.items[0]?.section && <SheetSectionHeader label={section.items[0].section.label} />}
                {section.items.map((item) => (
                  <SheetRow key={item.key} onPick={() => pickBlock(item)}>
                    <AppIcon icon={item.icon} className="size-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </SheetRow>
                ))}
              </div>
            ))}
            {sheet === "color" && (["text", "background"] as const).map((kind) => (
              <div key={kind} className="pb-1">
                <div className="px-3 pb-1 pt-2 text-xs text-muted-foreground">
                  {kind === "text" ? t("colorText") : t("colorBackground")}
                </div>
                {[null, ...PAGE_COLORS].map((color) => (
                  <SheetRow key={`${kind}:${color ?? "none"}`} onPick={() => pickColor(kind, color)}>
                    <span className="min-w-0 flex-1">
                      <PageColorName kind={kind} color={color} label={color ? colorName(color) : t("colorNone")} />
                    </span>
                    {active?.[kind] === color && <HugeiconsIcon icon={CheckIcon} className="size-4 shrink-0" />}
                  </SheetRow>
                ))}
              </div>
            ))}
            {sheet === "mentions" && mentionSections.map((section) => {
              const label = section.id === null ? null : mentionSectionLabel(section.id, section.items.length);
              return (
                <div key={section.id ?? "none"} role="group" className="group/section" aria-label={label ?? undefined}>
                  {label && <SheetSectionHeader label={label} />}
                  {section.items.map((option) => (
                    <SheetRow key={`${option.type}:${option.id}`} onPick={() => pickMention(option)}>
                      <MentionFigure option={option} />
                      <span className="min-w-0 truncate">
                        {option.label}
                        {option.detail && <span className="ml-1.5 text-muted-foreground">{option.detail}</span>}
                      </span>
                    </SheetRow>
                  ))}
                </div>
              );
            })}
            {((sheet === "blocks" && blockSections.length === 0) || (sheet === "mentions" && mentionSections.length === 0)) && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">{tPicker("noResults")}</p>
            )}
          </MobileSheetScrollArea>
        </MobileSheetContent>
      </Sheet>
      <MarkdownLinkEditDialog editor={editor} open={linkOpen} onOpenChange={setLinkOpen} />
      <DictationPill recorder={dictation} />
    </>
  );
}
