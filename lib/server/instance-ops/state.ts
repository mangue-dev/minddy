import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

import { isInstanceOperation } from "@/lib/instance-ops";

/**
 * The state file the host agent writes every minute (MIN-1146), read here
 * from the folder `MINDDY_OPS_DIR` names. The compose files mount that
 * folder's `state/` read-only and its `requests/` writable; without the
 * variable there is no agent to talk to and the dashboard shows the commands
 * instead.
 *
 * Reading is tolerant: an absent, unreadable or partly invalid file never
 * throws. Each part of the state is checked on its own, so a broken backup
 * report does not hide the services.
 */

export const OPS_DIR_VARIABLE = "MINDDY_OPS_DIR";

/** A state older than this means the agent stopped. It writes every minute. */
export const STATE_STALE_MS = 5 * 60_000;

/** The largest state file read; the agent's is a few kilobytes. */
const MAX_STATE_BYTES = 512 * 1024;

export function opsDir(env: Record<string, string | undefined> = process.env): string | null {
  const value = env[OPS_DIR_VARIABLE]?.trim();
  return value && path.isAbsolute(value) ? value : null;
}

export const stateFile = (dir: string) => path.join(dir, "state", "status.json");
export const requestsDir = (dir: string) => path.join(dir, "requests");

const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)));
const text = (max: number) => z.string().transform((value) => value.slice(0, max));

/** `docker compose ps --format json`, one object per container. */
const serviceSchema = z.object({
  Service: text(100),
  State: text(40),
  Health: text(40).optional(),
});

const diskSchema = z.object({
  path: text(500),
  availableBytes: z.number().nonnegative(),
  totalBytes: z.number().nonnegative().nullable().optional(),
});

/** The status file of `minddyctl backup` (scripts/self-hosting-ops.mjs). */
const backupSchema = z.object({
  ok: z.boolean(),
  finishedAt: isoDate.optional(),
  archive: text(300).optional(),
  bytes: z.number().nonnegative().optional(),
  scope: text(40).optional(),
  error: text(2000).optional(),
  warnings: z.array(text(500)).max(20).optional(),
});

const verifySchema = z.object({
  ok: z.boolean(),
  finishedAt: isoDate.optional(),
  archive: text(300).optional(),
  error: text(2000).optional(),
});

/** What deploy/self-hosted/scheduler.mjs records after each run. */
const jobSchema = z.object({
  path: text(200),
  schedule: text(40),
  lastRunAt: isoDate.nullable().optional(),
  status: z.number().int().nullable().optional(),
  durationMs: z.number().nonnegative().nullable().optional(),
  error: text(500).nullable().optional(),
});

const operationSchema = z.object({
  id: z.string().regex(/^[0-9a-f-]{36}$/),
  operation: z.string().refine(isInstanceOperation),
  state: z.enum(["running", "succeeded", "failed", "refused"]),
  startedAt: isoDate.nullable().optional(),
  finishedAt: isoDate.nullable().optional(),
  message: text(500).nullable().optional(),
});

/** The agent's record of `minddyctl doctor --json` (scripts/self-hosting-doctor.mjs). */
const doctorSchema = z.object({
  finishedAt: isoDate.optional(),
  report: z.object({
    findings: z.array(z.object({
      name: text(120),
      state: z.enum(["pass", "warn", "fail"]),
      detail: text(1000),
    })).max(100),
  }),
});

const stateSchema = z.object({
  schema: z.literal(1),
  generatedAt: isoDate,
  release: text(40).nullable().optional(),
  latestRelease: text(40).nullable().optional(),
  mode: z.enum(["full", "managed"]).nullable().optional(),
  services: z.unknown().optional(),
  disk: z.unknown().optional(),
  backup: z.unknown().optional(),
  verify: z.unknown().optional(),
  scheduler: z.unknown().optional(),
  doctor: z.unknown().optional(),
  operations: z.unknown().optional(),
});

export interface AgentState {
  generatedAt: string;
  release: string | null;
  latestRelease: string | null;
  mode: "full" | "managed" | null;
  services: z.infer<typeof serviceSchema>[];
  disk: z.infer<typeof diskSchema> | null;
  backup: z.infer<typeof backupSchema> | null;
  verify: z.infer<typeof verifySchema> | null;
  jobs: z.infer<typeof jobSchema>[] | null;
  doctor: z.infer<typeof doctorSchema> | null;
  operations: z.infer<typeof operationSchema>[];
}

export type AgentStateRead =
  | { kind: "absent" }
  | { kind: "unreadable" }
  | { kind: "stale"; state: AgentState }
  | { kind: "fresh"; state: AgentState };

function part<T>(schema: z.ZodType<T>, value: unknown): T | null {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Keeps the valid entries of a list and drops the others. */
function entries<T>(schema: z.ZodType<T>, value: unknown, max: number): T[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, max).flatMap((entry) => {
    const parsed = schema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });
}

/** The state of a parsed file, or `null` when its envelope is not the agent's. */
export function parseAgentState(raw: unknown): AgentState | null {
  const envelope = stateSchema.safeParse(raw);
  if (!envelope.success) return null;
  const value = envelope.data;
  const scheduler = value.scheduler && typeof value.scheduler === "object"
    ? (value.scheduler as { jobs?: unknown }).jobs
    : undefined;
  return {
    generatedAt: value.generatedAt,
    release: value.release ?? null,
    latestRelease: value.latestRelease ?? null,
    mode: value.mode ?? null,
    services: entries(serviceSchema, value.services, 50),
    disk: part(diskSchema, value.disk),
    backup: part(backupSchema, value.backup),
    verify: part(verifySchema, value.verify),
    jobs: Array.isArray(scheduler) ? entries(jobSchema, scheduler, 50) : null,
    doctor: part(doctorSchema, value.doctor),
    operations: entries(operationSchema, value.operations, 20),
  };
}

/** Reads the agent's state; never throws. */
export async function readAgentState(dir: string, now = Date.now()): Promise<AgentStateRead> {
  let content: string;
  try {
    content = await readFile(stateFile(dir), "utf8");
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? { kind: "absent" } : { kind: "unreadable" };
  }
  if (content.length > MAX_STATE_BYTES) return { kind: "unreadable" };
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return { kind: "unreadable" };
  }
  const state = parseAgentState(raw);
  if (!state) return { kind: "unreadable" };
  const age = now - Date.parse(state.generatedAt);
  return age > STATE_STALE_MS ? { kind: "stale", state } : { kind: "fresh", state };
}
