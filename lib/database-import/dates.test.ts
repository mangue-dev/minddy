import { describe, expect, it } from "vitest";
import { isDatabaseValue } from "@/lib/page-databases";
import { importDate, isImportDate, localeDateOrder, slashedDateOrder } from "./dates";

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

describe("dates written with slashes", () => {
  it.each([
    ["15/01/2026", "dmy", "2026-01-15"],
    ["1/15/2026", "mdy", "2026-01-15"],
    ["3/4/2026", "dmy", "2026-04-03"],
    ["3/4/2026", "mdy", "2026-03-04"],
    ["15/01/2026 21:52:08", "dmy", "2026-01-15T20:52:08.000Z"],
    ["01/15/2026, 9:52 PM", "mdy", "2026-01-15T20:52:00.000Z"],
    ["01/15/2026 9:52:08\u202fPM", "mdy", "2026-01-15T20:52:08.000Z"],
    ["01/15/2026 12:05 am", "mdy", "2026-01-14T23:05:00.000Z"],
    ["15/01/2026 12:05 PM", "dmy", "2026-01-15T11:05:00.000Z"],
    ["15/01/2026 21:52 +05:00", "dmy", "2026-01-15T16:52:00.000Z"],
  ] as const)("reads %s in the order %s", (value, order, stored) => {
    expect(isImportDate(value, order)).toBe(true);
    expect(importDate(value, "Europe/Paris", order)).toBe(stored);
  });

  it.each([
    ["15/01/2026", undefined],
    ["15/01/2026", "mdy"],
    ["01/15/2026", "dmy"],
    ["30/02/2026", "dmy"],
    ["15/01/26", "dmy"],
    ["01/15/2026 13:00 PM", "mdy"],
    ["01/15/2026 25:00", "mdy"],
    ["01/15/2026 later", "mdy"],
  ] as const)("does not read %s in the order %s", (value, order) => {
    expect(isImportDate(value, order)).toBe(false);
    expect(importDate(value, "UTC", order)).toBeNull();
  });

  it.each([
    [["03/04/2026", "15/01/2026", ""], "dmy"],
    [["03/04/2026", "01/15/2026 10:00"], "mdy"],
    [["03/04/2026", "05/06/2026"], "ambiguous"],
    [["15/01/2026", "01/15/2026"], "mixed"],
    [["2026-01-15", "n/a", "13/13/2026x"], null],
  ])("finds the order of the column %j", (values, order) => {
    expect(slashedDateOrder(values)).toBe(order);
  });

  it("follows the order of the reader's language", () => {
    expect(["fr", "en-GB", "pt-BR", "en-US", "en"].map(localeDateOrder)).toEqual(["dmy", "dmy", "dmy", "mdy", "mdy"]);
  });
});
