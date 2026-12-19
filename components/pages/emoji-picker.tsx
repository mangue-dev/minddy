"use client";

// The one-page emoji picker (MIN-270).
//
// `frimousse` rather than a grid written here: a real selector is the
// multilingual search, color variants, 1800 virtualization
// emojis and fallback on what the browser knows how to DISPLAY. None of this
// can't be DIYed in an afternoon, and the DIY version we would keep
// would show empty squares on half of the systems.
//
// The library is without style, Radix style: it’s us who paint, so
// the selector remains in the grammar of the app rather than placing a widget there
// from elsewhere.

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { EmojiPicker as Frimousse } from "frimousse";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { cn } from "@/lib/utils";

export function EmojiPicker({
  value,
  onChange,
  className,
  children,
}: {
  value: string | null;
  /** `null` removes the icon — the page then shows NONE (page-header.tsx). */
  onChange: (emoji: string | null) => void;
  className?: string;
  /**
 * The trigger. Absent: a button that shows the current emoji — only take it when there is one. Without an icon, it is up to the caller to provide
 * its own trigger: a 📄 automatically reads like a chosen icon
 *, and hides that one can be chosen.
 */
  children?: React.ReactNode;
}) {
  const t = useTranslations("Pages");
  const [open, setOpen] = useState(false);

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <ResponsivePopoverTrigger asChild>
        {children ?? (
          <Button
            variant="ghost"
            aria-label={t("changeIcon")}
            tooltip={t("changeIcon")}
            className={cn("size-12 shrink-0 p-0 text-4xl leading-none", className)}
          >
            {value}
          </Button>
        )}
      </ResponsivePopoverTrigger>
      {/* `overflow-hidden`: the selector paints its own background over its entire
 height (search bar, virtualized list). Without cutting, its
 square corners cover those of the panel and the whole thing appears without radius
 — the radius is there, it is the content which passes over it. On a
 phone it is a sheet, whose search field stays above the keyboard. */}
      <ResponsivePopoverContent
        align="start"
        mobileTitle={t("changeIcon")}
        className="w-[320px] overflow-hidden p-0"
      >
        <EmojiPanel
          onSelect={(emoji) => {
            onChange(emoji);
            setOpen(false);
          }}
          onRemove={value ? () => {
            onChange(null);
            setOpen(false);
          } : undefined}
        />
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}

/**
 * The emoji list with its search, without the popover around it: the page
 * icon picker shows it in its Emoji tab (MIN-1153).
 */
export function EmojiPanel({
  onSelect,
  onRemove,
  className,
}: {
  onSelect: (emoji: string) => void;
  /** Shows Remove beside the search when given. */
  onRemove?: () => void;
  className?: string;
}) {
  const t = useTranslations("Pages");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  return (
    <Frimousse.Root
      // The language of the app controls that of the search: search
      // “fuze” must find 🚀 in French like “rocket” in English.
      locale={locale === "pt-BR" ? "pt" : locale}
      // Headers in the flow, on the panel's own surface: a sticky header
      // needs a fill of its own, an opaque band on the translucent panel.
      sticky={false}
      className={cn("isolate flex h-[340px] w-full flex-col bg-transparent", className)}
      onEmojiSelect={({ emoji }) => onSelect(emoji)}
    >
      <div data-sheet-search className="flex items-center gap-2 border-b border-border p-2">
        {/* On a phone the row is the sheets' search capsule (app/globals.css):
            the magnifier on the rows' icon line, the field inside it. */}
        <HugeiconsIcon icon={Search01Icon} className="hidden shrink-0 app-mobile:block" />
        <Frimousse.Search
          placeholder={t("searchEmoji")}
          className="h-8 min-w-0 flex-1 rounded-md bg-control px-2 text-sm outline-none focus-visible:bg-control-hover app-mobile:px-0"
        />
        {onRemove ? (
          <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2 text-xs" onClick={onRemove}>
            {tCommon("remove")}
          </Button>
        ) : null}
      </div>
      <Frimousse.Viewport className="scrollbar-quiet relative flex-1 outline-none">
        <Frimousse.Loading className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          {t("loadingEmoji")}
        </Frimousse.Loading>
        <Frimousse.Empty className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          {t("noEmoji")}
        </Frimousse.Empty>
        <Frimousse.List
          className="select-none pb-1"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div
                className="bg-transparent px-3 pt-3 pb-1.5 text-xs font-medium text-muted-foreground"
                {...props}
              >
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div className="scroll-my-1 px-1" {...props}>
                {children}
              </div>
            ),
            // The nine columns share the row's width, each cell a ninth of
            // it and square: nine fixed 32px cells left a gap the width of
            // a missing column on the right of the 320px popover, and on
            // a phone the sheet is wider still. (frimousse sets the row to
            // flex inline.)
            Emoji: ({ emoji, ...props }) => (
              <button
                type="button"
                className="flex aspect-square w-[calc(100%/9)] shrink-0 items-center justify-center rounded-md text-lg data-[active]:bg-accent app-mobile:rounded-xl app-mobile:text-[1.75rem]"
                {...props}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </Frimousse.Viewport>
    </Frimousse.Root>
  );
}
