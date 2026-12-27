import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import type { InstanceOperationView, InstanceServerImageView, InstanceStatusView, InstanceTransport } from "@/lib/instance-ops";
import { actorNames } from "@/lib/server/instance-variables";
import { instanceAlertsView } from "@/lib/server/instance-ops/alert-settings";
import { readOperationHistory, type InstanceOperationEntry } from "@/lib/server/instance-ops/history";
import { pendingRequestIds } from "@/lib/server/instance-ops/requests";
import { opsDir, readAgentState, type AgentStateRead } from "@/lib/server/instance-ops/state";
import { jobStates, readJobRuns, type ScheduledJobState } from "@/lib/server/scheduled-job-runs";

/**
 * What the Instance tab shows (MIN-1146): the agent's state when there is
 * one, the operations asked from the dashboard and how far each got.
 */

export interface StatusInputs {
  cloud: boolean;
  read: AgentStateRead;
  pending: string[];
  history: InstanceOperationEntry[];
  names: Map<string, string>;
  /** The scheduled jobs (MIN-865); `null` when unreadable. */
  jobs: { jobs: ScheduledJobState[]; lastReportAt: string | null } | null;
}

function transportOf(cloud: boolean, read: AgentStateRead): InstanceTransport {
  if (cloud) return "cloud";
  if (read.kind === "fresh") return "agent";
  if (read.kind === "stale") return "agent-stale";
  return "none";
}

export function buildStatusView({ cloud, read, pending, history, names, jobs }: StatusInputs): Omit<InstanceStatusView, "alerts"> {
  const state = read.kind === "fresh" || read.kind === "stale" ? read.state : null;
  const results = new Map((state?.operations ?? []).map((entry) => [entry.id, entry]));
  const operations: InstanceOperationView[] = history.map((entry) => {
    const result = results.get(entry.id);
    return {
      id: entry.id,
      operation: entry.operation,
      state: result ? result.state : entry.via === "agent" && pending.includes(entry.id) ? "pending" : "sent",
      requestedAt: entry.at,
      finishedAt: result?.finishedAt ?? null,
      actorName: names.get(entry.actorId) ?? null,
      via: entry.via,
      message: result?.message ?? null,
    };
  });
  return {
    transport: transportOf(cloud, read),
    generatedAt: state?.generatedAt ?? null,
    release: state?.release ?? null,
    latestRelease: state?.latestRelease ?? null,
    nextRelease: state?.nextRelease ?? null,
    mode: state?.mode ?? null,
    services: (state?.services ?? []).map((service) => ({
      name: service.Service,
      state: service.State,
      health: service.Health ?? "",
    })),
    disk: state?.disk ? {
      path: state.disk.path,
      availableBytes: state.disk.availableBytes,
      totalBytes: state.disk.totalBytes ?? null,
    } : null,
    memory: state?.memory ?? null,
    cpu: state?.cpu ?? null,
    archive: state?.archive ?? null,
    backup: state?.backup ? {
      ok: state.backup.ok,
      finishedAt: state.backup.finishedAt ?? null,
      archive: state.backup.archive ?? null,
      bytes: state.backup.bytes ?? null,
      scope: state.backup.scope ?? null,
      error: state.backup.error ?? null,
      warnings: state.backup.warnings ?? [],
    } : null,
    verify: state?.verify ? {
      ok: state.verify.ok,
      finishedAt: state.verify.finishedAt ?? null,
      archive: state.verify.archive ?? null,
      error: state.verify.error ?? null,
    } : null,
    update: state?.update ? {
      from: state.update.from,
      to: state.update.to,
      state: state.update.state,
      // A failed update keeps its step: "rollback" there means the previous
      // release did not come back either.
      step: state.update.state === "running" || state.update.state === "failed" ? state.update.step : null,
      startedAt: state.update.startedAt ?? null,
      finishedAt: state.update.finishedAt ?? null,
      error: state.update.error ?? null,
      archive: state.update.archive ?? null,
    } : null,
    jobs: jobs?.jobs ?? null,
    schedulerReportedAt: jobs?.lastReportAt ?? null,
    doctor: state?.doctor ? {
      finishedAt: state.doctor.finishedAt ?? null,
      checks: state.doctor.report.findings,
    } : null,
    operations,
    canOperate: !cloud && read.kind === "fresh",
  };
}

/** The image the desktop app started this server from (`MINDDY_SERVER_IMAGE`, MIN-1160), else null. */
export function serverImageView(env: Record<string, string | undefined> = process.env): InstanceServerImageView | null {
  const reference = env.MINDDY_SERVER_IMAGE?.trim();
  if (!reference) return null;
  const id = env.MINDDY_SERVER_IMAGE_ID?.trim();
  return { reference, id: id && /^sha256:[0-9a-f]{64}$/.test(id) ? id : null };
}

/** Reads everything the view needs; a part that fails reads as empty. */
export async function instanceStatus(): Promise<InstanceStatusView> {
  const cloud = getDeploymentEdition() === "cloud";
  const dir = opsDir();
  const [read, pending, history] = await Promise.all([
    dir ? readAgentState(dir) : Promise.resolve<AgentStateRead>({ kind: "absent" }),
    dir ? pendingRequestIds(dir) : Promise.resolve([]),
    readOperationHistory().catch((error: Error) => {
      console.error("[instance-ops] history unreadable:", error.message);
      return [];
    }),
  ]);
  const [names, jobs, alerts] = await Promise.all([
    actorNames(new Set(history.map((entry) => entry.actorId))).catch(() => new Map<string, string>()),
    readJobRuns().then((runs) => jobStates(runs, new Date())).catch((error: Error) => {
      console.error("[instance-ops] scheduled job runs unreadable:", error.message);
      return null;
    }),
    instanceAlertsView().catch((error: Error) => {
      console.error("[instance-ops] alerts unreadable:", error.message);
      return null;
    }),
  ]);
  return { ...buildStatusView({ cloud, read, pending, history, names, jobs }), alerts, image: cloud ? null : serverImageView() };
}
