import { describe, expect, it } from "vitest";

import { isBudgetExhausted, roundUsd } from "@/lib/usage-math";

describe("roundUsd", () => {
  it.each([
    [0, 0],
    [1.2345678, 1.234568],
    [0.0000004, 0],
    [0.0000005, 0.000001],
    [10, 10],
  ])("keeps %s to the micro-dollar", (value, expected) => {
    expect(roundUsd(value)).toBe(expected);
  });
});

describe("isBudgetExhausted", () => {
  it.each([
    [0, 10, false],
    [9.999999, 10, false],
    [10, 10, true],
    [10.01, 10, true],
    [0, 0, true],
  ])("used %s of %s: %s", (used, included, exhausted) => {
    expect(isBudgetExhausted(used, included)).toBe(exhausted);
  });
});
