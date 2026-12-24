import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import type { InstanceMeasure, InstanceMeasureRange, InstanceMeasuresView } from "@/lib/instance-ops";
import { opsDir } from "@/lib/server/instance-ops/state";

/**
 * The history behind the Instance tab's charts: a text file the host agent
 * keeps beside its state, one line every five minutes for thirty days.
 *
 *   <unix seconds> <cpu ticks> <idle ticks> <memory available> <memory total> <disk available> <disk total>
 *
 * Memory and disk are in KiB; `-` stands for a value the host does not give.
 * The processor ticks are the kernel's counters since it started: two lines
 * give the average use between them, so nothing that happens in between is
 * missed. Written by `minddyctl` (deploy/self-hosted), and by the Cloud's own
 * state writer.
 */

export const measuresFile = (dir: string) => path.join(dir, "state", "measures");

/** Thirty days take about 600 KB. */
const MAX_MEASURES_BYTES = 4 * 1024 * 1024;

const MINUTE = 60_000;

/** Two readings further apart than this: the server or its agent was off. */
const MAX_GAP_MS = 15 * MINUTE;

/** The width of a point of each range, about ninety points whatever the range. */
const RANGES: Record<InstanceMeasureRange, { bucketMs: number; buckets: number }> = {
  day: { bucketMs: 15 * MINUTE, buckets: 96 },
  week: { bucketMs: 120 * MINUTE, buckets: 84 },
  month: { bucketMs: 480 * MINUTE, buckets: 90 },
};

interface Reading {
  at: number;
  ticks: number | null;
  idle: number | null;
  memory: number | null;
  disk: number | null;
}

type Shares = Record<InstanceMeasure, number | null>;

const MEASURES: InstanceMeasure[] = ["cpu", "memory", "disk"];

function usedShare(available: number | null, total: number | null): number | null {
  if (available === null || !total || available > total) return null;
  return 1 - available / total;
}

function parseLine(line: string): Reading | null {
  const fields = line.split(" ");
  if (fields.length !== 7) return null;
  const values = fields.map((field) => (/^\d{1,16}$/.test(field) ? Number(field) : null));
  const [seconds, ticks, idle, memoryAvailable, memoryTotal, diskAvailable, diskTotal] = values;
  if (seconds === null) return null;
  return {
    at: seconds * 1000,
    ticks,
    idle,
    memory: usedShare(memoryAvailable, memoryTotal),
    disk: usedShare(diskAvailable, diskTotal),
  };
}

function processorShare(previous: Reading | undefined, reading: Reading): number | null {
  if (!previous || reading.at - previous.at > MAX_GAP_MS) return null;
  if (previous.ticks === null || previous.idle === null || reading.ticks === null || reading.idle === null) return null;
  const ticks = reading.ticks - previous.ticks;
  const idle = reading.idle - previous.idle;
  // The counters start again from zero when the server restarts.
  if (ticks <= 0 || idle < 0 || idle > ticks) return null;
  return 1 - idle / ticks;
}

/** The points of a range and the highest reading of each measure, from the file's text. */
export function measuresView(content: string, range: InstanceMeasureRange, now: number): InstanceMeasuresView {
  const { bucketMs, buckets } = RANGES[range];
  // Whole hours or quarters: a point keeps its time from one refresh to the next.
  const start = Math.ceil(now / bucketMs) * bucketMs - buckets * bucketMs;
  // The agent may be writing the last line: only a finished one counts.
  const readings = content
    .slice(0, content.lastIndexOf("\n") + 1)
    .split("\n")
    .flatMap((line) => parseLine(line) ?? [])
    .filter((reading) => reading.at <= now)
    .sort((a, b) => a.at - b.at);

  const sums = Array.from({ length: buckets }, () => ({ cpu: [0, 0], memory: [0, 0], disk: [0, 0] }));
  const highest: Shares = { cpu: null, memory: null, disk: null };
  let count = 0;
  readings.forEach((reading, index) => {
    const bucket = sums[Math.floor((reading.at - start) / bucketMs)];
    if (!bucket) return;
    count += 1;
    const shares: Shares = { cpu: processorShare(readings[index - 1], reading), memory: reading.memory, disk: reading.disk };
    for (const measure of MEASURES) {
      const share = shares[measure];
      if (share === null) continue;
      bucket[measure][0] += share;
      bucket[measure][1] += 1;
      highest[measure] = Math.max(highest[measure] ?? 0, share);
    }
  });
  const average = ([sum, entries]: number[]) => (entries > 0 ? sum / entries : null);
  return {
    readings: count,
    highest,
    points: sums.map((bucket, index) => ({
      at: new Date(start + index * bucketMs).toISOString(),
      cpu: average(bucket.cpu),
      memory: average(bucket.memory),
      disk: average(bucket.disk),
    })),
  };
}

/** The history of a range; `null` where no agent keeps one. Never throws. */
export async function instanceMeasures(range: InstanceMeasureRange, now = Date.now()): Promise<InstanceMeasuresView | null> {
  const dir = opsDir();
  if (!dir) return null;
  try {
    const content = await readFile(measuresFile(dir), "utf8");
    return content.length > MAX_MEASURES_BYTES ? null : measuresView(content, range, now);
  } catch {
    return null;
  }
}
