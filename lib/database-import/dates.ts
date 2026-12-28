import { isDatabaseValue, isPlainDatabaseDate } from "@/lib/page-databases";
import { zonedTimeToUtc } from "@/lib/routine-schedule";
import type { DateOrder } from "./types";

/**
 * A timestamp as exports write it: `T` or a space before the time, seconds
 * and fractions optional, and a zone that is often missing (MIN-1374).
 */
const TIMESTAMP =
  /^([1-9]\d{3}-\d{2}-\d{2})(?:T| +)([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:[.,](\d+))?)?(?: ?(Z|UTC|[+-](?:0\d|1[0-5])(?::?[0-5]\d)?))?$/i;

/** A date with slashes, then what follows it. */
const SLASHED = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\S.*))?$/;
/** The hour as spreadsheets write it next to those: `9:52`, `9:52 PM`. */
const CLOCK = /^(\d{1,2})(:\d{2}(?::\d{2}(?:[.,]\d+)?)?)(?:\s?([AP])M)?(.*)$/i;

/** A slashed date rewritten year first; any other cell as it is. */
function yearFirst(cell: string, order: DateOrder | undefined): string {
  const match = order && SLASHED.exec(cell);
  if (!match) return cell;
  const [day, month] = order === "dmy" ? [match[1], match[2]] : [match[2], match[1]];
  const date = `${match[3]}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (!match[4]) return date;
  const clock = CLOCK.exec(match[4]);
  if (!clock) return cell;
  let hour = Number(clock[1]);
  if (clock[3]) {
    if (hour < 1 || hour > 12) return cell;
    hour = (hour % 12) + (clock[3].toUpperCase() === "P" ? 12 : 0);
  }
  return `${date} ${String(hour).padStart(2, "0")}${clock[2]}${clock[4]}`;
}

/**
 * The order a column's slashed dates follow. A number above 12 can only be a
 * day, so one such date settles the whole column: `mixed` when two of them
 * disagree, `ambiguous` when there is none, null without any slashed date.
 */
export function slashedDateOrder(values: string[]): DateOrder | "mixed" | "ambiguous" | null {
  let slashed = false;
  const orders = new Set<DateOrder>();
  for (const value of values) {
    const match = SLASHED.exec(value.trim());
    if (!match) continue;
    slashed = true;
    const [first, second] = [Number(match[1]), Number(match[2])];
    if (first > 12 && second <= 12) orders.add("dmy");
    if (second > 12 && first <= 12) orders.add("mdy");
  }
  if (orders.size > 1) return "mixed";
  const [order] = orders;
  return order ?? (slashed ? "ambiguous" : null);
}

/** The order in which a reader of `locale` writes the day and the month. */
export function localeDateOrder(locale: string): DateOrder {
  const parts = new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric" })
    .formatToParts(new Date(0))
    .map((part) => part.type);
  return parts.indexOf("month") < parts.indexOf("day") ? "mdy" : "dmy";
}

function zoneOffsetMs(zone: string): number {
  if (/^(?:Z|UTC)$/i.test(zone)) return 0;
  const minutes = Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3).replace(":", ""));
  return (zone.startsWith("-") ? -minutes : minutes) * 60_000;
}

function timestampParts(cell: string): RegExpExecArray | null {
  const match = TIMESTAMP.exec(cell);
  return match && isPlainDatabaseDate(match[1]) ? match : null;
}

/** Whether `importDate` reads the value, whatever the importer's zone. */
export function isImportDate(value: string, order?: DateOrder): boolean {
  const cell = yearFirst(value.trim(), order);
  return isDatabaseValue("date", cell) || timestampParts(cell) !== null;
}

/**
 * The value a date cell stores for a date read in a file, or null when it is
 * not one. What a cell can already store is kept as written. A time without a
 * zone is the wall time of `timeZone`, the importer's: the cell then shows
 * them the hour the file holds. A slashed date is only read in the `order` of
 * its column.
 */
export function importDate(value: string, timeZone: string, order?: DateOrder): string | null {
  const cell = yearFirst(value.trim(), order);
  if (isDatabaseValue("date", cell)) return cell;
  const match = timestampParts(cell);
  if (!match) return null;
  const [, day, hours, minutes, seconds = "0", fraction = "", zone] = match;
  const [year, month, date] = day.split("-").map(Number);
  const instant = zone
    ? Date.UTC(year, month - 1, date, Number(hours), Number(minutes)) - zoneOffsetMs(zone)
    : zonedTimeToUtc(timeZone, year, month, date, Number(hours), Number(minutes)).getTime();
  const rest = Number(seconds) * 1000 + Number(fraction.slice(0, 3).padEnd(3, "0"));
  return new Date(instant + rest).toISOString();
}
