import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import type { InstanceOperationView, InstanceStatusView, InstanceTransport } from "@/lib/instance-ops";
import { actorNames } from "@/lib/server/instance-variables";
import { readOperationHistory, type InstanceOperationEntry } from "@/lib/server/instance-ops/history";
import { pendingRequestIds } from "@/lib/server/instance-ops/requests";
import { opsDir, readAgentState, type AgentStateRead } from "@/lib/server/instance-ops/state";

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
}

function transportOf(cloud: boolean, read: AgentStateRead): InstanceTransport {
  if (cloud) return "cloud";
  if (read.kind === "fresh") return "agent";
  if (read.kind === "stale") return "agent-stale";
  return "none";
}

export function buildStatusView({ cloud, read, pending, history, names }: StatusInputs): InstanceStatusView {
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
    jobs: state?.jobs ? state.jobs.map((job) => ({
      path: job.path,
      schedule: job.schedule,
      lastRunAt: job.lastRunAt ?? null,
      status: job.status ?? null,
      ok: job.lastRunAt ? job.status !== null && job.status !== undefined && job.status >= 200 && job.status < 300 : null,
      durationMs: job.durationMs ?? null,
      error: job.error ?? null,
    })) : null,
    doctor: state?.doctor ? {
      finishedAt: state.doctor.finishedAt ?? null,
      checks: state.doctor.report.findings,
    } : null,
    operations,
    canOperate: !cloud && read.kind === "fresh",
  };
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
  const names = await actorNames(new Set(history.map((entry) => entry.actorId))).catch(() => new Map<string, string>());
  return buildStatusView({ cloud, read, pending, history, names });
}
