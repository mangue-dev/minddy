/**
 * Instance operations from the admin dashboard (MIN-1146): the closed list of
 * what an administrator may ask the host to do, and the view of the instance
 * the Instance tab shows. Shared by the server routes and the client.
 *
 * The application never acts on its containers itself: it reads a state file
 * that the host agent (`minddyctl agent`) writes, and leaves request files
 * for that agent. The desktop app's local instance answers the same requests
 * through its bridge; minddy Cloud shows the state only.
 */

/**
 * Every operation the agent knows. Nothing outside this list is ever run.
 * `update` (MIN-853) moves to the next published release, which the agent
 * chooses itself: no version crosses from the application either.
 */
export const INSTANCE_OPERATIONS = ["backup", "restart", "doctor", "update"] as const;

export type InstanceOperation = (typeof INSTANCE_OPERATIONS)[number];

export function isInstanceOperation(value: unknown): value is InstanceOperation {
  return typeof value === "string" && (INSTANCE_OPERATIONS as readonly string[]).includes(value);
}

/** The command an operator runs on the server when no agent can do it. */
export const INSTANCE_OPERATION_COMMANDS: Record<InstanceOperation, string> = {
  backup: "sudo minddyctl backup",
  restart: "sudo minddyctl restart",
  doctor: "sudo minddyctl doctor",
  update: "sudo minddyctl update",
};

/** Turns the host agent on for an installation that predates it. */
export const INSTANCE_AGENT_COMMAND = "sudo minddyctl agent install";

/**
 * How the dashboard reaches the host:
 * - `agent`: a self-hosted server whose agent wrote a recent state;
 * - `agent-stale`: the agent's last state is older than five minutes;
 * - `none`: no agent (an installation from the sources, or an older one);
 * - `cloud`: minddy Cloud, state only.
 * The desktop app's local instance is chosen on the client, by its bridge.
 */
export type InstanceTransport = "agent" | "agent-stale" | "none" | "cloud";

/**
 * `pending`: the request waits for the agent. `sent`: handed over (to the
 * desktop app, or to an agent that left no result). The others are the
 * agent's report.
 */
export type InstanceOperationState = "pending" | "sent" | "running" | "succeeded" | "failed" | "refused";

export interface InstanceOperationView {
  id: string;
  operation: InstanceOperation;
  state: InstanceOperationState;
  requestedAt: string | null;
  finishedAt: string | null;
  /** Who asked from this dashboard. */
  actorName: string | null;
  /** How it reached the host. */
  via: "agent" | "desktop";
  /** The agent's own words for a failure or a refusal. */
  message: string | null;
}

export interface InstanceServiceView {
  name: string;
  /** Docker's state: running, exited, restarting… */
  state: string;
  /** healthy, unhealthy, starting, or empty without a health check. */
  health: string;
}

/** Below this share free, the disk or the memory runs low. */
export const LOW_SHARE = 0.1;

export type InstanceServiceCondition = "running" | "starting" | "restarting" | "unhealthy" | "stopped";

export function instanceServiceCondition(service: Pick<InstanceServiceView, "state" | "health">): InstanceServiceCondition {
  if (service.state === "running") {
    if (service.health === "unhealthy") return "unhealthy";
    if (service.health === "starting") return "starting";
    return "running";
  }
  if (service.state === "restarting") return "restarting";
  return "stopped";
}

export interface InstanceBackupView {
  ok: boolean;
  finishedAt: string | null;
  archive: string | null;
  bytes: number | null;
  scope: string | null;
  error: string | null;
  warnings: string[];
}

export interface InstanceVerifyView {
  ok: boolean;
  finishedAt: string | null;
  archive: string | null;
  error: string | null;
}

/**
 * Continuous archiving of the database's changes (WAL) between two backups.
 * `pendingSince`: the oldest change that waits to be sent; `null` when none does.
 */
export interface InstanceArchiveView {
  lastSentAt: string | null;
  pendingSince: string | null;
}

/** A change that waits longer than this means that archiving is late or stopped. */
export const ARCHIVE_LATE_MS = 10 * 60_000;

/** What the host agent keeps a history of, each as the share in use. */
export type InstanceMeasure = "cpu" | "memory" | "disk";

export const INSTANCE_MEASURE_RANGES = ["day", "week", "month"] as const;

export type InstanceMeasureRange = (typeof INSTANCE_MEASURE_RANGES)[number];

export function isInstanceMeasureRange(value: string): value is InstanceMeasureRange {
  return (INSTANCE_MEASURE_RANGES as readonly string[]).includes(value);
}

/** The averages of a range from 0 to 1, oldest first; `null` where nothing was recorded. */
export interface InstanceMeasuresView {
  /** How many times the agent recorded its measures over the range. */
  readings: number;
  /** The highest reading of each measure, which an average can hide. */
  highest: Record<InstanceMeasure, number | null>;
  points: ({ at: string } & Record<InstanceMeasure, number | null>)[];
}

/** A scheduled job as the scheduler last reported it (MIN-865). */
export interface InstanceJobView {
  path: string;
  schedule: string;
  lastRunAt: string | null;
  /** HTTP status of the last run; `null` when it never answered. */
  status: number | null;
  ok: boolean | null;
  durationMs: number | null;
  error: string | null;
  /** When its schedule next fires; a missed pass runs as soon as a scheduler ticks. */
  nextRunAt: string | null;
  lastFailureAt: string | null;
  /** What the last failed run said, kept after later successes. */
  lastFailure: string | null;
}

/**
 * The last `minddyctl update` (MIN-853). `rolled-back`: the new release did
 * not start or answer as itself, and the previous one runs again.
 */
export type InstanceUpdateState = "running" | "succeeded" | "failed" | "rolled-back";

/** Where a running update is: the steps of `minddyctl update`, in order. */
export const INSTANCE_UPDATE_STEPS = ["download", "backup", "pull", "migrate", "start", "check", "rollback"] as const;

export type InstanceUpdateStep = (typeof INSTANCE_UPDATE_STEPS)[number];

export interface InstanceUpdateView {
  from: string;
  to: string;
  state: InstanceUpdateState;
  /** The step under way; for a failed update, the step it stopped at ("rollback": the previous release did not come back). */
  step: InstanceUpdateStep | null;
  startedAt: string | null;
  finishedAt: string | null;
  /** minddyctl's own words for a failure. */
  error: string | null;
  /** The backup archive taken before the update. */
  archive: string | null;
}

/** The release notes of a published release. */
export function releaseNotesUrl(release: string): string {
  return `https://github.com/mangue-dev/minddy/releases/tag/v${release}`;
}

export interface InstanceDoctorCheckView {
  name: string;
  state: "pass" | "warn" | "fail";
  detail: string;
}

export interface InstanceStatusView {
  transport: InstanceTransport;
  /** When the agent wrote the state; `null` without one. */
  generatedAt: string | null;
  release: string | null;
  latestRelease: string | null;
  /** The release `minddyctl update` moves to: one published release at a time. */
  nextRelease: string | null;
  mode: "full" | "managed" | null;
  services: InstanceServiceView[];
  disk: { path: string; availableBytes: number; totalBytes: number | null } | null;
  memory: { availableBytes: number; totalBytes: number } | null;
  /** The share of all cores used since the agent's previous reading, a minute before. */
  cpu: { usedPercent: number; cores: number } | null;
  backup: InstanceBackupView | null;
  /** `null` where the changes are not archived between two backups. */
  archive: InstanceArchiveView | null;
  verify: InstanceVerifyView | null;
  /** The last update, as minddyctl reported it. */
  update: InstanceUpdateView | null;
  /** Every scheduled job, from the runs schedulers reported; `null` when unreadable. */
  jobs: InstanceJobView[] | null;
  /** When a scheduler last reported a run; `null` when none ever did. */
  schedulerReportedAt: string | null;
  /** The last `doctor` report, as the agent stored it. */
  doctor: { finishedAt: string | null; checks: InstanceDoctorCheckView[] } | null;
  operations: InstanceOperationView[];
  /** The alerts about this server (MIN-1294); `null` when unreadable. */
  alerts: InstanceAlertsView | null;
  /** Whether this dashboard may ask for operations (an agent that answers). */
  canOperate: boolean;
  /**
   * The image this server runs, as the desktop app's local instance reports
   * it (MIN-1160): its reference and, for one built here, its image id.
   * Absent where nothing reports one.
   */
  image?: InstanceServerImageView | null;
}

export interface InstanceAlertsView {
  enabled: boolean;
  /** Whether the instance can also send them by email. */
  email: boolean;
}

export interface InstanceServerImageView {
  reference: string;
  /** `sha256:…`, the local image id; the reference already holds a published image's digest. */
  id: string | null;
}

/** An operation still waiting for, or running on, the agent. */
export function operationInFlight(view: Pick<InstanceStatusView, "operations">): InstanceOperationView | null {
  return view.operations.find((entry) => entry.state === "pending" || entry.state === "running") ?? null;
}
