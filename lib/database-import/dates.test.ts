import { describe, expect, it } from "vitest";
import { isDatabaseValue } from "@/lib/page-databases";
import { importDate, isImportDate } from "./dates";

describe("dates read in an imported file (MIN-1374)", () => {
  it.each([
    ["2026-01-15 21:52:08", "2026-01-15T20:52:08.000Z"],
    ["2026-01-15T21:52:08", "2026-01-15T20:52:08.000Z"],
    ["2026-01-15 21:52", "2026-01-15T20:52:00.000Z"],
    ["2026-01-15 21:52:08.123456", "2026-01-15T20:52:08.123Z"],
    ["2026-07-15 21:52:08", "2026-07-15T19:52:08.000Z"],
  ])("reads %s as the wall time of the importer", (value, stored) => {
    expect(importDate(value, "Europe/Paris")).toBe(stored);
  });

  it.each([
    ["2026-01-15 21:52:08Z", "2026-01-15T21:52:08.000Z"],
    ["2026-01-15 21:52:08 UTC", "2026-01-15T21:52:08.000Z"],
    ["2026-01-15 21:52:08+02:00", "2026-01-15T19:52:08.000Z"],
    ["2026-01-15 21:52:08-0330", "2026-01-16T01:22:08.000Z"],
    ["2026-01-15 21:52:08.5+00", "2026-01-15T21:52:08.500Z"],
  ])("follows the zone written in %s", (value, stored) => {
    expect(importDate(value, "Asia/Tokyo")).toBe(stored);
  });

  it.each([
    "2026-01-15",
    "2026-01-15T21:52:08Z",
    "2026-01-15T21:52:08+02:00",
    "R/2026-01-15/P1M",
  ])("keeps %s, which a cell already stores, as written", (value) => {
    expect(importDate(` ${value} `, "Europe/Paris")).toBe(value);
  });

  it("gives an hour skipped or replayed by a clock change one instant", () => {
    expect(importDate("2026-03-29 02:30:15", "Europe/Paris")).toBe("2026-03-29T01:30:15.000Z");
    expect(importDate("2026-10-25 02:30:15", "Europe/Paris")).toBe("2026-10-25T00:30:15.000Z");
  });

  it.each(["", "n/a", "15/01/2026", "2026-02-30 10:00:00", "2026-01-15 24:00:00", "2026-01-15 10:60", "2026-01-15 21:52:08 CET"])(
    "does not read %j as a date",
    (value) => {
      expect(isImportDate(value)).toBe(false);
      expect(importDate(value, "UTC")).toBeNull();
    },
  );

  it("only returns what a date cell can store", () => {
    for (const value of ["2026-01-15 21:52", "1000-01-01 00:00:00-15:59", "9999-12-31 08:00"]) {
      expect(isImportDate(value)).toBe(true);
      expect(isDatabaseValue("date", importDate(value, "Europe/Paris"))).toBe(true);
    }
  });
});
