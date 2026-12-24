"use client";

import { OVERLAY_COLLISION_PADDING } from "@/components/ui/menu-surface";
import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isDatabaseNumberDraft, type DatabaseValue } from "@/lib/page-databases";
import { detectDatabaseNumberFormat, evaluateDatabaseNumber } from "@/lib/page-database-number";
import { useArrowField } from "@/lib/use-arrow-field";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { MobileSheetContent } from "@/components/ui/mobile-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { isImeComposing } from "@/lib/keyboard/ime";
import type { MentionOption } from "@/components/mention-suggest";
import { useMentionLinks } from "@/components/mention-links";
import { DatabaseCellText } from "./database-cell-text";
import { useDatabaseMentions } from "./database-mentions-context";
import {
  DATABASE_TEXT_MAX_LENGTH,
  databaseTextDraft,
  databaseTextOverhead,
  databaseTextStored,
  hasDatabaseMention,
  type DatabaseMentionToken,
} from "@/lib/database-text-mentions";
import { findActiveMentionQuery, filterMentionItems } from "@/lib/mention-menu";
import { groupBySection, mentionSection, walkSuggestions } from "@/lib/suggestion-menu";
import { isMentionLinkType, mentionMarkdown, type MentionLink } from "@/lib/mention-link";
import { knownMentionLabel, shownMentionLabel } from "@/lib/mention-resolution";

// The "@" list loads with the first "@" typed in a cell, not with the table.
const MentionSuggestions = lazy(() =>
  import("@/components/mention-suggest").then((module) => ({ default: module.MentionSuggestions })));

/** The "@" query being typed: where its "@" stands, what follows it. */
interface CellMentionQuery {
  start: number;
  end: number;
  query: string;
}

/** The menu's options in the order its keyboard walks them. */
function cellMentionOptions(items: readonly MentionOption[], query: string): MentionOption[] {
  return groupBySection(filterMentionItems(items, query), mentionSection).ordered;
}

/** A floating editor occupies the cell's visual position without resizing its
    row. On a phone it is a bottom sheet instead: a field over a 48 px cell is
    too small to type into, and the keyboard would cover it. */
export function DatabaseCellEditor({
  value,
  numeric,
  display,
  label,
  className,
  empty,
  save,
}: {
  value: DatabaseValue;
  /** How the stored value reads in the cell; the stored value when omitted. */
  display?: string;
  numeric: boolean;
  label: string;
  className: string;
  empty: string;
  /** `typed` is the text as entered: a number cell's unit sets its column's format. */
  save: (value: DatabaseValue, expected: DatabaseValue, typed: string) => unknown;
}) {
  const t = useTranslations("PageDatabase");
  const tCommon = useTranslations("Common");
  const mobile = useMobileLayout() === true;
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const closing = useRef(false);
  const expected = useRef(value);
  const focusInput = useCallback((node: HTMLTextAreaElement | null) => {
    input.current = node;
    if (node) {
      node.focus({ preventScroll: true });
      node.select();
    }
  }, []);
  // “->” becomes “→” while typing, in text cells only — a number draft is
  // never retouched by the rule. The hook borrows `focusInput` so its caret
  // restore aims at the same node this callback focuses.
  const arrow = useArrowField(focusInput);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  // Mentions (MIN-1187): text cells only, when the page offers its sources.
  const mentionSources = useDatabaseMentions();
  const links = useMentionLinks();
  const mentions = numeric ? null : mentionSources;
  const tokens = useRef<DatabaseMentionToken[]>([]);
  const queried = useRef(false);
  const caret = useRef<number | null>(null);
  const [menu, setMenu] = useState<CellMentionQuery | null>(null);
  const [menuBelow, setMenuBelow] = useState(true);
  const [activeMention, setActiveMention] = useState(0);
  const mentionOptions = useMemo(
    () => (menu && mentions ? cellMentionOptions(mentions.items(), menu.query) : []),
    [menu, mentions],
  );
  /** A stored mention's label in the draft: the one its pill shows. */
  const draftLabel = (link: MentionLink): string => {
    const label = links?.label?.(link.type, link.id, link.meta)
      ?? knownMentionLabel(link.type, link.id, link.meta)
      ?? shownMentionLabel(link.type, link.id);
    if (label === null) return tCommon("mentionUnavailable");
    return label || link.label || "…";
  };
  /** Reads the "@" query before the caret after each change. */
  const readMenu = (text: string, at: number | null) => {
    const found = mentions && at !== null ? findActiveMentionQuery(text.slice(0, at)) : null;
    if (!found) {
      setMenu(null);
      return;
    }
    if (!queried.current) {
      queried.current = true;
      mentions?.onQuery?.();
    }
    setMenu((current) => {
      if (current?.query !== found.query) setActiveMention(0);
      return found;
    });
  };
  /** Writes the chosen target in place of its "@" query. */
  const pickMention = (option: MentionOption) => {
    if (!menu) return;
    const text = `@${option.label}`;
    const next = `${draft.slice(0, menu.start)}${text} ${draft.slice(menu.end)}`;
    // Numo and a forge login are no links: they stay the text they read.
    const token = isMentionLinkType(option.type)
      ? { text, markdown: mentionMarkdown(option.type, option.id, "", option.meta) } : null;
    const nextTokens = token ? [...tokens.current, token] : tokens.current;
    setMenu(null);
    if (databaseTextStored(next, nextTokens).length > DATABASE_TEXT_MAX_LENGTH) return;
    tokens.current = nextTokens;
    caret.current = menu.start + text.length + 1;
    setDraft(next);
  };
  /** The menu's keys; `true` when one was used. */
  const menuKey = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
    // A query nothing matches lists nothing: the keys keep their meaning.
    if (!menu || mentionOptions.length === 0) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const { sections } = groupBySection(mentionOptions, mentionSection);
      setActiveMention((index) => walkSuggestions(event, index, sections, mentionOptions.length));
      return true;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setMenu(null);
      return true;
    }
    if ((event.key === "Enter" && !event.shiftKey) || event.key === "Tab") {
      if (activeMention >= mentionOptions.length) {
        if (event.key === "Tab") return false;
        event.preventDefault();
        setMenu(null);
        return true;
      }
      event.preventDefault();
      pickMention(mentionOptions[activeMention]);
      return true;
    }
    return false;
  };
  // The caret goes after an inserted mention once its text is on screen.
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    input.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [draft]);
  const maxLength = numeric ? 320 : DATABASE_TEXT_MAX_LENGTH - databaseTextOverhead(draft, tokens.current);
  const [geometry, setGeometry] = useState({
    left: 0,
    top: 0,
    width: 240,
    height: 42,
  });
  useLayoutEffect(() => {
    if (!open || mobile) return;
    const place = () => {
      const anchor = trigger.current?.getBoundingClientRect();
      const panel = trigger.current?.closest<HTMLElement>("[role=dialog]");
      const panelBox = panel?.getBoundingClientRect();
      const surface = trigger.current
        ?.closest<HTMLElement>("[data-database-scroll]")
        ?.getBoundingClientRect();
      const field = input.current;
      if (!anchor || !field) return;
      const viewport = window.visualViewport;
      const x = viewport?.offsetLeft ?? 0;
      const y = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      const leftEdge = Math.max(x, panelBox?.left ?? x) + OVERLAY_COLLISION_PADDING;
      const rightEdge = Math.min(x + width, panelBox?.right ?? x + width) - OVERLAY_COLLISION_PADDING;
      const topEdge = Math.max(y, panelBox?.top ?? y) + OVERLAY_COLLISION_PADDING;
      const bottomEdge =
        Math.min(y + height, panelBox?.bottom ?? y + height) - OVERLAY_COLLISION_PADDING;
      const editorWidth = Math.min(
        Math.max(anchor.width + 24, 240),
        rightEdge - leftEdge,
      );
      field.style.width = `${editorWidth}px`;
      field.style.height = "0px";
      const editorHeight = Math.min(
        Math.max(42, field.scrollHeight + 2),
        Math.min(480, Math.max(42, bottomEdge - topEdge)),
      );
      field.style.height = `${editorHeight}px`;
      const fieldTop = Math.max(topEdge, Math.min(anchor.top - 1, bottomEdge - editorHeight));
      setMenuBelow(bottomEdge - (fieldTop + editorHeight) > 248 || fieldTop - topEdge < 248);
      setGeometry({
        // Dialogs position the portal locally, including drawers with will-change: transform.
        left:
          Math.max(
            leftEdge,
            Math.min(
              Math.max(anchor.left - 1, surface?.left ?? leftEdge),
              rightEdge - editorWidth,
            ),
          ) -
          (panelBox?.left ?? 0) +
          (panel?.scrollLeft ?? 0) -
          (panel?.clientLeft ?? 0),
        top:
          Math.max(
            topEdge,
            Math.min(anchor.top - 1, bottomEdge - editorHeight),
          ) -
          (panelBox?.top ?? 0) +
          (panel?.scrollTop ?? 0) -
          (panel?.clientTop ?? 0),
        width: editorWidth,
        height: editorHeight,
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [open, draft, mobile]);
  const commit = (restoreFocus = false) => {
    if (closing.current) return;
    // A number cell stores the result of what was typed: "14 + 2" saves 16.
    const next = numeric ? evaluateDatabaseNumber(draft) : databaseTextStored(draft, tokens.current) || null;
    if (next === undefined) {
      setError(true);
      input.current?.setCustomValidity(t("numberRequired"));
      input.current?.reportValidity();
      input.current?.focus();
      return;
    }
    closing.current = true;
    setOpen(false);
    setMenu(null);
    if (restoreFocus) trigger.current?.focus();
    // A typed unit counts even when the figure is unchanged: "12" retyped
    // as "12 €" turns the column into a currency.
    if (next !== expected.current || (numeric && next !== null && detectDatabaseNumberFormat(draft)))
      void save(next, expected.current, draft);
  };
  const start = () => {
    closing.current = false;
    expected.current = value;
    const opened = typeof value === "string" && !numeric
      ? databaseTextDraft(value, draftLabel)
      : { draft: value == null ? "" : String(value), tokens: [] };
    tokens.current = opened.tokens;
    setDraft(opened.draft);
    setMenu(null);
    setError(false);
    setOpen(true);
  };
  return (
    <>
      {typeof value === "string" && hasDatabaseMention(value) ? (
        // A pill inside a button would be a link inside a button: the cell's
        // button lies under its text instead, and each pill takes its own
        // clicks above it (MIN-1187).
        <span className={`${className} relative`}>
          <button
            ref={trigger}
            type="button"
            aria-label={label}
            className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            onClick={start}
          />
          <DatabaseCellText value={value} className="pointer-events-none relative min-w-0 truncate" />
        </span>
      ) : (
        <button
          ref={trigger}
          type="button"
          aria-label={label}
          className={className}
          onClick={start}
        >
          {value == null || value === "" ? (
            <span className="text-muted-foreground">{empty}</span>
          ) : (
            <span className="min-w-0 truncate">{display ?? String(value)}</span>
          )}
        </button>
      )}
      {mobile && (
        <Sheet open={open} onOpenChange={(next) => { if (!next) { closing.current = true; setOpen(false); } }}>
          <MobileSheetContent side="bottom" aria-describedby={undefined} className="gap-3 p-4 px-[var(--mobile-sheet-inline)] pt-12">
            <SheetTitle className="mobile-picker-title truncate">{label}</SheetTitle>
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void commit();
              }}
            >
              <Textarea
                ref={arrow.ref}
                aria-label={label}
                aria-invalid={error}
                autoFocus
                // A number cell takes a calculation: the full keyboard has its operators.
                inputMode="text"
                rows={numeric ? 1 : 3}
                maxLength={maxLength}
                value={draft}
                className="min-h-12 text-base"
                onChange={(event) => {
                  const next = numeric ? event.target.value : arrow.read(event);
                  if (!numeric || isDatabaseNumberDraft(next)) {
                    setDraft(next);
                    setError(false);
                    event.target.setCustomValidity("");
                    readMenu(next, event.target.selectionEnd);
                  }
                }}
                onKeyDown={(event) => {
                  if (!isImeComposing(event)) menuKey(event);
                }}
              />
              {menu && mentionOptions.length > 0 && (
                <Suspense fallback={null}>
                  <MentionSuggestions
                    options={mentionOptions}
                    activeIndex={activeMention}
                    onPick={pickMention}
                    onHover={setActiveMention}
                    onClose={() => setMenu(null)}
                    className="static mb-0 w-full"
                  />
                </Suspense>
              )}
              {error && <p role="alert" className="text-sm text-destructive">{t("numberRequired")}</p>}
              <Button type="submit" className="h-11 w-full">{tCommon("save")}</Button>
            </form>
          </MobileSheetContent>
        </Sheet>
      )}
      {open && !mobile &&
        createPortal(
          <>
          <textarea
            ref={arrow.ref}
            aria-label={label}
            aria-invalid={error}
            data-database-cell-editor
            inputMode="text"
            className="fixed z-[100] resize-none rounded-sm border border-ring bg-background px-2 py-2 text-sm leading-6 shadow-lg outline-none"
            style={{
              ...geometry,
              position: trigger.current?.closest("[role=dialog]")
                ? "absolute"
                : "fixed",
            }}
            maxLength={maxLength}
            value={draft}
            onChange={(event) => {
              // The arrow rule must not rewrite a number draft.
              const next = numeric ? event.target.value : arrow.read(event);
              if (!numeric || isDatabaseNumberDraft(next)) {
                setDraft(next);
                setError(false);
                event.target.setCustomValidity("");
                readMenu(next, event.target.selectionEnd);
              }
            }}
            onBlur={() => void commit()}
            onKeyDown={(event) => {
              if (isImeComposing(event)) return;
              if (menuKey(event)) return;
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closing.current = true;
                setOpen(false);
                trigger.current?.focus();
              } else if (
                event.key === "Enter" &&
                (!event.shiftKey || numeric)
              ) {
                event.preventDefault();
                void commit(true);
              }
            }}
          />
          {menu && mentionOptions.length > 0 && (
            <Suspense fallback={null}>
              <MentionSuggestions
                options={mentionOptions}
                activeIndex={activeMention}
                onPick={pickMention}
                onHover={setActiveMention}
                onClose={() => {
                  setMenu(null);
                  input.current?.focus();
                }}
                className="bottom-auto z-[101] mb-0"
                // Under the field, or over it when the screen ends first.
                style={{
                  position: trigger.current?.closest("[role=dialog]") ? "absolute" : "fixed",
                  left: geometry.left,
                  top: menuBelow ? geometry.top + geometry.height + 4 : geometry.top - 4,
                  transform: menuBelow ? undefined : "translateY(-100%)",
                }}
              />
            </Suspense>
          )}
          </>,
          trigger.current?.closest<HTMLElement>("[role=dialog]") ??
            document.body,
        )}
    </>
  );
}
