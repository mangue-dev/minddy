"use client";

// The text field at the top of the date picker (MIN-1088): the reader types a
// date ("next friday", "in 2 weeks") or, on a field that can recur, a
// rhythm ("every 3 months", "cada lunes"). What the text means is shown
// under it before anything is written; Enter or a click applies the
// highlighted reading. Several readings are listed for the reader to pick
// from, and a text that reads as no date writes nothing.

import * as React from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { isImeComposing } from "@/lib/keyboard/ime";
import type { MentionDate } from "@/lib/mention-date";
import { parseTypedDate, type TypedDate } from "@/lib/recurrence-query";
import { recurrenceLabel } from "@/lib/recurrence-label";
import type { RecurrenceRule } from "@/lib/recurrence";
import { useWeekStart } from "@/lib/use-week-start";
import { cn } from "@/lib/utils";

/** A stored day and time as a local Date. */
function toDate(value: MentionDate): Date {
  const [year, month, day] = value.date.split("-").map(Number);
  const [hours, minutes] = value.time ? value.time.split(":").map(Number) : [0, 0];
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function TypedDateField({
  recurrable,
  current,
  onPickDate,
  onPickRhythm,
}: {
  /** Whether a rhythm can be applied; otherwise it is read but refused. */
  recurrable: boolean;
  /** The field's date: a rhythm that names no day starts from it. */
  current: Date | null;
  onPickDate: (date: Date, withTime: boolean) => void;
  onPickRhythm: (rule: RecurrenceRule, start: Date, withTime: boolean) => void;
}) {
  const t = useTranslations("DatePicker");
  const tRec = useTranslations("Recurrence");
  const format = useFormatter();
  const locale = useLocale();
  const weekStart = useWeekStart();
  const listId = React.useId();
  const [text, setText] = React.useState("");
  const [active, setActive] = React.useState(0);

  const readings = React.useMemo(
    () => (text.trim() ? parseTypedDate(text, new Date(), locale, weekStart) : []),
    [text, locale, weekStart],
  );
  React.useEffect(() => setActive(0), [readings]);

  /** The day a reading starts from, and whether it names a time. */
  const startOf = (reading: TypedDate): { date: Date; withTime: boolean } => {
    if (reading.kind === "date") return { date: toDate(reading.value), withTime: !!reading.value.time };
    if (reading.start) return { date: toDate(reading.start), withTime: !!reading.start.time };
    if (current) return { date: current, withTime: false };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return { date: today, withTime: false };
  };

  const describe = (reading: TypedDate): string => {
    const { date, withTime } = startOf(reading);
    const day = format.dateTime(date, {
      weekday: "short",
      day: "numeric",
      month: "short",
      ...(date.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    });
    if (reading.kind === "date") return day;
    const rhythm = recurrenceLabel(reading.rule.cadence, date, tRec, format, locale, reading.rule.interval);
    return t("typeRhythmFrom", { rhythm, date: day });
  };

  const applicable = (reading: TypedDate) => reading.kind === "date" || recurrable;

  const apply = (reading: TypedDate | undefined) => {
    if (!reading || !applicable(reading)) return;
    const { date, withTime } = startOf(reading);
    if (reading.kind === "date") onPickDate(date, withTime);
    else onPickRhythm(reading.rule, date, withTime);
    setText("");
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (readings.length < 2) return;
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + delta + readings.length) % readings.length);
      return;
    }
    if (event.key === "Enter") {
      if (isImeComposing(event)) return;
      event.preventDefault();
      apply(readings[active]);
      return;
    }
    // Escape empties a typed text first; an empty field lets it close the picker.
    if (event.key === "Escape" && text) {
      event.preventDefault();
      event.stopPropagation();
      setText("");
    }
  };

  const expanded = readings.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        type="text"
        role="combobox"
        aria-label={t("typeAria")}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded ? optionId(active) : undefined}
        placeholder={recurrable ? t("typePlaceholderRecurring") : t("typePlaceholder")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        autoComplete="off"
        spellCheck={false}
      />
      <ul id={listId} role="listbox" aria-label={t("typeSuggestions")} className={cn(!expanded && "hidden")}>
        {readings.map((reading, index) => {
          const enabled = applicable(reading);
          return (
            <li
              key={optionId(index)}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              aria-disabled={!enabled || undefined}
              // Keep the focus in the field: a click applies without blurring it.
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => apply(reading)}
              className={cn(
                "flex cursor-default flex-col rounded-md px-2 py-1.5 text-sm",
                index === active && "bg-accent",
                !enabled && "text-muted-foreground",
              )}
            >
              <span>{describe(reading)}</span>
              {!enabled && <span className="text-xs">{t("typeNoRecurrence")}</span>}
            </li>
          );
        })}
      </ul>
      <p role="status" className={cn("px-2 text-xs text-muted-foreground", (expanded || !text.trim()) && "sr-only")}>
        {text.trim() && !expanded ? t("typeNoMatch") : ""}
      </p>
    </div>
  );
}
