import {
  ARCHIVE_LATE_MS,
  instanceServiceCondition,
  LOW_SHARE,
  type InstanceArchiveView,
  type InstanceBackupView,
  type InstanceServiceView,
  type InstanceUpdateView,
} from "@/lib/instance-ops";
import type { MessageKey } from "@/lib/i18n-keys";
import { SCHEDULER_SILENT_MS } from "@/lib/scheduled-jobs";

/**
 * Alerts about the instance's own server (MIN-1294): which measures are out
 * of their normal range, when administrators hear about it, and the words
 * for it. Pure: `lib/server/instance-ops/alerts.ts` reads the measures,
 * stores the watched problems and sends the messages.
 */

export const INSTANCE_ALERT_KINDS = ["disk", "memory", "service", "backup", "archive", "scheduler", "agent"] as const;

export type InstanceAlertKind = (typeof INSTANCE_ALERT_KINDS)[number];

/** A problem's stored name: its kind, or `service:<compose service>`. */
export type InstanceAlertId = Exclude<InstanceAlertKind, "service"> | `service:${string}`;

const SERVICE_PREFIX = "service:";
/** The service names the database accepts; Compose allows no others. */
const SERVICE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

export function parseInstanceAlert(id: string): { kind: InstanceAlertKind; service: string } {
  if (id.startsWith(SERVICE_PREFIX)) return { kind: "service", service: id.slice(SERVICE_PREFIX.length) };
  return (INSTANCE_ALERT_KINDS as readonly string[]).includes(id)
    ? { kind: id as InstanceAlertKind, service: "" }
    : { kind: "service", service: id };
}

/** The `Inbox` sentence of each problem, and of its return to normal. */
const TITLE_KEYS: Record<InstanceAlertKind, { alert: MessageKey<"Inbox">; resolved: MessageKey<"Inbox"> }> = {
  disk: { alert: "titleAlertDisk", resolved: "titleResolvedDisk" },
  memory: { alert: "titleAlertMemory", resolved: "titleResolvedMemory" },
  service: { alert: "titleAlertService", resolved: "titleResolvedService" },
  backup: { alert: "titleAlertBackup", resolved: "titleResolvedBackup" },
  archive: { alert: "titleAlertArchive", resolved: "titleResolvedArchive" },
  scheduler: { alert: "titleAlertScheduler", resolved: "titleResolvedScheduler" },
  agent: { alert: "titleAlertAgent", resolved: "titleResolvedAgent" },
};

export function instanceAlertTitleKey(id: string, resolved: boolean): MessageKey<"Inbox"> {
  return TITLE_KEYS[parseInstanceAlert(id).kind][resolved ? "resolved" : "alert"];
}

/** Once alerted, a share counts as normal only above this, so a value around the limit sends one alert. */
export const RECOVERED_SHARE = 0.12;

/** A daily backup, the random delay of its timer and the time it takes. */
export const BACKUP_MISSING_MS = 30 * 60 * 60_000;

/** An update stops and starts services on purpose; one "running" for longer than this no longer does. */
const UPDATE_GRACE_MS = 60 * 60_000;

/** The services that send the database's changes away: stopped, they explain a late archive. */
const ARCHIVE_SERVICES = ["continuous-backup", "backup"];
const SCHEDULER_SERVICE = "scheduler";

/** What one pass reads. A `null` or empty part is unknown: it neither raises nor clears an alert. */
export interface InstanceAlertMeasures {
  /** The host agent: `null` where the server has none. */
  agent: "reporting" | "stopped" | null;
  services: InstanceServiceView[];
  disk: { availableBytes: number; totalBytes: number | null } | null;
  memory: { availableBytes: number; totalBytes: number } | null;
  backup: Pick<InstanceBackupView, "ok" | "finishedAt"> | null;
  archive: InstanceArchiveView | null;
  update: Pick<InstanceUpdateView, "state" | "startedAt"> | null;
  /** When a scheduler last reported a run; `null` when none ever did. */
  schedulerReportedAt: string | null;
}

/**
 * Whether each known measure is out of its normal range. A measure absent
 * from the map is unknown. `alerted` names the problems already sent.
 */
export function readInstanceAlerts(
  measures: InstanceAlertMeasures,
  alerted: ReadonlySet<string>,
  now: number,
): Map<InstanceAlertId, boolean> {
  const result = new Map<InstanceAlertId, boolean>();
  const low = (id: InstanceAlertId, available: number, total: number) =>
    result.set(id, available / total < (alerted.has(id) ? RECOVERED_SHARE : LOW_SHARE));

  if (measures.agent) result.set("agent", measures.agent === "stopped");
  if (measures.disk?.totalBytes) low("disk", measures.disk.availableBytes, measures.disk.totalBytes);
  if (measures.memory) low("memory", measures.memory.availableBytes, measures.memory.totalBytes);

  const updating = measures.update?.state === "running" && measures.update.startedAt !== null &&
    now - Date.parse(measures.update.startedAt) < UPDATE_GRACE_MS;
  const down = new Set<string>();
  if (!updating) {
    // Several containers may run one service: it works as long as one does.
    const working = new Map<string, boolean>();
    for (const service of measures.services) {
      if (!SERVICE_NAME.test(service.name)) continue;
      const condition = instanceServiceCondition(service);
      working.set(service.name, working.get(service.name) || condition === "running" || condition === "starting");
    }
    for (const [name, works] of working) {
      result.set(`service:${name}`, !works);
      if (!works) down.add(name);
    }
  }

  const { backup, archive, schedulerReportedAt } = measures;
  if (backup) {
    result.set("backup", !backup.ok ||
      (backup.finishedAt !== null && now - Date.parse(backup.finishedAt) > BACKUP_MISSING_MS));
  }
  // A stopped service has its own alert: what it no longer does gets none.
  if (archive && !ARCHIVE_SERVICES.some((name) => down.has(name))) {
    result.set("archive", archive.pendingSince !== null && now - Date.parse(archive.pendingSince) > ARCHIVE_LATE_MS);
  }
  if (schedulerReportedAt !== null && !down.has(SCHEDULER_SERVICE)) {
    result.set("scheduler", now - Date.parse(schedulerReportedAt) > SCHEDULER_SILENT_MS);
  }
  return result;
}

/** A watched problem, as `instance_alerts` stores it. */
export interface InstanceAlertRow {
  alert: string;
  first_seen_at: string;
  last_seen_at: string;
  alerted_at: string | null;
  cleared_at: string | null;
}

const MINUTE = 60_000;

/** Less than the five minutes between two passes: "found again by the next one". */
const NEXT_PASS_MS = 4 * MINUTE;

/**
 * How long a problem must last before its alert. A restart, a reboot or a
 * computer that wakes up recovers by the next pass; a full disk or a failed
 * backup does not.
 */
const CONFIRM_MS: Record<InstanceAlertKind, number> = {
  disk: 0,
  backup: 0,
  memory: 9 * MINUTE,
  service: NEXT_PASS_MS,
  archive: NEXT_PASS_MS,
  scheduler: NEXT_PASS_MS,
  agent: NEXT_PASS_MS,
};

/** Passes further apart than this do not add up: nothing was watching in between. */
const MAX_GAP_MS = 12 * MINUTE;

export type InstanceAlertStep =
  /** Watch the problem; `alert` also tells administrators. */
  | { do: "watch"; alert: InstanceAlertId; firstSeenAt: string; tell: boolean }
  /** The problem went away before anyone was told. */
  | { do: "forget"; alert: InstanceAlertId }
  /** First pass back to normal after an alert. */
  | { do: "clear"; alert: InstanceAlertId }
  /** Back to normal for good: tell administrators and stop watching. */
  | { do: "resolve"; alert: InstanceAlertId };

/** What a pass changes, from the stored problems and what it just read. */
export function planInstanceAlerts(
  rows: readonly InstanceAlertRow[],
  readings: ReadonlyMap<InstanceAlertId, boolean>,
  now: number,
): InstanceAlertStep[] {
  const stored = new Map(rows.map((row) => [row.alert, row]));
  const steps: InstanceAlertStep[] = [];
  for (const [alert, bad] of readings) {
    const row = stored.get(alert);
    if (bad) {
      const continues = row && (row.alerted_at !== null || now - Date.parse(row.last_seen_at) <= MAX_GAP_MS);
      const firstSeen = continues ? Date.parse(row.first_seen_at) : now;
      steps.push({
        do: "watch",
        alert,
        firstSeenAt: new Date(firstSeen).toISOString(),
        tell: !row?.alerted_at && now - firstSeen >= CONFIRM_MS[parseInstanceAlert(alert).kind],
      });
    } else if (row && row.alerted_at === null) {
      steps.push({ do: "forget", alert });
    } else if (row && row.cleared_at === null) {
      steps.push({ do: "clear", alert });
    } else if (row?.cleared_at && now - Date.parse(row.cleared_at) >= NEXT_PASS_MS) {
      steps.push({ do: "resolve", alert });
    }
  }
  return steps;
}
