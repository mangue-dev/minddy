import { describe, expect, it } from "vitest";
import {
  isRecurrenceCadence,
  isRecurrenceOrNull,
  nextDueDate,
  nextDueDateISO,
  nextSeriesDueDateISO,
  isRecurrenceInterval,
  occurrencesBetween,
  parseRecurrenceEventValue,
  recurrenceEventValue,
  recurrenceRule,
  startDueDate,
  startDueDateISO,
} from "./recurrence";

/** The cases are read in UTC: it is the reference of the calculation (see lib/recurrence.ts),
 and that of the server which creates the occurrences. */
const at = (iso: string) => new Date(iso);

describe("isRecurrenceCadence", () => {
  it("accepte les quatre cadences et rien d'autre", () => {
    expect(isRecurrenceCadence("weekly")).toBe(true);
    expect(isRecurrenceCadence("yearly")).toBe(true);
    expect(isRecurrenceCadence("hourly")).toBe(false);
    expect(isRecurrenceCadence(null)).toBe(false);
    expect(isRecurrenceOrNull(null)).toBe(true);
    expect(isRecurrenceOrNull("monthly")).toBe(true);
    expect(isRecurrenceOrNull("")).toBe(false);
  });
});

describe("nextDueDate", () => {
  it("avance d'une cadence quand l'échéance est encore devant", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    expect(
      nextDueDate(at("2026-07-30T09:00:00.000Z"), "daily", now).toISOString(),
    ).toBe("2026-07-31T09:00:00.000Z");
    expect(
      nextDueDate(at("2026-07-30T09:00:00.000Z"), "weekly", now).toISOString(),
    ).toBe("2026-08-06T09:00:00.000Z");
    expect(
      nextDueDate(at("2026-07-30T09:00:00.000Z"), "monthly", now).toISOString(),
    ).toBe("2026-08-30T09:00:00.000Z");
    expect(
      nextDueDate(at("2026-07-30T09:00:00.000Z"), "yearly", now).toISOString(),
    ).toBe("2027-07-30T09:00:00.000Z");
  });

  it("garde l'heure de l'échéance", () => {
    const now = at("2026-07-27T23:30:00.000Z");
    expect(
      nextDueDate(at("2026-07-27T14:45:00.000Z"), "weekly", now).toISOString(),
    ).toBe("2026-08-03T14:45:00.000Z");
  });

  it("suit le rythme de l'échéance, pas celui de la clôture", () => {
    // Monday review finished on Wednesday: the next one remains on Monday.
    const monday = at("2026-07-27T09:00:00.000Z");
    const wednesday = at("2026-07-29T16:00:00.000Z");
    expect(nextDueDate(monday, "weekly", wednesday).toISOString()).toBe(
      "2026-08-03T09:00:00.000Z",
    );
  });

  it("rattrape un ticket très en retard plutôt que de naître dépassé", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    // Weekly abandoned for three months: the next one is coming, and
    // stays aligned with the original Monday (April 6 + 17 weeks = August 3 —
    // July 27, 16 weeks, is already behind `now`).
    const late = nextDueDate(at("2026-04-06T09:00:00.000Z"), "weekly", now);
    expect(late.getTime()).toBeGreaterThan(now.getTime());
    expect(late.toISOString()).toBe("2026-08-03T09:00:00.000Z");
    expect(late.getUTCDay()).toBe(1);
  });

  it("rattrape aussi une échéance vieille de dix ans sans partir en boucle", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    const next = nextDueDate(at("2016-01-01T08:00:00.000Z"), "daily", now);
    expect(next.toISOString()).toBe("2026-07-28T08:00:00.000Z");
  });

  it("clampe le quantième à la fin du mois", () => {
    const now = at("2026-01-31T23:00:00.000Z");
    expect(
      nextDueDate(at("2026-01-31T09:00:00.000Z"), "monthly", now).toISOString(),
    ).toBe("2026-02-28T09:00:00.000Z");
    // Leap year.
    expect(
      nextDueDate(at("2028-01-31T09:00:00.000Z"), "monthly", at("2028-01-31T23:00:00.000Z"))
        .toISOString(),
    ).toBe("2028-02-29T09:00:00.000Z");
    // February 29 + 1 year: the 28th.
    expect(
      nextDueDate(at("2028-02-29T09:00:00.000Z"), "yearly", at("2028-03-01T00:00:00.000Z"))
        .toISOString(),
    ).toBe("2029-02-28T09:00:00.000Z");
  });

  it("repart du quantième d'origine, pas du résultat clampé", () => {
    // January 31, caught up until March: March 31, not the 28.
    const now = at("2026-03-15T10:00:00.000Z");
    expect(
      nextDueDate(at("2026-01-31T09:00:00.000Z"), "monthly", now).toISOString(),
    ).toBe("2026-03-31T09:00:00.000Z");
  });
});

describe("occurrencesBetween", () => {
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  it("liste les lundis d'un mois à partir de l'échéance", () => {
    const days = occurrencesBetween(
      at("2026-08-03T09:00:00.000Z"),
      "weekly",
      at("2026-08-01T00:00:00.000Z"),
      at("2026-08-31T23:59:59.999Z"),
    ).map(iso);
    expect(days).toEqual(["2026-08-03", "2026-08-10", "2026-08-17", "2026-08-24", "2026-08-31"]);
  });

  it("ne remonte jamais avant l'échéance de départ", () => {
    const days = occurrencesBetween(
      at("2026-08-17T09:00:00.000Z"),
      "weekly",
      at("2026-08-01T00:00:00.000Z"),
      at("2026-08-31T23:59:59.999Z"),
    ).map(iso);
    expect(days).toEqual(["2026-08-17", "2026-08-24", "2026-08-31"]);
  });

  it("montre le clamp de fin de mois là où il tombera vraiment", () => {
    // A monthly on the 31st: February stops on the 28th, and March starts again on the 31st.
    const days = occurrencesBetween(
      at("2026-01-31T09:00:00.000Z"),
      "monthly",
      at("2026-02-01T00:00:00.000Z"),
      at("2026-03-31T23:59:59.999Z"),
    ).map(iso);
    expect(days).toEqual(["2026-02-28", "2026-03-31"]);
  });

  it("couvre chaque jour d'une cadence quotidienne, sans dépasser la borne", () => {
    const days = occurrencesBetween(
      at("2026-08-01T09:00:00.000Z"),
      "daily",
      at("2026-08-01T00:00:00.000Z"),
      at("2026-08-31T23:59:59.999Z"),
    );
    expect(days).toHaveLength(31);
    expect(iso(days[30])).toBe("2026-08-31");
  });

  it("rend une liste vide quand la fenêtre est avant la série", () => {
    expect(
      occurrencesBetween(
        at("2026-08-03T09:00:00.000Z"),
        "weekly",
        at("2026-06-01T00:00:00.000Z"),
        at("2026-06-30T23:59:59.999Z"),
      ),
    ).toEqual([]);
  });
});

describe("startDueDate", () => {
  it("ne bouge pas une date encore devant", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    expect(
      startDueDate(at("2026-07-30T09:00:00.000Z"), "weekly", now).toISOString(),
    ).toBe("2026-07-30T09:00:00.000Z");
  });

  it("lundi dernier en hebdomadaire donne lundi prochain", () => {
    // Monday July 20 chosen Wednesday 29: the series begins on August 3
    // (the 27th has already passed), and remains a Monday.
    const now = at("2026-07-29T16:00:00.000Z");
    const start = startDueDate(at("2026-07-20T09:00:00.000Z"), "weekly", now);
    expect(start.toISOString()).toBe("2026-08-03T09:00:00.000Z");
    expect(start.getUTCDay()).toBe(1);
  });

  it("garde une échéance du jour : elle n'est pas en retard", () => {
    // “No time” means LOCAL midnight (that’s what the picker writes), and
    // “late” is judged in the same zone — these two cases are constructed
    // donc en heure locale, pas en UTC.
    const localMidnight = new Date(2026, 6, 27);
    const localMorning = new Date(2026, 6, 27, 9, 0);
    const now = new Date(2026, 6, 27, 18, 0);
    // Without a time, the day's deadline is valid until the end of the day.
    expect(startDueDate(localMidnight, "daily", now).getTime()).toBe(
      localMidnight.getTime(),
    );
    // With an hour already past, it switches to the next day, same time.
    const next = startDueDate(localMorning, "daily", now);
    expect(next.getTime() - localMorning.getTime()).toBe(86_400_000);
  });

  it("recale un quantième mensuel passé sur le mois en cours ou le suivant", () => {
    // The 3rd of the month, chosen July 15 → August 3.
    expect(
      startDueDate(
        at("2026-07-03T09:00:00.000Z"),
        "monthly",
        at("2026-07-15T10:00:00.000Z"),
      ).toISOString(),
    ).toBe("2026-08-03T09:00:00.000Z");
    // The 20th, chosen July 15th → it is still ahead, we are not touching it.
    expect(
      startDueDate(
        at("2026-07-20T09:00:00.000Z"),
        "monthly",
        at("2026-07-15T10:00:00.000Z"),
      ).toISOString(),
    ).toBe("2026-07-20T09:00:00.000Z");
  });
});

describe("startDueDateISO", () => {
  it("rend la valeur stockée intacte quand elle n'est pas passée", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    // Same string, up to the character: writing that does not change anything should not
    // not produce a “deadline modified” event.
    expect(startDueDateISO("2026-07-30T09:00:00+00:00", "weekly", now)).toBe(
      "2026-07-30T09:00:00+00:00",
    );
  });

  it("recale une valeur passée", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    // 13 + 14 days = the 27th at 9 a.m., already passed at 10 a.m. → the following Monday.
    expect(startDueDateISO("2026-07-13T09:00:00.000Z", "weekly", now)).toBe(
      "2026-08-03T09:00:00.000Z",
    );
  });

  it("rend null sans date de départ", () => {
    expect(startDueDateISO(null, "weekly")).toBeNull();
  });
});

describe("nextDueDateISO", () => {
  it("accepte l'ancienne forme « YYYY-MM-DD »", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    const next = nextDueDateISO("2026-07-30", "weekly", now);
    expect(next).not.toBeNull();
    // Parsed as midnight LOCAL (lib/due-date.ts), so the time depends on
    // machine spindle — what is verified is the difference of one week.
    expect(new Date(next!).getTime() - new Date("2026-07-30T00:00:00").getTime()).toBe(
      7 * 86_400_000,
    );
  });

  it("rend null sans échéance de départ", () => {
    expect(nextDueDateISO(null, "weekly")).toBeNull();
    expect(nextDueDateISO("", "weekly")).toBeNull();
    expect(nextDueDateISO("pas une date", "weekly")).toBeNull();
  });
});

describe("nextSeriesDueDateISO (MIN-697)", () => {
  /** Completes each generated occurrence in turn, as the server does, and
      returns the deadlines it would lay. */
  const generations = (first: string, cadence: "monthly" | "yearly", count: number) => {
    const series = [first];
    for (let i = 0; i < count; i++) {
      const current = series[series.length - 1];
      const next = nextSeriesDueDateISO(current, cadence, series.slice(0, -1), new Date(current));
      series.push(next!);
    }
    return series.slice(1);
  };

  it("returns to the original day of the month after a shorter month", () => {
    expect(generations("2027-01-31T09:00:00.000Z", "monthly", 4)).toEqual([
      "2027-02-28T09:00:00.000Z",
      "2027-03-31T09:00:00.000Z",
      "2027-04-30T09:00:00.000Z",
      "2027-05-31T09:00:00.000Z",
    ]);
  });

  it("lays the same deadlines as the series preview", () => {
    const base = at("2027-01-31T09:00:00.000Z");
    const preview = occurrencesBetween(
      base,
      "monthly",
      at("2027-02-01T00:00:00.000Z"),
      at("2027-12-31T23:59:59.000Z"),
    ).map((d) => d.toISOString());
    expect(generations(base.toISOString(), "monthly", 11)).toEqual(preview);
  });

  it("returns to February 29 in the next leap year", () => {
    expect(generations("2028-02-29T09:00:00.000Z", "yearly", 4)).toEqual([
      "2029-02-28T09:00:00.000Z",
      "2030-02-28T09:00:00.000Z",
      "2031-02-28T09:00:00.000Z",
      "2032-02-29T09:00:00.000Z",
    ]);
  });

  it("follows a deadline that was moved by hand", () => {
    // Series of the 31st whose March occurrence was moved to the 15th: the
    // 15th is the new rhythm, the January anchor no longer reaches it.
    const now = at("2027-03-15T10:00:00.000Z");
    expect(
      nextSeriesDueDateISO(
        "2027-03-15T09:00:00.000Z",
        "monthly",
        ["2027-01-31T09:00:00.000Z", "2027-02-28T09:00:00.000Z"],
        now,
      ),
    ).toBe("2027-04-15T09:00:00.000Z");
  });

  it("keeps a series genuinely set on the 28th", () => {
    const now = at("2027-02-28T10:00:00.000Z");
    expect(
      nextSeriesDueDateISO("2027-02-28T09:00:00.000Z", "monthly", ["2027-01-28T09:00:00.000Z"], now),
    ).toBe("2027-03-28T09:00:00.000Z");
  });

  it("still catches up when the occurrence was completed late", () => {
    const now = at("2027-05-10T10:00:00.000Z");
    expect(
      nextSeriesDueDateISO("2027-02-28T09:00:00.000Z", "monthly", ["2027-01-31T09:00:00.000Z"], now),
    ).toBe("2027-05-31T09:00:00.000Z");
  });

  it("ignores the series history for daily and weekly cadences", () => {
    const now = at("2027-02-28T10:00:00.000Z");
    expect(
      nextSeriesDueDateISO("2027-02-28T09:00:00.000Z", "weekly", ["2027-02-21T09:00:00.000Z"], now),
    ).toBe("2027-03-07T09:00:00.000Z");
    expect(nextSeriesDueDateISO(null, "monthly", [])).toBeNull();
  });
});

describe("recurrence intervals (MIN-1088)", () => {
  it("accepts whole steps from 1 to 99 only", () => {
    expect(isRecurrenceInterval(1)).toBe(true);
    expect(isRecurrenceInterval(99)).toBe(true);
    expect(isRecurrenceInterval(0)).toBe(false);
    expect(isRecurrenceInterval(100)).toBe(false);
    expect(isRecurrenceInterval(2.5)).toBe(false);
    expect(isRecurrenceInterval("3")).toBe(false);
    expect(recurrenceRule("monthly", "3")).toEqual({ cadence: "monthly", interval: 1 });
  });

  it("moves a quarterly series by three months, clamped at the end of a month", () => {
    const now = at("2026-12-08T10:00:00.000Z");
    const rule = { cadence: "monthly", interval: 3 } as const;
    expect(nextDueDate(at("2026-12-15T00:00:00.000Z"), rule, now).toISOString())
      .toBe("2027-03-15T00:00:00.000Z");
    expect(nextDueDate(at("2026-11-30T00:00:00.000Z"), rule, now).toISOString())
      .toBe("2027-02-28T00:00:00.000Z");
  });

  it("catches up past occurrences on the interval's grid, never in between", () => {
    const now = at("2026-12-08T10:00:00.000Z");
    // Every two weeks from Monday 2026-11-02: 16 Nov, 30 Nov, then 14 Dec.
    expect(
      nextDueDate(at("2026-11-02T00:00:00.000Z"), { cadence: "weekly", interval: 2 }, now).toISOString(),
    ).toBe("2026-12-14T00:00:00.000Z");
    expect(
      startDueDate(at("2026-01-10T00:00:00.000Z"), { cadence: "yearly", interval: 2 }, now).toISOString(),
    ).toBe("2028-01-10T00:00:00.000Z");
    expect(
      startDueDate(at("2026-12-01T00:00:00.000Z"), { cadence: "daily", interval: 5 }, now).toISOString(),
    ).toBe("2026-12-11T00:00:00.000Z");
  });

  it("highlights only the occurrences of the interval", () => {
    const days = occurrencesBetween(
      at("2026-12-01T00:00:00.000Z"),
      { cadence: "daily", interval: 10 },
      at("2026-12-01T00:00:00.000Z"),
      at("2026-12-31T23:59:59.000Z"),
    ).map((d) => d.toISOString().slice(0, 10));
    expect(days).toEqual(["2026-12-01", "2026-12-11", "2026-12-21", "2026-12-31"]);
  });

  it("brings a quarterly series of the 31st back to the 31st", () => {
    const now = at("2027-05-01T00:00:00.000Z");
    const rule = { cadence: "monthly", interval: 3 } as const;
    // 31 Jan → 30 Apr (clamped) → 31 Jul, not 30 Jul.
    expect(nextSeriesDueDateISO("2027-04-30T00:00:00.000Z", rule, ["2027-01-31T00:00:00.000Z"], now))
      .toBe("2027-07-31T00:00:00.000Z");
    // A monthly occurrence before the switch to every 3 months is not an anchor.
    expect(nextSeriesDueDateISO("2027-04-30T00:00:00.000Z", rule, ["2027-03-31T00:00:00.000Z"], now))
      .toBe("2027-07-30T00:00:00.000Z");
  });

  it("keeps a step of one equal to the unit cadence", () => {
    const now = at("2026-07-27T10:00:00.000Z");
    const base = at("2026-01-31T09:00:00.000Z");
    expect(nextDueDate(base, { cadence: "monthly", interval: 1 }, now).toISOString())
      .toBe(nextDueDate(base, "monthly", now).toISOString());
    expect(startDueDateISO("2026-07-30T09:00:00.000Z", { cadence: "weekly", interval: 4 }, now))
      .toBe("2026-07-30T09:00:00.000Z");
  });

  it("writes and reads activity values, older ones included", () => {
    expect(recurrenceEventValue("monthly", 1)).toBe("monthly");
    expect(recurrenceEventValue("monthly", 3)).toBe("monthly:3");
    expect(recurrenceEventValue(null, 3)).toBeNull();
    expect(parseRecurrenceEventValue("weekly")).toEqual({ cadence: "weekly", interval: 1 });
    expect(parseRecurrenceEventValue("monthly:3")).toEqual({ cadence: "monthly", interval: 3 });
    expect(parseRecurrenceEventValue("monthly:0")).toBeNull();
    expect(parseRecurrenceEventValue("hourly")).toBeNull();
  });
});
