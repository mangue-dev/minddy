/**
 * A formatter takes far longer to make than to use, and a thread labels every
 * message on screen. The offset is in the key: a computer that changes time
 * zone gets new ones.
 */
const formatters = new Map<string, Intl.DateTimeFormat>();

function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions, now: Date): Intl.DateTimeFormat {
  const key = `${locale}|${now.getTimezoneOffset()}|${Object.keys(options).join()}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * The shortest label that still says when a conversation message was sent:
 * the time alone on the same day, the named day with the time for the two
 * days before, the day and month with the time in the same year, and the
 * full date with the time otherwise. Days are compared in the
 * reader's local time zone, the one the label is shown in.
 */
export function messageTimeLabel(sentAt: string, locale: string, now: Date = new Date()): string {
  const date = new Date(sentAt);
  if (Number.isNaN(date.getTime())) return "";
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  // Yesterday and the day before are named in the reader's language, with
  // the time ("yesterday, 7:01 PM").
  const days = daysBetween(date, now);
  if (days === 1 || days === 2) {
    const day = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day");
    return `${day}, ${dateFormatter(locale, time, now).format(date)}`;
  }
  const sameYear = date.getFullYear() === now.getFullYear();
  const sameDay = sameYear && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  const options: Intl.DateTimeFormatOptions = sameDay
    ? time
    : sameYear
      ? { day: "numeric", month: "short", ...time }
      : { day: "numeric", month: "short", year: "numeric", ...time };
  return dateFormatter(locale, options, now).format(date);
}

/** Calendar days from `date` to `now`, in local time. */
function daysBetween(date: Date, now: Date): number {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((end - start) / 86_400_000);
}
