import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { instanceMeasures, measuresFile, measuresView } from "@/lib/server/instance-ops/measures";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const MINUTE = 60_000;

/** A line of the agent, `minutes` before now, on a machine of 1000 KiB of memory and 2000 of disk. */
const line = (minutes: number, ticks: number | "-", idle: number | "-", memoryFree: number | "-" = 750, diskFree = 1000) =>
  `${(NOW - minutes * MINUTE) / 1000} ${ticks} ${idle} ${memoryFree} ${memoryFree === "-" ? "-" : 1000} ${diskFree} 2000`;
const file = (...lines: string[]) => `${lines.join("\n")}\n`;
const last = <T,>(values: T[]) => values[values.length - 1];

describe("measuresView", () => {
  it("averages the readings of a point and keeps the highest one", () => {
    const view = measuresView(file(line(14, 1000, 500), line(9, 2000, 1400), line(4, 3000, 1800, 250)), "day", NOW);
    expect(view.points).toHaveLength(96);
    expect(view.readings).toBe(3);
    const point = last(view.points);
    expect(point.at).toBe("2026-12-24T11:45:00.000Z");
    // 10% then 60% of the processor; the first reading has nothing to compare with.
    expect(point.cpu).toBeCloseTo(0.35);
    expect(point.memory).toBeCloseTo((0.25 + 0.25 + 0.75) / 3);
    expect(point.disk).toBe(0.5);
    expect(view.highest.cpu).toBeCloseTo(0.6);
    expect(view.highest.memory).toBe(0.75);
    expect(view.points[0]).toEqual({ at: "2026-12-23T12:00:00.000Z", cpu: null, memory: null, disk: null });
  });

  it("gives no processor share across a restart, a long silence or an unknown value", () => {
    const highest = (...lines: string[]) => measuresView(file(...lines), "day", NOW).highest.cpu;
    expect(highest(line(10, 9000, 8000), line(5, 100, 50))).toBeNull();
    expect(highest(line(60, 1000, 500), line(5, 2000, 600))).toBeNull();
    expect(highest(line(10, "-", "-"), line(5, 2000, 600))).toBeNull();
  });

  it("skips what is not a finished reading of the range", () => {
    const text = file("garbage", line(5, 1000, 500, "-"), line(-30, 5000, 500), line(60 * 30, 10, 5)) + line(1, 9000, 500);
    const view = measuresView(text, "day", NOW);
    expect(view.readings).toBe(1);
    expect(view.highest).toEqual({ cpu: null, memory: null, disk: 0.5 });
    expect(measuresView(text, "week", NOW).readings).toBe(2);
  });

  it("covers a week and a month with a similar number of points", () => {
    const text = file(line(60 * 24 * 6, 1000, 500), line(60 * 24 * 29, 1000, 500));
    const week = measuresView(text, "week", NOW);
    const month = measuresView(text, "month", NOW);
    expect([week.points.length, week.readings, month.points.length, month.readings]).toEqual([84, 1, 90, 2]);
  });
});

describe("instanceMeasures", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "minddy-measures-"));
  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });

  it("reads the agent's file, and says nothing without one", async () => {
    vi.stubEnv("MINDDY_OPS_DIR", "");
    expect(await instanceMeasures("day", NOW)).toBeNull();
    vi.stubEnv("MINDDY_OPS_DIR", dir);
    expect(await instanceMeasures("day", NOW)).toBeNull();
    mkdirSync(path.join(dir, "state"), { recursive: true });
    writeFileSync(measuresFile(dir), file(line(5, 1000, 500)));
    expect((await instanceMeasures("day", NOW))?.readings).toBe(1);
  });
});
