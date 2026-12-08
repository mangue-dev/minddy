// What a date field reads when the reader types instead of clicking
// (MIN-1088): a date ("next friday", "in 2 weeks", "le 7 mars"), or a
// rhythm ("every 3 months", "cada lunes", "quarterly") with the day it
// starts from when the text names one.
//
// Dates come from the date-mention parser (lib/mention-date.ts: chrono-node
// and our own vocabulary, in the six interface languages). Rhythms are read
// here, with the same normalization and the same words for numbers, units,
// weekdays and months. A text that names a rhythm is never read as a date:
// "every friday" must not quietly become "this friday".

import {
  dateAmountOf,
  dateUnitOf,
  dayKey,
  monthNamed,
  normalizeDateText,
  parseDateQuery,
  weekdayNamed,
  type DateUnit,
  type MentionDate,
} from "./mention-date";
import {
  RECURRENCE_MAX_INTERVAL,
  type RecurrenceCadence,
  type RecurrenceRule,
} from "./recurrence";

export type TypedDate =
  | { kind: "date"; value: MentionDate }
  /** `start` is the day the text names, or null to keep the field's date. */
  | { kind: "rhythm"; rule: RecurrenceRule; start: MentionDate | null };

const CADENCE_OF: Record<DateUnit, RecurrenceCadence> = {
  day: "daily",
  week: "weekly",
  month: "monthly",
  year: "yearly",
};

/** Words that open a rhythm, normalized (no accents), longest first. */
const EVERY = [
  "every", "each",
  "tous les", "toutes les", "chaque",
  "alle", "jeden", "jede", "jedes", "jeder",
  "cada", "todos los", "todas las",
  "ogni", "tutti i", "tutte le",
  "a cada", "todo", "toda", "todos os", "todas as",
].sort((a, b) => b.length - a.length);

/** Rhythms said in one word, in each language. */
const ADJECTIVES: Record<string, RecurrenceRule> = Object.fromEntries(
  ([
    ["daily", ["daily", "quotidien", "quotidienne", "quotidiennement", "taglich", "diario", "diaria",
      "diariamente", "quotidiano", "quotidiana", "giornaliero", "giornaliera"]],
    ["weekly", ["weekly", "hebdomadaire", "hebdo", "wochentlich", "semanal", "semanalmente",
      "settimanale"]],
    ["monthly", ["monthly", "mensuel", "mensuelle", "monatlich", "mensual", "mensualmente", "mensile",
      "mensal", "mensalmente"]],
    ["yearly", ["yearly", "annually", "annual", "annuel", "annuelle", "jahrlich", "anual", "anualmente",
      "annuale"]],
  ] as Array<[RecurrenceCadence, string[]]>).flatMap(([cadence, words]) =>
    words.map((word) => [word, { cadence, interval: 1 }] as const)),
);
Object.assign(ADJECTIVES, Object.fromEntries([
  ...["biweekly", "fortnightly", "quincenal", "quinzenal"].map((w) => [w, { cadence: "weekly", interval: 2 }]),
  ...["quarterly", "trimestriel", "trimestrielle", "vierteljahrlich", "quartalsweise", "trimestral",
    "trimestrale"].map((w) => [w, { cadence: "monthly", interval: 3 }]),
  ...["semiannually", "biannually", "semestriel", "semestrielle", "halbjahrlich", "semestral",
    "semestrale"].map((w) => [w, { cadence: "monthly", interval: 6 }]),
]));

/** "every OTHER week", "jede ZWEITE Woche": the step said as an ordinal. */
const ORDINAL_STEPS: Record<string, number> = {
  other: 2, second: 2, zweite: 2, zweiten: 2, zweiter: 2, dritte: 3, dritten: 3, third: 3,
};

/** Words that may introduce the start of a rhythm ("from Monday"). */
const FROM = [
  "starting from", "starting on", "starting", "beginning", "from the", "from",
  "a partir du", "a partir de la", "a partir de", "a partir del", "a partir do", "a partir da",
  "des le", "des", "depuis le", "depuis",
  "ab dem", "ab",
  "desde el", "desde",
  "dal", "dalla", "da",
].sort((a, b) => b.length - a.length);

/** "of the month" after a day number, in each language. */
const OF_THE_MONTH = ["of the month", "of each month", "of every month", "du mois", "de chaque mois",
  "des monats", "del mes", "de cada mes", "del mese", "di ogni mese", "do mes", "de cada mes"];

const DAY_NUMBER = /^(?:(?:the|on|le|am|el|il|o|dia|giorno) )?(\d{1,2})(?:st|nd|rd|th|er|eme|e|o|º|\.)?$/;

/** What `rest` says the rhythm starts from: null when it says nothing,
    `false` when it says something that is not a date. */
function startOf(
  rest: string,
  now: Date,
  locale: string,
  weekStart: number,
): MentionDate | null | false {
  let text = rest.trim();
  if (!text) return null;
  const from = FROM.find((word) => text === word || text.startsWith(`${word} `));
  if (from) text = text.slice(from.length).trim();
  if (!text) return false;
  return parseDateQuery(text, now, locale, weekStart)[0] ?? false;
}

/** The time of day `rest` names ("at 9am", "alle 9"), or false. Its day is
    the weekday's, whatever day the time alone would fall on. */
function timeOf(rest: string, now: Date, locale: string, weekStart: number): string | null | false {
  if (!rest.trim()) return null;
  return parseDateQuery(rest, now, locale, weekStart).find((read) => read.time)?.time ?? false;
}

/** The rhythm `body` names after its "every" word, or null. */
function readRhythmBody(
  every: string,
  body: string,
  now: Date,
  locale: string,
  weekStart: number,
): TypedDate | null {
  const words = body.split(" ");
  let index = 0;
  let step: number | null = null;
  const amount = ORDINAL_STEPS[words[0]] ?? dateAmountOf(words[0]);
  if (amount !== null && words.length > 1) {
    step = amount;
    index = 1;
  }
  const interval = step ?? 1;
  if (interval < 1 || interval > RECURRENCE_MAX_INTERVAL) return null;

  // "every 15th", "cada 15 del mes": that day of each month. Before the
  // units: "todo dia 15" is the 15th, not every day. Not after "alle", which
  // is also the Italian "at" of "alle 9".
  let dayText = every === "alle" ? "" : body;
  const ofMonth = OF_THE_MONTH.find((suffix) => dayText.endsWith(` ${suffix}`));
  if (ofMonth) dayText = dayText.slice(0, -ofMonth.length - 1);
  const dayNumber = DAY_NUMBER.exec(dayText);
  if (dayNumber) {
    const start = parseDateQuery(dayNumber[1], now, locale, weekStart)
      .find((value) => Number(value.date.slice(8)) === Number(dayNumber[1]));
    return start ? { kind: "rhythm", rule: { cadence: "monthly", interval: 1 }, start } : null;
  }

  // "every 3 months", "alle 2 Wochen", "every 2 weeks from monday".
  const unit = words[index] ? dateUnitOf(words[index]) : null;
  if (unit) {
    const start = startOf(words.slice(index + 1).join(" "), now, locale, weekStart);
    if (start === false) return null;
    return { kind: "rhythm", rule: { cadence: CADENCE_OF[unit], interval }, start };
  }

  // "every march 7", "chaque 7 mars": that day of each year. Before the
  // weekdays: "mars" without its "s" is the short name of a Tuesday.
  if (words.some((part) => !/\d/.test(part) && monthNamed(part) !== null)) {
    const start = parseDateQuery(body, now, locale, weekStart)[0];
    return start ? { kind: "rhythm", rule: { cadence: "yearly", interval: 1 }, start } : null;
  }

  // "every monday", "cada lunes", "toda segunda-feira", "every other friday at 9am".
  const word = words[index] ?? "";
  const twoWords = words[index + 1] === "feira" ? 2 : 1;
  const weekday = weekdayNamed(word) ?? (word.endsWith("s") ? weekdayNamed(word.slice(0, -1)) : null);
  if (weekday !== null) {
    const time = timeOf(words.slice(index + twoWords).join(" "), now, locale, weekStart);
    if (time === false) return null;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const ahead = (weekday - today.getDay() + 7) % 7;
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead);
    return {
      kind: "rhythm",
      rule: { cadence: "weekly", interval },
      start: { date: dayKey(day), ...(time ? { time } : {}) },
    };
  }
  return null;
}

/**
 * Whether the text opens like a rhythm: such a text is read as one or not
 * at all, never as the single date it also contains.
 */
function rhythmWords(
  text: string,
): { every: string; body: string } | { adjective: RecurrenceRule; rest: string } | null {
  const every = EVERY.find((word) => text.startsWith(`${word} `));
  if (every) return { every, body: text.slice(every.length + 1) };
  const [first, ...rest] = text.split(" ");
  const adjective = ADJECTIVES[first];
  return adjective ? { adjective, rest: rest.join(" ") } : null;
}

/**
 * The readings of a typed date, best first. An empty or unreadable text
 * gives none. A rhythm gives a single reading; several date readings ("11/12")
 * are all offered, so the reader picks rather than the field guessing. A
 * text that opens like a rhythm but reads as none is tried as a date, for
 * the words two languages share ("alle 9" is 9:00 in Italian).
 */
export function parseTypedDate(
  query: string,
  now: Date = new Date(),
  locale: string = "en",
  weekStart: number = 1,
): TypedDate[] {
  const text = normalizeDateText(query);
  if (!text) return [];
  const rhythm = rhythmWords(text);
  if (rhythm) {
    if ("body" in rhythm) {
      const read = readRhythmBody(rhythm.every, rhythm.body, now, locale, weekStart);
      if (read) return [read];
    } else {
      const start = startOf(rhythm.rest, now, locale, weekStart);
      return start === false ? [] : [{ kind: "rhythm", rule: rhythm.adjective, start }];
    }
  }
  return parseDateQuery(query, now, locale, weekStart).map((value) => ({ kind: "date", value }));
}
