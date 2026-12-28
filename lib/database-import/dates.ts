import { isDatabaseValue, isPlainDatabaseDate } from "@/lib/page-databases";
import { zonedTimeToUtc } from "@/lib/routine-schedule";

/**
 * A timestamp as exports write it: `T` or a space before the time, seconds
 * and fractions optional, and a zone that is often missing (MIN-1374).
 */
const TIMESTAMP =
  /^([1-9]\d{3}-\d{2}-\d{2})(?:T| +)([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:[.,](\d+))?)?(?: ?(Z|UTC|[+-](?:0\d|1[0-5])(?::?[0-5]\d)?))?$/i;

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
export function isImportDate(value: string): boolean {
  const cell = value.trim();
  return isDatabaseValue("date", cell) || timestampParts(cell) !== null;
}

/**
 * The value a date cell stores for a date read in a file, or null when it is
 * not one. What a cell can already store is kept as written. A time without a
 * zone is the wall time of `timeZone`, the importer's: the cell then shows
 * them the hour the file holds.
 */
export function importDate(value: string, timeZone: string): string | null {
  const cell = value.trim();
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
