// Put a recurrence in words (MIN-136).
//
// “Every week” doesn’t say much: what we want to read is
// “every Monday”, “every 4th of the month”, “every July 31st”. There
// cadence alone is therefore not enough - it is the DEADLINE which brings the day, and the
// two are read together. Generic labels (namespace `Recurrence`,
// keys `daily`/`weekly`/…) remain for the activity log, the only place where
// the date is not at hand.

import type { useFormatter, useTranslations } from "next-intl";
import { dueDateHasTime } from "./due-date";
import { parseRecurrenceEventValue, recurrenceRule, type RecurrenceCadence } from "./recurrence";
import { resolveApplicationLocale } from "./locale-language";

type RecurrenceT = ReturnType<typeof useTranslations<"Recurrence">>;
type Formatter = ReturnType<typeof useFormatter>;

/**
 * The date as it is written in the language: “4” and “1er” in French,
 * “4th” and “1st” in English. `Intl.PluralRules` in ordinal mode gives the
 * English rule without a table to maintain.
 */
function ordinalDay(day: number, locale: string): string {
  const resolved = resolveApplicationLocale(locale);
  if (resolved === "fr") return day === 1 ? "1er" : String(day);
  if (resolved === "de") return `${day}.`;
  if (resolved !== "en") return String(day);
  const rule = new Intl.PluralRules("en", { type: "ordinal" }).select(day);
  const suffix = rule === "one" ? "st" : rule === "two" ? "nd" : rule === "few" ? "rd" : "th";
  return `${day}${suffix}`;
}

/** "Every 3 months": a step of several cadences without its day (MIN-1088). */
function everyN(cadence: RecurrenceCadence, count: number, t: RecurrenceT): string {
  switch (cadence) {
    case "daily":
      return t("everyNDays", { count });
    case "weekly":
      return t("everyNWeeks", { count });
    case "monthly":
      return t("everyNMonths", { count });
    case "yearly":
      return t("everyNYears", { count });
  }
}

/**
 * A rhythm without its day, as the activity log tells it from an event value
 * (`monthly`, or `monthly:3` since MIN-1088). Null for a value no rhythm reads.
 */
export function recurrenceEventLabel(value: string | null, t: RecurrenceT): string | null {
  const rule = parseRecurrenceEventValue(value);
  if (!rule) return null;
  return rule.interval === 1 ? t(rule.cadence) : everyN(rule.cadence, rule.interval, t);
}

/**
 * The phrase of a recurrence, as it is displayed in the
 * cadence selector, on the “Recurrences” page and when hovering over a deadline.
 *
 * The time is added when the deadline has one — it is this which distinguishes
 * “every Monday” from “every Monday at 09:00”. `interval` is the number of
 * cadences between two occurrences (MIN-1088): “every 3 months on the 4th”.
 */
export function recurrenceLabel(
  cadence: RecurrenceCadence,
  due: Date | null,
  t: RecurrenceT,
  format: Formatter,
  locale: string,
  interval: number = 1,
): string {
  const count = recurrenceRule(cadence, interval).interval;
  // Without a deadline there is no day to name: the generic wording prevails.
  if (!due) return count === 1 ? t(cadence) : everyN(cadence, count, t);

  let label: string;
  if (count > 1) {
    label = everyNOn(cadence, count, due, t, format, locale);
  } else switch (cadence) {
    case "daily":
      label = t("everyDay");
      break;
    case "weekly":
      label = t("everyWeekOn", {
        weekday: format.dateTime(due, { weekday: "long" }),
      });
      break;
    case "monthly":
      label = t("everyMonthOn", { day: ordinalDay(due.getDate(), locale) });
      break;
    case "yearly":
      label = t("everyYearOn", {
        date: format.dateTime(due, { day: "numeric", month: "long" }),
      });
      break;
  }

  if (!dueDateHasTime(due)) return label;
  return t("atTime", {
    label,
    time: format.dateTime(due, { hour: "2-digit", minute: "2-digit" }),
  });
}

/** "Every 2 weeks on Monday", "every 3 months on the 4th": a step of several
    cadences with the day the deadline gives it. */
function everyNOn(
  cadence: RecurrenceCadence,
  count: number,
  due: Date,
  t: RecurrenceT,
  format: Formatter,
  locale: string,
): string {
  switch (cadence) {
    case "daily":
      return t("everyNDays", { count });
    case "weekly":
      return t("everyNWeeksOn", { count, weekday: format.dateTime(due, { weekday: "long" }) });
    case "monthly":
      return t("everyNMonthsOn", { count, day: ordinalDay(due.getDate(), locale) });
    case "yearly":
      return t("everyNYearsOn", { count, date: format.dateTime(due, { day: "numeric", month: "long" }) });
  }
}
