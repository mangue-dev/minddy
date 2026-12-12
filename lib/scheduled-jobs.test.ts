import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  SCHEDULED_JOBS,
  isJobDue,
  matchesSchedule,
  nextOccurrence,
  previousOccurrence,
} from "@/lib/scheduled-jobs";

const at = (iso: string) => new Date(iso);

describe("the scheduled job list", () => {
  it("is the one Vercel Cron runs on the Cloud", () => {
    const { crons } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")) as {
      crons: Array<{ path: string; schedule: string }>;
    };
    const asText = (jobs: ReadonlyArray<{ path: string; schedule: string }>) =>
      jobs.map(({ path, schedule }) => `${path} ${schedule}`).sort();
    expect(asText(crons)).toEqual(asText(SCHEDULED_JOBS));
  });

  it("names only routes that exist, each once, with a schedule this module reads", () => {
    const routes = new Set(readdirSync(new URL("../app/api/cron", import.meta.url)));
    const paths = SCHEDULED_JOBS.map((job) => job.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const job of SCHEDULED_JOBS) {
      expect(routes.has(job.path.replace("/api/cron/", "")), job.path).toBe(true);
      expect(() => matchesSchedule(job.schedule, new Date())).not.toThrow();
      expect(previousOccurrence(job.schedule, new Date()), job.path).not.toBeNull();
    }
  });
});

describe("schedule maths, in UTC", () => {
  it("finds the latest and the next time a schedule fires", () => {
    expect(previousOccurrence("45 3 * * *", at("2026-12-12T09:10:30Z"))).toEqual(at("2026-12-12T03:45:00Z"));
    expect(previousOccurrence("45 3 * * *", at("2026-12-12T03:44:59Z"))).toEqual(at("2026-12-11T03:45:00Z"));
    expect(previousOccurrence("*/5 * * * *", at("2026-12-12T09:14:59Z"))).toEqual(at("2026-12-12T09:10:00Z"));
    expect(nextOccurrence("25 * * * *", at("2026-12-12T09:25:00Z"))).toEqual(at("2026-12-12T10:25:00Z"));
    // Monday 4:20, from a Saturday.
    expect(nextOccurrence("20 4 * * 1", at("2026-12-12T09:00:00Z"))).toEqual(at("2026-12-14T04:20:00Z"));
    expect(previousOccurrence("20 4 * * 1", at("2026-12-12T09:00:00Z"))).toEqual(at("2026-12-07T04:20:00Z"));
  });

  it("refuses a grammar it does not read rather than never firing", () => {
    expect(() => matchesSchedule("0 9 * * MON", new Date())).toThrow();
    expect(() => matchesSchedule("0-30 * * * *", new Date())).toThrow();
    expect(() => matchesSchedule("* * * *", new Date())).toThrow();
  });
});

/** A record whose last run succeeded, unless `ok` is false. */
const ran = (lastRunAt: string, ok = true) => ({ lastRunAt, lastSuccessAt: ok ? lastRunAt : null });

describe("catching up a missed pass", () => {
  it("runs a daily job once after the machine slept through it, then waits for the next day", () => {
    // Asleep from 1:00 to 9:00: the 3:45 pass was missed.
    const yesterday = "2026-12-11T03:45:00.200Z";
    expect(isJobDue("45 3 * * *", ran(yesterday), at("2026-12-12T09:00:00Z"))).toBe(true);
    // The catch-up run is recorded: due again only after tomorrow's 3:45.
    const caughtUp = "2026-12-12T09:00:00.300Z";
    expect(isJobDue("45 3 * * *", ran(caughtUp), at("2026-12-12T09:01:00Z"))).toBe(false);
    expect(isJobDue("45 3 * * *", ran(caughtUp), at("2026-12-13T03:44:00Z"))).toBe(false);
    expect(isJobDue("45 3 * * *", ran(caughtUp), at("2026-12-13T03:45:00Z"))).toBe(true);
  });

  it("covers several missed occurrences with a single run", () => {
    // An hourly job last ran yesterday evening; the laptop was shut all night.
    const last = "2026-12-11T20:25:00.000Z";
    const wake = at("2026-12-12T08:03:00Z");
    expect(isJobDue("25 * * * *", ran(last), wake)).toBe(true);
    expect(isJobDue("25 * * * *", ran(wake.toISOString()), at("2026-12-12T08:04:00Z"))).toBe(false);
    expect(isJobDue("25 * * * *", ran(wake.toISOString()), at("2026-12-12T08:25:00Z"))).toBe(true);
  });

  it("runs a minute job at every tick and a job that never ran at once", () => {
    expect(isJobDue("* * * * *", ran("2026-12-12T09:00:00.100Z"), at("2026-12-12T09:01:00Z"))).toBe(true);
    expect(isJobDue("* * * * *", ran("2026-12-12T09:01:00.100Z"), at("2026-12-12T09:01:30Z"))).toBe(false);
    expect(isJobDue("45 3 * * *", null, at("2026-12-12T09:00:00Z"))).toBe(true);
    expect(isJobDue("45 3 * * *", ran("not a date"), at("2026-12-12T09:00:00Z"))).toBe(true);
  });

  it("retries a failed catch-up later, waiting longer after each failure, until it succeeds", () => {
    // The laptop woke at 9:00 before its network: the catch-up of 3:45 failed.
    const failing = (lastRunAt: string) => ({ lastRunAt, lastSuccessAt: "2026-12-11T03:45:00.000Z", failingSince: "2026-12-12T09:00:00.000Z" });
    expect(isJobDue("45 3 * * *", failing("2026-12-12T09:00:00.000Z"), at("2026-12-12T09:14:00Z"))).toBe(false);
    expect(isJobDue("45 3 * * *", failing("2026-12-12T09:00:00.000Z"), at("2026-12-12T09:15:00Z"))).toBe(true);
    // Failing for 30 minutes at 9:30: the next try waits 30 minutes.
    expect(isJobDue("45 3 * * *", failing("2026-12-12T09:30:00.000Z"), at("2026-12-12T09:59:00Z"))).toBe(false);
    expect(isJobDue("45 3 * * *", failing("2026-12-12T09:30:00.000Z"), at("2026-12-12T10:00:00Z"))).toBe(true);
    // Failing for days: the retries of this occurrence start again at 15 minutes.
    const stuck = { lastRunAt: "2026-12-12T03:45:00.000Z", lastSuccessAt: null, failingSince: "2026-12-01T03:45:00.000Z" };
    expect(isJobDue("45 3 * * *", stuck, at("2026-12-12T04:00:00Z"))).toBe(true);
    // A record without failingSince (written before it existed) retries after 15 minutes.
    expect(isJobDue("45 3 * * *", ran("2026-12-12T09:00:00.000Z", false), at("2026-12-12T09:15:00Z"))).toBe(true);
    // A success covers the occurrence.
    expect(isJobDue("45 3 * * *", ran("2026-12-12T09:15:00.000Z"), at("2026-12-12T20:00:00Z"))).toBe(false);
  });
});
