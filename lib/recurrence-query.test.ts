import { describe, expect, it } from "vitest";
import { parseTypedDate, type TypedDate } from "./recurrence-query";

// Tuesday 8 December 2026, 10:00 local time.
const NOW = new Date(2026, 11, 8, 10, 0, 0);

const read = (query: string, locale = "en") => parseTypedDate(query, NOW, locale);

const rhythm = (
  cadence: string,
  interval: number,
  start: { date: string; time?: string } | null = null,
): TypedDate => ({ kind: "rhythm", rule: { cadence, interval }, start } as TypedDate);

describe("parseTypedDate (MIN-1088)", () => {
  it("reads a rhythm every N units in each language", () => {
    expect(read("every 3 months")).toEqual([rhythm("monthly", 3)]);
    expect(read("tous les 3 mois", "fr")).toEqual([rhythm("monthly", 3)]);
    expect(read("Toutes les 2 semaines", "fr")).toEqual([rhythm("weekly", 2)]);
    expect(read("alle 2 Wochen", "de")).toEqual([rhythm("weekly", 2)]);
    expect(read("jede zweite Woche", "de")).toEqual([rhythm("weekly", 2)]);
    expect(read("cada 6 meses", "es")).toEqual([rhythm("monthly", 6)]);
    expect(read("ogni 10 giorni", "it")).toEqual([rhythm("daily", 10)]);
    expect(read("a cada 2 anos", "pt-BR")).toEqual([rhythm("yearly", 2)]);
    expect(read("every other week")).toEqual([rhythm("weekly", 2)]);
    expect(read("every day")).toEqual([rhythm("daily", 1)]);
    expect(read("tous les jours", "fr")).toEqual([rhythm("daily", 1)]);
  });

  it("reads rhythms said in one word", () => {
    expect(read("quarterly")).toEqual([rhythm("monthly", 3)]);
    expect(read("trimestriel", "fr")).toEqual([rhythm("monthly", 3)]);
    expect(read("hebdomadaire", "fr")).toEqual([rhythm("weekly", 1)]);
    expect(read("monatlich", "de")).toEqual([rhythm("monthly", 1)]);
    expect(read("biweekly")).toEqual([rhythm("weekly", 2)]);
  });

  it("starts a weekday rhythm on that weekday, today included", () => {
    expect(read("every friday")).toEqual([rhythm("weekly", 1, { date: "2026-12-11" })]);
    expect(read("tous les mardis", "fr")).toEqual([rhythm("weekly", 1, { date: "2026-12-08" })]);
    expect(read("todos los lunes", "es")).toEqual([rhythm("weekly", 1, { date: "2026-12-14" })]);
    expect(read("every other monday at 9am")).toEqual([
      rhythm("weekly", 2, { date: "2026-12-14", time: "09:00" }),
    ]);
  });

  it("reads the day a rhythm starts from", () => {
    expect(read("every 3 months from march 7")).toEqual([rhythm("monthly", 3, { date: "2027-03-07" })]);
    expect(read("tous les 3 mois à partir du 7 mars", "fr")).toEqual([
      rhythm("monthly", 3, { date: "2027-03-07" }),
    ]);
    expect(read("tous les 7 mars", "fr")).toEqual([rhythm("yearly", 1, { date: "2027-03-07" })]);
    expect(read("tous les 15 du mois", "fr")).toEqual([rhythm("monthly", 1, { date: "2026-12-15" })]);
    // "todo dia" is also "every day": followed by a number, it names the day.
    expect(read("todo dia 15", "pt-BR")).toEqual([rhythm("monthly", 1, { date: "2026-12-15" })]);
    expect(read("todos os dias", "pt-BR")).toEqual([rhythm("daily", 1)]);
  });

  it("reads plain dates through the date-mention parser", () => {
    expect(read("dans 2 semaines", "fr")).toEqual([{ kind: "date", value: { date: "2026-12-22" } }]);
    expect(read("le 7 mars", "fr")).toEqual([{ kind: "date", value: { date: "2027-03-07" } }]);
    // A weekday may come with its article.
    const days = (query: string, locale: string) => read(query, locale).map((r) => (r.kind === "date" ? r.value.date : null));
    expect(days("el próximo viernes", "es")).toEqual(expect.arrayContaining(["2026-12-11"]));
    expect(days("il venerdì prossimo", "it")).toEqual(expect.arrayContaining(["2026-12-11"]));
  });

  it("offers every reading of an ambiguous date", () => {
    const days = (query: string) => read(query).map((r) => (r.kind === "date" ? r.value.date : null));
    expect(days("11/12")).toEqual(expect.arrayContaining(["2026-12-11", "2027-11-12"]));
    // This Friday, or the one of next week.
    expect(days("next friday")).toEqual(expect.arrayContaining(["2026-12-11", "2026-12-18"]));
  });

  it("reads nothing from text that is no date, and refuses a step out of range", () => {
    expect(read("")).toEqual([]);
    expect(read("xyzzy")).toEqual([]);
    expect(read("every 100 days")).toEqual([]);
    expect(read("every 0 weeks")).toEqual([]);
    expect(read("every 3 months from xyzzy")).toEqual([]);
  });

  it("keeps the Italian time of “alle 9” a date", () => {
    const readings = read("alle 9", "it");
    expect(readings.length).toBeGreaterThan(0);
    expect(readings.every((r) => r.kind === "date" && r.value.time === "09:00")).toBe(true);
  });
});
