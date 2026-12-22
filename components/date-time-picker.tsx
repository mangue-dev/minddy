"use client";

// One reusable date + time picker for every deadline in the app (issue cards,
// the ticket side panel, and the issue / objective creation dialogs). Wraps the
// themed <Calendar> in a popover, adds a clean time field and quick actions,
// and renders one of five triggers via `variant`. Values are ISO strings
// (local wall-clock time preserved); `null` means unset.

import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { PointerAnchor } from "@/components/pointer-anchor";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, RepeatIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import * as React from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  de as rdpDe,
  enUS as rdpEnUS,
  es as rdpEs,
  fr as rdpFr,
  it as rdpIt,
  ptBR as rdpPtBR,
} from "react-day-picker/locale";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useMenuScrollFade } from "@/components/ui/menu-scroll-fade";
import { SearchSelect } from "@/components/search-select";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { cn } from "@/lib/utils";
import { KbdShortcut } from "@/components/ui/kbd";
import { DATE_ONLY, dueDateFormat, dueDateHasTime, parseDueDate } from "@/lib/due-date";
import {
  RECURRENCE_CADENCES,
  RECURRENCE_MAX_INTERVAL,
  isRecurrenceInterval,
  occurrencesBetween,
  recurrenceRule,
  startDueDate,
  startDueDateISO,
  type RecurrenceCadence,
  type RecurrenceChange,
  type RecurrenceRule,
} from "@/lib/recurrence";
import { recurrenceLabel } from "@/lib/recurrence-label";
import { TypedDateField } from "@/components/typed-date-field";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Locale } from "@/i18n/config";
import { DATE_ICON } from "@/components/feature-icons";
import { haptic } from "@/lib/mobile/haptics";
import { isImeComposing } from "@/lib/keyboard/ime";

/** Default time applied when the time toggle is switched on. */
const DEFAULT_HOUR = 9;
/** How long typing in the time field pauses before the time is saved. */
const TIME_SAVE_DELAY_MS = 600;

// Deferred: react-day-picker (+ date-fns) loads when a picker first opens,
// not with every route that renders a date field. The fallback holds the
// calendar's footprint so the popover doesn't collapse while it streams in.
const CalendarSurface = React.lazy(() =>
  import("@/components/calendar").then((m) => ({ default: m.Calendar })),
);
const CALENDAR_FALLBACK = "h-[300px] w-full app-desktop:w-72 animate-pulse rounded-md bg-muted/50";

// "anchored" has no visible trigger: it opens (controlled) at `anchor`, the
// mouse position — used by the keyboard field shortcuts (issue-field-shortcuts).
type Variant = "field" | "value" | "chip" | "pill" | "anchored";

const pad = (n: number) => String(n).padStart(2, "0");

/** The value of the "Custom" entry of the cadence menu (MIN-1088). */
const CUSTOM = "custom";

/** The unit a cadence counts in, for the "Every N …" row. */
const UNIT_OF: Record<RecurrenceCadence, "day" | "week" | "month" | "year"> = {
  daily: "day",
  weekly: "week",
  monthly: "month",
  yearly: "year",
};

const VALUE_TRIGGER =
  "-mr-1.5 flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-sm whitespace-nowrap text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted";

export function DateTimePicker({
  value,
  onChange,
  dateOnly = false,
  preserveDateOnly = false,
  variant = "field",
  placeholder,
  className,
  ariaLabel,
  /** Stop pointer/click from bubbling to a draggable/clickable ancestor (cards). */
  stopPropagation = false,
  open: controlledOpen,
  onOpenChange,
  anchor,
  tooltip,
  shortcutHint,
  recurrence = null,
  recurrenceInterval = 1,
  onRecurrenceChange,
}: {
  /** Store a calendar date without a time or timezone. */
  dateOnly?: boolean;
  /** Keep untimed values as calendar dates and explicitly timed midnight as a timestamp. */
  preserveDateOnly?: boolean;
  value: string | null;
  onChange: (v: string | null) => void;
  variant?: Variant;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  stopPropagation?: boolean;
  /** Controlled open state (required for the "anchored" variant). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Viewport coordinates the "anchored" variant opens at (the mouse pointer). */
  anchor?: { x: number; y: number } | null;
  /** Optional tooltip on the trigger (triggered variants only). */
  tooltip?: string;
  /** Key badge (e.g. "D") shown next to the tooltip — surfaces the shortcut. */
  shortcutHint?: string;
  /** Ticket repetition rate (MIN-136). */
  recurrence?: RecurrenceCadence | null;
  /** Cadences between two occurrences (MIN-1088): `monthly` + 3 is every
      three months. */
  recurrenceInterval?: number;
  /**
   * Make the field recursible: without this callback, the popover remains pure
   * deadline selector that it has always been (this is the case of the target date
   * of a goal). With it, a selector “Once | Recurring » is added
   * at the top, and a cadence line below the calendar.
   *
   * The callback carries BOTH fields because both move at the same time
   * gesture: make a ticket recurring without a date, give it one, and delete
   * the deadline cuts the recurrence. Two separate reminders would be two
   * concurrent writes on the same line.
   */
  onRecurrenceChange?: (next: RecurrenceChange) => void;
}) {
  const t = useTranslations("DatePicker");
  const tRec = useTranslations("Recurrence");
  /** "days", "weeks"… agreed with the number before them. */
  const unitLabel = (cadence: RecurrenceCadence, count: number) => {
    switch (cadence) {
      case "daily":
        return tRec("unitDay", { count });
      case "weekly":
        return tRec("unitWeek", { count });
      case "monthly":
        return tRec("unitMonth", { count });
      case "yearly":
        return tRec("unitYear", { count });
    }
  };
  const tIssueUI = useTranslations("IssueUI");
  const format = useFormatter();
  const locale = useLocale();
  const mobile = useMobileLayout() === true;
  // The popover scrolls when the window is short: a fade and a chevron at the
  // edge that hides content, as in the menus. The phone sheet scrolls itself.
  const fade = useMenuScrollFade<HTMLDivElement>();
  // Locale objects come from a tiny standalone subpath — only DayPicker itself
  // (via <Calendar> below) is heavy enough to deserve the lazy boundary.
  const dfLocale = {
    en: rdpEnUS,
    fr: rdpFr,
    de: rdpDe,
    "pt-BR": rdpPtBR,
    it: rdpIt,
    es: rdpEs,
  }[locale as Locale];

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    onOpenChange?.(next);
    if (controlledOpen === undefined) setUncontrolledOpen(next);
  };
  const timeId = React.useId();
  const switchId = React.useId();
  const cadenceId = React.useId();
  const intervalId = React.useId();
  const selected = parseDueDate(value);

  /**
   * Return the wheel to the calendar.
   *
   * Radix takes the popover to `<body>`. Opened from a side panel or
   * dialog — therefore from a modal — it lands OUTSIDE the subtree that
   * react-remove-scroll allows, and this cancels the scroll all the way
   * rest: the calendar was displayed, but only scrolled by grabbing the
   * rod. Here we stop the event at the popover level, BEFORE it
   * goes back to `document` where react-remove-scroll is listening; the browser
   * then scrolls normally.
   *
   * The other way — carrying the popover INTO the modal (`container`) — works for
   * the side panel but not for the creation dialog, whose
   * `overflow-y: auto` trims the calendar. A single mechanism for both,
   * so, and the popover remains brought to `<body>` where nothing cuts it.
   *
   * Listening is in the CAPTURE phase on `document`: react-remove-scroll,
   * he listens to the same target in the bubble phase, and capture comes first.
   * An earphone placed on the popover node would not be enough (verified:
   * the event still happened `defaultPrevented` to the document), and
   * `onWheel` of React even less — React delegates its listeners, without
   * guaranteed order compared to a native earphone.
   *
   * `overscroll-contain` completes the picture: without it, the wheel
   * would continue on what's behind it once the calendar ends
   * course.
   */
  React.useEffect(() => {
    if (!open) return;
    const keepWheel = (e: WheelEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest("[data-datetime-picker]")) {
        e.stopPropagation();
      }
    };
    document.addEventListener("wheel", keepWheel, { capture: true });
    return () =>
      document.removeEventListener("wheel", keepWheel, { capture: true });
  }, [open]);

  // The month displayed follows the value. This is the counterpart of recalibration: on a ticket
  // recurring, clicking on a past day brings up the NEXT occurrence, sometimes the month
  // according to — without that, no day would be highlighted in the displayed month
  // and the click would look like it didn't do anything. Manual navigation passes
  // by the same state, it therefore does not enter into conflict; `open` in the
  // dependencies puts it back on the due date each time it is opened, as did
  // `defaultMonth` when the calendar went back.
  const [month, setMonth] = React.useState<Date>(() => selected ?? new Date());
  React.useEffect(() => {
    const next = parseDueDate(value);
    // The same instant keeps its state: a fresh Date re-rendered every
    // picker of a database on each mount and reveal (MIN-875).
    if (next) setMonth((current) => current.getTime() === next.getTime() ? current : next);
  }, [value, open]);

  // Time is opt-in: a date is stored at midnight (date-only) until the user
  // switches the toggle on. Sync the toggle when the value gains/loses a time.
  const valueHasTime = selected
    ? preserveDateOnly ? !DATE_ONLY.test(value ?? "") : dueDateHasTime(selected)
    : false;
  const [timeEnabled, setTimeEnabled] = React.useState(valueHasTime);
  React.useEffect(() => {
    setTimeEnabled(valueHasTime);
  }, [valueHasTime]);

  const label = selected
    ? format.dateTime(
        selected,
        {
          ...dueDateFormat(selected, {
            // A pill drops the year it can do without.
            compact: variant === "chip" ||
              (variant === "pill" && selected.getFullYear() === new Date().getFullYear()),
          }),
          ...(preserveDateOnly && valueHasTime ? { hour: "2-digit", minute: "2-digit" } as const : {}),
        },
      )
    : null;
  const placeholderText = placeholder ?? t("placeholder");
  // The trigger shows the date: its name keeps it (WCAG 2.5.3, 4.1.2), after
  // the field the tooltip names, or the caller's label.
  const triggerLabel = ariaLabel
    ? tIssueUI("fieldValueAria", { field: tooltip ?? ariaLabel, value: label ?? placeholderText })
    : undefined;

  /* ── Recurrence (MIN-136) ─────────────────────── ──────────────────────── */

  // Recurring mode only exists if the caller has opened it. Elsewhere (date
  // target of an objective), this entire block is inert.
  const recurrable = !!onRecurrenceChange;
  const isRecurring = recurrable && !!recurrence;
  const rule: RecurrenceRule | null = isRecurring && recurrence
    ? recurrenceRule(recurrence, recurrenceInterval)
    : null;
  /** Proposed cadence when switching to “Recurring”: maintenance, that
      se fait par semaine plus souvent qu'autrement. */
  const DEFAULT_CADENCE: RecurrenceCadence = "weekly";

  const setMode = (mode: "once" | "recurring") => {
    if (!onRecurrenceChange) return;
    if (mode === "once") {
      setCustom(false);
      onRecurrenceChange({ due_date: value, recurrence: null, recurrence_interval: 1 });
      return;
    }
    // A cadence without a deadline does not exist: in the absence of a chosen date, the
    // series starts today (the calendar remains there to move it).
    const start = new Date();
    if (!selected) start.setHours(0, 0, 0, 0);
    setRule({ cadence: DEFAULT_CADENCE, interval: 1 }, value ?? start.toISOString());
  };

  /** Setting (or changing) the rhythm resets the starting deadline: this is the gesture
 which defines the schedule, therefore the one where “last Monday” becomes “next Monday
”. */
  const setRule = (next: RecurrenceRule, from: string | null) => {
    onRecurrenceChange?.({
      due_date: startDueDateISO(from, next) ?? from,
      recurrence: next.cadence,
      recurrence_interval: next.interval,
    });
  };

  /** What EACH cadence would give for the current deadline — “all
 Mondays”, “every 3rd of the month”: the choice can be read without having to do so. */
  const cadenceLabel = (c: RecurrenceCadence, interval = 1) =>
    recurrenceLabel(c, selected, tRec, format, locale, interval);

  // "Custom" (MIN-1088): every N days, weeks, months or years. It is open
  // while the rhythm has a step above one, or once the reader picks it.
  const [customPicked, setCustom] = React.useState(false);
  const custom = isRecurring && (customPicked || (rule?.interval ?? 1) > 1);
  React.useEffect(() => {
    if (!open) setCustom(false);
  }, [open]);
  // The number as typed: an empty or out-of-range entry writes nothing.
  const [intervalDraft, setIntervalDraft] = React.useState(String(rule?.interval ?? 1));
  React.useEffect(() => setIntervalDraft(String(rule?.interval ?? 1)), [rule?.interval]);
  const changeInterval = (typed: string) => {
    // Two digits at most: the step stops at 99, and the field keeps its width.
    const text = typed.replace(/\D/g, "").slice(0, String(RECURRENCE_MAX_INTERVAL).length);
    setIntervalDraft(text);
    const interval = Number(text);
    if (rule && isRecurrenceInterval(interval) && interval !== rule.interval) {
      setRule({ cadence: rule.cadence, interval }, value);
    }
  };

  // The next deadlines, highlighted in the month displayed: see where the
  // ticket will fall is better than deducting it from the cadence. The grid
  // overflows from the month (neighboring days), hence the week margin on each side.
  const occurrences = React.useMemo(() => {
    const base = parseDueDate(value);
    if (!rule || !base) return [];
    const from = new Date(month.getFullYear(), month.getMonth(), 1 - 7);
    const to = new Date(month.getFullYear(), month.getMonth() + 1, 7, 23, 59, 59, 999,
    );
    return occurrencesBetween(base, rule, from, to);
  }, [rule?.cadence, rule?.interval, value, month]);

  // Preserve the picked wall-clock time; store as ISO.
  //
  // On a recurring ticket, the date chosen is a START and not a date
  // fixed: choosing last Monday as weekly means “every Monday”,
  // so next Monday. The server applies the same rule — do it here too
  // prevents the card from displaying the past due date for a second before resetting.
  const commit = (d: Date, withTime = timeEnabled) => {
    const resolved = rule ? startDueDate(d, rule) : d;
    onChange(stored(resolved, withTime));
  };

  /** The value a day is written as: a calendar day or a timestamp. */
  const stored = (d: Date, withTime: boolean) =>
    dateOnly || (preserveDateOnly && !withTime)
      ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      : d.toISOString();

  /* ── Typed dates and rhythms (MIN-1088) ─────────────────────────────── */

  const pickTypedDate = (d: Date, withTime: boolean) => {
    const timed = withTime && !dateOnly;
    setTimeEnabled(timed);
    setMonth(d);
    commit(d, timed);
  };

  const pickTypedRhythm = (next: RecurrenceRule, start: Date, withTime: boolean) => {
    const timed = withTime && !dateOnly;
    setTimeEnabled(timed);
    setCustom(next.interval > 1);
    setMonth(start);
    setRule(next, stored(start, timed));
  };

  const handleDaySelect = (day: Date | undefined) => {
    if (!day) return;
    // A light tick in the mobile app (MIN-959); nothing elsewhere.
    haptic("selection");
    const next = new Date(day);
    if (timeEnabled && !dateOnly) {
      next.setHours(
        selected ? selected.getHours() : DEFAULT_HOUR,
        selected ? selected.getMinutes() : 0,
        0,
        0,
      );
    } else {
      next.setHours(0, 0, 0, 0); // date-only
    }
    commit(next);
  };

  // The time as typed. A native time field emits a whole time at each
  // keystroke ("01:30", then "14:30"): saving each one sent overlapping writes,
  // and a late answer put an older time back under the user's fingers. The
  // field keeps its own draft while it has focus and saves once typing pauses,
  // when it loses focus or when the picker closes.
  const [timeDraft, setTimeDraftState] = React.useState<string | null>(null);
  const timeDraftRef = React.useRef<string | null>(null);
  const timeSaveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const setTimeDraft = (draft: string | null) => {
    timeDraftRef.current = draft;
    setTimeDraftState(draft);
  };
  const saveTime = React.useRef<(typed: string) => void>(() => {});
  saveTime.current = (typed) => {
    if (!/^\d{2}:\d{2}$/.test(typed)) return;
    const [h, m] = typed.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return;
    if (selected && valueHasTime && selected.getHours() === h && selected.getMinutes() === m) return;
    const next = new Date(selected ?? new Date());
    next.setHours(h, m, 0, 0);
    commit(next, true);
  };
  const flushTime = React.useCallback(() => {
    if (timeSaveTimer.current) clearTimeout(timeSaveTimer.current);
    timeSaveTimer.current = null;
    if (timeDraftRef.current !== null) saveTime.current(timeDraftRef.current);
  }, []);
  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTimeDraft(e.target.value);
    if (timeSaveTimer.current) clearTimeout(timeSaveTimer.current);
    timeSaveTimer.current = setTimeout(flushTime, TIME_SAVE_DELAY_MS);
  };
  const endTimeEdit = () => {
    flushTime();
    setTimeDraft(null);
  };
  // Closing the picker or leaving the screen still saves the last time typed.
  React.useEffect(() => {
    if (open) return;
    flushTime();
    timeDraftRef.current = null;
    setTimeDraftState(null);
  }, [open, flushTime]);
  React.useEffect(() => flushTime, [flushTime]);

  const toggleTime = (enabled: boolean) => {
    setTimeEnabled(enabled);
    if (!selected) return;
    const next = new Date(selected);
    next.setHours(enabled ? DEFAULT_HOUR : 0, 0, 0, 0);
    commit(next, enabled);
  };

  const clear = () => {
    // Clearing the due date of a recurring ticket cuts the recurrence: this is the
    // date which shifts, without it the series no longer has a starting point.
    if (isRecurring && onRecurrenceChange) {
      onRecurrenceChange({ due_date: null, recurrence: null, recurrence_interval: 1 });
    } else {
      onChange(null);
    }
    setOpen(false);
  };

  const stop = stopPropagation
    ? (e: React.SyntheticEvent) => e.stopPropagation()
    : undefined;

  // A recurring ticket has the repeat icon wherever its due date
  // is displayed: this is what distinguishes “August 12” from “every month,
  // August 12” without extending the chip. The cadence can be read on hover.
  const TriggerIcon = isRecurring ? RepeatIcon : DATE_ICON;

  let trigger: React.ReactNode;
  if (variant === "value") {
    trigger = (
      <button type="button" aria-label={triggerLabel} className={cn(VALUE_TRIGGER, className)}>
        {isRecurring && (
          <HugeiconsIcon icon={RepeatIcon} className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        {label ?? (
          <span className="text-muted-foreground">{placeholderText}</span>
        )}
      </button>
    );
  } else if (variant === "chip") {
    trigger = (
      <button
        type="button"
        aria-label={triggerLabel}
        onClick={stop}
        onPointerDown={stop}
        className={cn(
          "-m-1 flex items-center gap-1 rounded-md p-1 text-[0.6875rem] text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted",
          className,
        )}
      >
        <AppIcon icon={TriggerIcon} className="size-3 shrink-0" />
        <span>{label ?? placeholderText}</span>
      </button>
    );
  } else if (variant === "field") {
    trigger = (
      <button
        type="button"
        aria-label={triggerLabel}
        className={cn(
          "flex h-9 items-center gap-2 rounded-lg bg-control px-3 text-sm text-foreground outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover aria-expanded:bg-control-hover",
          className,
        )}
      >
        <AppIcon icon={TriggerIcon} className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn("truncate", !label && "text-muted-foreground")}>
          {label ?? placeholderText}
        </span>
      </button>
    );
  } else if (variant === "pill") {
    trigger = (
      <button
        type="button"
        aria-label={triggerLabel}
        // The creation form's pill, as `FIELD_TRIGGER.pill` in issue-field-pickers.tsx.
        className={cn(
          "flex h-8 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-control pr-3 pl-2.5 text-sm whitespace-nowrap text-foreground outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover aria-expanded:bg-control-hover",
          className,
        )}
      >
        <AppIcon icon={TriggerIcon} className="size-[18px] shrink-0 text-muted-foreground" />
        <span className={cn("truncate", !label && "text-muted-foreground")}>
          {label ?? placeholderText}
        </span>
      </button>
    );
  }
  // variant === "anchored": no trigger — opens (controlled) at `anchor`.

  // A tooltip (with an optional shortcut badge) wraps triggered variants only —
  // the "anchored" variant has no visible trigger to hang a tooltip on.
  const showTooltip = tooltip && variant !== "anchored";
  // On a recurring ticket, hovering says cadence — the only thing neither
  // neither the bullet nor the icon show.
  // The tooltip date is WITHOUT time when the ticket is recurring: the
  // pace the door already (“every Monday at 09:00”), repeat it twice
  // in the same sentence says nothing more.
  const tooltipText =
    rule && selected
      ? tRec("chip", {
          cadence: cadenceLabel(rule.cadence, rule.interval),
          date: format.dateTime(selected, {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })
      : tooltip;

  const popover = (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      {variant === "anchored" ? (
        <PointerAnchor position={anchor ?? { x: 0, y: 0 }} />
      ) : (
        // The `TooltipTrigger` is there even without a tooltip (MIN-313): it is
        // the opening which varies, the more the shape of the tree. The variant
        // “anchored” remains separate — it has no trigger at all, it’s
        // another structure and not an execution switch.
        <ResponsivePopoverTrigger asChild>
          <TooltipTrigger asChild>{trigger}</TooltipTrigger>
        </ResponsivePopoverTrigger>
      )}
      <ResponsivePopoverContent
        mobileTitle={ariaLabel ?? placeholder ?? t("placeholder")}
        // The mode picker heads a recurring field's sheet in the title's place.
        mobileTitleHidden={recurrable}
        align={
          variant === "field" || variant === "pill" || variant === "anchored"
            ? "start"
            : "end"
        }
        // The content is high (calendar + time, and the cadence in addition on a
        // recurring ticket): without ceiling, open from the bottom of a panel it
        // was overflowing the top of the window, months and tabs cut. Radix
        // publishes the available height; we stick to it and scroll.
        // Wheel listener mark above — it recognizes the popover
        // to this attribute rather than to a ref, which does not cross the facade.
        data-datetime-picker=""
        ref={mobile ? undefined : fade.ref}
        onScroll={mobile ? undefined : fade.onScroll}
        // Concentric with the Once | Recurring pill: its 16px radius plus
        // the 12px padding. `min-w-0`: the popover is as wide as the
        // calendar, not as its trigger; a wide field (a panel row) otherwise
        // stretched the time row and actions past the calendar's right edge.
        className="max-h-(--radix-popover-content-available-height) w-auto overflow-y-auto overscroll-contain p-3 min-w-0 app-desktop:rounded-[1.75rem]"
        onClick={stop}
        onPointerDown={stop}
        // Anchored variant: it opens with an action (shortcut D, entry of
        // right-click menu), not on a trigger. Opened from the menu, this one
        // disassembles just after and the focus falls back on the document: Radix y
        // reads a “focus gone outside” and closes the calendar even before
        // that we saw displayed. Click out and Escape always close it —
        // This is the only path that is neutralized here.
        onFocusOutside={
          variant === "anchored" ? (e) => e.preventDefault() : undefined
        }
      >
        {/* Typing is the shortest way to a date or a rhythm (MIN-1088); the
            controls below stay for those who would rather click. */}
        {/* `contain-inline-size`: a long reading wraps at the calendar's width
            instead of widening the popover while the reader types. The fade
            edges are flex children too: the negative margins take back the
            popover's gap beside them, so the field stays 12px from the top
            edge, concentric with it (28px = its 16px radius + 12px). */}
        {!mobile && fade.start}
        <div className={cn("pb-3 contain-inline-size", !mobile && "-mt-2.5")}>
          <TypedDateField
            recurrable={recurrable}
            current={selected}
            onPickDate={pickTypedDate}
            onPickRhythm={pickTypedRhythm}
          />
        </div>
        {/* The recurrence is decided BEFORE the date: “recurring, every month”
 then “from which day”. This is also what remains visible at the top when the window is too short and the popover scrolls. */}
        {recurrable && (
          <div className="flex flex-col gap-2.5 pb-3 contain-inline-size">
            {mobile ? (
              // On a phone the mode is one picker in the sheet's top row, as
              // the inbox's filter is, beside the close button.
              <div data-sheet-header-bar>
                <SearchSelect
                  value={isRecurring ? "recurring" : "once"}
                  onChange={(next) => { if (next) setMode(next as "once" | "recurring"); }}
                  options={[
                    { value: "once", label: tRec("once") },
                    { value: "recurring", label: tRec("recurring") },
                  ]}
                  trigger={
                    <Button type="button" variant="outline" aria-label={tRec("cadence")} className="h-11 min-w-0 max-w-full justify-start gap-2 px-4 text-base">
                      <span className="truncate">{isRecurring ? tRec("recurring") : tRec("once")}</span>
                      <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0" />
                    </Button>
                  }
                />
              </div>
            ) : (
            <SegmentedControl
              options={[
                { value: "once", label: tRec("once") },
                { value: "recurring", label: tRec("recurring") },
              ]}
              value={isRecurring ? "recurring" : "once"}
              onChange={setMode}
              ariaLabel={tRec("cadence")}
            />
            )}
            {rule && (
              <div data-picker-row className="flex items-center justify-between gap-3 app-mobile:min-h-12">
                <label htmlFor={cadenceId} className="text-sm text-muted-foreground app-mobile:text-base app-mobile:text-foreground">
                  {tRec("cadence")}
                </label>
                <Select
                  value={custom ? CUSTOM : rule.cadence}
                  onValueChange={(v) => {
                    if (v === CUSTOM) {
                      setCustom(true);
                      return;
                    }
                    setCustom(false);
                    setRule({ cadence: v as RecurrenceCadence, interval: 1 }, value);
                  }}
                >
                  <SelectTrigger id={cadenceId} size={mobile ? "default" : "sm"} className="w-auto min-w-0 max-w-[13rem] app-mobile:rounded-full app-mobile:px-4">
                    {/* The rhythm in words ("Every month on the 4th"). A custom step
                        reads "Custom": the row below states it. */}
                    <SelectValue>
                      <span className="truncate">{custom ? tRec("custom") : cadenceLabel(rule.cadence)}</span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {RECURRENCE_CADENCES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {cadenceLabel(c)}
                      </SelectItem>
                    ))}
                    <SelectItem value={CUSTOM}>{tRec("custom")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {rule && custom && (
              <div data-picker-row className="flex items-center justify-between gap-3 app-mobile:min-h-12">
                {/* The label keeps one line; a long unit name truncates in
                    its menu instead of widening the popover. */}
                <label htmlFor={intervalId} className="shrink-0 whitespace-nowrap text-sm text-muted-foreground app-mobile:text-base app-mobile:text-foreground">
                  {tRec("every", { unit: UNIT_OF[rule.cadence] })}
                </label>
                <div className="flex min-w-0 items-center gap-1.5">
                  <input
                    id={intervalId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={RECURRENCE_MAX_INTERVAL}
                    step={1}
                    required
                    aria-label={tRec("intervalAria")}
                    value={intervalDraft}
                    onChange={(e) => changeInterval(e.target.value)}
                    onBlur={() => setIntervalDraft(String(rule.interval))}
                    // The height and radius of the unit select beside it.
                    className="h-8 w-12 shrink-0 rounded-[min(var(--radius-md),10px)] bg-control px-2.5 text-center text-sm tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover app-mobile:h-11 app-mobile:w-16 app-mobile:rounded-full app-mobile:px-4 app-mobile:text-base"
                  />
                  <Select
                    value={rule.cadence}
                    onValueChange={(v) => setRule({ cadence: v as RecurrenceCadence, interval: rule.interval }, value)}
                  >
                    <SelectTrigger aria-label={tRec("intervalUnitAria")} size={mobile ? "default" : "sm"} className="w-auto min-w-0 app-mobile:rounded-full app-mobile:px-4">
                      <SelectValue>
                        <span className="truncate">{unitLabel(rule.cadence, rule.interval)}</span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {RECURRENCE_CADENCES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {unitLabel(c, rule.interval)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        )}
        <React.Suspense fallback={<div className={CALENDAR_FALLBACK} aria-hidden />}>
          <CalendarSurface
            mode="single"
            selected={selected ?? undefined}
            onSelect={handleDaySelect}
            month={month}
            onMonthChange={setMonth}
            modifiers={{ highlighted: occurrences }}
            locale={dfLocale}
          />
        </React.Suspense>
        {!dateOnly && <div data-sheet-section className="flex flex-col gap-2.5 border-t border-border pt-3 contain-inline-size app-mobile:gap-0 app-mobile:pt-1">
          {/* On a phone each setting is a full row of the sheet, its label at
              reading size, as in the system's own date settings. */}
          <div data-picker-row className="flex items-center justify-between gap-3 app-mobile:min-h-12">
            <label htmlFor={switchId} className="text-sm text-muted-foreground app-mobile:text-base app-mobile:text-foreground">
              {t("addTime")}
            </label>
            <Switch
              id={switchId}
              checked={timeEnabled}
              onCheckedChange={toggleTime}
              disabled={!selected}
            />
          </div>
          {timeEnabled && selected && (
            <div data-picker-row className="flex items-center justify-between gap-3 app-mobile:min-h-12">
              <label htmlFor={timeId} className="text-sm text-muted-foreground app-mobile:text-base app-mobile:text-foreground">
                {t("time")}
              </label>
              <input
                id={timeId}
                type="time"
                value={timeDraft ?? `${pad(selected.getHours())}:${pad(selected.getMinutes())}`}
                onChange={handleTimeChange}
                onBlur={endTimeEdit}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !isImeComposing(event)) flushTime();
                }}
                className="rounded-md bg-control px-2 py-1 text-sm tabular-nums outline-none transition-colors focus-visible:bg-control-hover app-mobile:min-h-10 app-mobile:rounded-full app-mobile:px-4 app-mobile:text-base [&::-webkit-calendar-picker-indicator]:opacity-60"
              />
            </div>
          )}
          {isRecurring && (
            // The phone sheet keeps to its controls; the desktop popover explains.
            <p className="max-w-[15rem] text-xs leading-snug text-muted-foreground app-mobile:hidden">
              {tRec("hint")}
            </p>
          )}
        </div>}
        {/* The two actions as buttons side by side, as in the phone sheet. */}
        <div data-picker-row className={cn("flex gap-2 pt-2 contain-inline-size", !mobile && "-mb-2.5")}>
          <Button type="button" variant="outline" className={cn("flex-1", mobile && "h-11 text-base")} onClick={() => handleDaySelect(new Date())}>
            {t("today")}
          </Button>
          {selected && (
            <Button type="button" variant="outline" className={cn("flex-1", mobile && "h-11 text-base")} onClick={clear}>
              {t("clear")}
            </Button>
          )}
        </div>
        {!mobile && fade.end}
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );

  // Unconditional rendering, controlled opening — same reason as `SearchMenu`, same
  // reason (MIN-313): a conditional envelope changes the type of the root,
  // so replaces the DOM node and loses the focus it carried.
  return (
    <Tooltip open={showTooltip ? undefined : false}>
      {popover}
      <TooltipContent className="flex items-center gap-1.5">
        {tooltipText}
        {shortcutHint && <KbdShortcut shortcut={shortcutHint} />}
      </TooltipContent>
    </Tooltip>
  );
}
