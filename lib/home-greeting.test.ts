import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { greetingPool, pickGreeting } from "./home-greeting";

/** On a given day, at a given time, locally — `new Date(y, m, d, h)` reads
 the machine's time zone, the same one that `greetingPool` queries. */
const at = (year: number, month: number, day: number, hour: number) =>
  new Date(year, month - 1, day, hour, 30);

// July 2026: the 6th is a Monday, the 7th a Tuesday, the 8th is a Wednesday, the 10th is a Friday, the 11th
// a Saturday, the 12th a Sunday.
const MONDAY = 6;
const TUESDAY = 7;
const WEDNESDAY = 8;
const FRIDAY = 10;
const SATURDAY = 11;
const SUNDAY = 12;

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const DAYS = [MONDAY, TUESDAY, WEDNESDAY, FRIDAY, SATURDAY, SUNDAY];

describe("greetingPool", () => {
  it("offers enough lines at any hour not to repeat itself in a day", () => {
    for (const day of DAYS) {
      for (const hour of HOURS) {
        expect(greetingPool(at(2026, 7, day, hour)).length).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it("changes with the hour, beyond the lines that are true at any time", () => {
    const keys = (hour: number) =>
      greetingPool(at(2026, 7, WEDNESDAY, hour)).map((v) => v.key);
    const always = HOURS.map(keys).reduce((kept, pool) => kept.filter((k) => pool.includes(k)));
    const own = (hour: number) => keys(hour).filter((k) => !always.includes(k));
    expect(always).toContain("greetStart");
    expect(own(0).length).toBeGreaterThan(1);
    expect(own(0).some((k) => own(12).includes(k))).toBe(false);
  });

  it("never offers the same line twice in one pool", () => {
    for (const day of DAYS) {
      for (const hour of HOURS) {
        const keys = greetingPool(at(2026, 7, day, hour)).map((v) => v.key);
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
  });

  it("still says good evening at 11 p.m., no longer at 3 a.m.", () => {
    const keys = (hour: number) =>
      greetingPool(at(2026, 7, WEDNESDAY, hour)).map((v) => v.key);
    expect(keys(23)).toContain("greetEvening");
    expect(keys(3)).not.toContain("greetEvening");
  });

  it("adds the weekend, Monday and Tuesday mornings, Wednesday and Friday, and nowhere else", () => {
    const keys = (day: number, hour: number) =>
      greetingPool(at(2026, 7, day, hour)).map((v) => v.key);

    expect(keys(SATURDAY, 10)).toContain("greetWeekend");
    expect(keys(SUNDAY, 20)).toContain("greetWeekend");
    expect(keys(WEDNESDAY, 10)).not.toContain("greetWeekend");

    expect(keys(WEDNESDAY, 10)).toContain("greetWednesday");
    expect(keys(WEDNESDAY, 20)).not.toContain("greetWednesday");

    expect(keys(MONDAY, 9)).toContain("greetMonday");
    // “New week” at 8 p.m. on a Monday is no longer news.
    expect(keys(MONDAY, 20)).not.toContain("greetMonday");

    // The week can still be planned on Tuesday morning, but it is not new.
    expect(keys(MONDAY, 9)).toContain("greetWeekPlan");
    expect(keys(TUESDAY, 9)).toContain("greetWeekPlan");
    expect(keys(TUESDAY, 15)).not.toContain("greetWeekPlan");
    expect(keys(TUESDAY, 9)).not.toContain("greetMonday");
    expect(keys(WEDNESDAY, 9)).not.toContain("greetWeekPlan");

    expect(keys(FRIDAY, 15)).toContain("greetFriday");
    // Friday at 11 p.m., the weekend is no longer to be announced.
    expect(keys(FRIDAY, 23)).not.toContain("greetFriday");
  });
});

describe("pickGreeting", () => {
  it("returns a line whatever the seed", () => {
    const date = at(2026, 7, WEDNESDAY, 15);
    for (const seed of [0, 1, 7, 1234, 999_999_999]) {
      expect(pickGreeting(date, seed)).toBeDefined();
    }
  });

  it("covers the whole pool as the seed moves", () => {
    const date = at(2026, 7, WEDNESDAY, 9);
    const pool = greetingPool(date);
    const seen = new Set(pool.map((_, i) => pickGreeting(date, i).key));
    expect(seen.size).toBe(pool.length);
  });
});

describe("catalog", () => {
  // The i18n contract test (lib/i18n-contract.test.ts) checks that the keys
  // CALLED exist. Here they pass through a table, so this checks the reverse:
  // that every line of the pool has its messages. A missing key would show
  // “Home.greetX” in big, bold letters at the top of the home page.
  const variants = [
    ...new Map(
      DAYS.flatMap((day) =>
        HOURS.flatMap((hour) =>
          greetingPool(at(2026, 7, day, hour)).map(
            (v) => [v.key, v] as const,
          ),
        ),
      ),
    ).values(),
  ];

  // Read `Home` as `unknown` values and keep only strings, so the lower
  // `toBeTypeOf("string")` checks test key presence even if the namespace
  // gains a nested object again.
  const message = (
    catalog: typeof en | typeof fr,
    key: string,
  ): string | undefined => {
    const value = (catalog.Home as Record<string, unknown>)[key];
    return typeof value === "string" ? value : undefined;
  };

  it("has both forms of every line, in English and in French", () => {
    for (const variant of variants) {
      for (const key of [variant.key, variant.keyNoName]) {
        expect(message(en, key), `en.Home.${key}`).toBeTypeOf("string");
        expect(message(fr, key), `fr.Home.${key}`).toBeTypeOf("string");
      }
    }
  });

  it("puts `{name}` in the named form of a pair only", () => {
    for (const variant of variants) {
      for (const catalog of [en, fr] as const) {
        const paired = variant.key !== variant.keyNoName;
        expect(message(catalog, variant.key)!.includes("{name}"), variant.key).toBe(paired);
        expect(message(catalog, variant.keyNoName)).not.toContain("{name}");
      }
    }
  });

  it("says the same thing on both sides, minus the name", () => {
    // The safeguard of the register: the form without a name is the formula deprived of its sound
    // “,{name}”, not a different phrase. Two unrelated texts
    // would report a mismatched pair in the pool.
    for (const variant of variants) {
      for (const catalog of [en, fr] as const) {
        const named = message(catalog, variant.key)!;
        const anon = message(catalog, variant.keyNoName)!;
        expect(named.replace(/,?\s*\{name\}/, "")).toBe(anon);
      }
    }
  });
});
