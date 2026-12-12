import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import { isInstanceOperation, type InstanceOperation } from "@/lib/instance-ops";
import { recordOperation } from "@/lib/server/instance-ops/history";
import { writeOperationRequest } from "@/lib/server/instance-ops/requests";
import { opsDir, readAgentState } from "@/lib/server/instance-ops/state";

/**
 * An operation asked from the admin dashboard (MIN-1146). The route has
 * already checked the live admin access and a recent second factor.
 *
 * - `agent`: the request goes to the host agent, which must have written a
 *   state in the last five minutes and have nothing running.
 * - `desktop`: the desktop app runs it on its local instance; the server only
 *   records it, so it stays in the history like the others.
 *
 * minddy Cloud runs none: its operators work on the host.
 */

export type OperationOutcome =
  | { ok: true; id: string; requestedAt: string }
  | { ok: false; status: number; reason: "unknown_operation" | "cloud" | "agent_unavailable" | "busy" | "unavailable" | "up_to_date" };

export async function requestInstanceOperation(
  operation: unknown,
  via: unknown,
  actorId: string,
): Promise<OperationOutcome> {
  if (!isInstanceOperation(operation)) return { ok: false, status: 400, reason: "unknown_operation" };
  if (getDeploymentEdition() === "cloud") return { ok: false, status: 409, reason: "cloud" };
  if (via === "desktop") {
    // The desktop app's local instance updates with the app itself (MIN-853).
    if (operation === "update") return { ok: false, status: 400, reason: "unknown_operation" };
    return record(crypto.randomUUID(), operation, new Date().toISOString(), actorId, "desktop");
  }

  const dir = opsDir();
  if (!dir) return { ok: false, status: 409, reason: "agent_unavailable" };
  const read = await readAgentState(dir);
  if (read.kind !== "fresh") return { ok: false, status: 409, reason: "agent_unavailable" };
  // The agent updates to the release its state names; without one there is nothing to do.
  if (operation === "update" && !read.state.nextRelease) return { ok: false, status: 409, reason: "up_to_date" };
  // An update started on the server (sudo minddyctl update) shows only in its
  // own status: a restart or a backup now would race its container changes.
  const running = read.state.operations.some((entry) => entry.state === "running")
    || read.state.update?.state === "running";
  const written = await writeOperationRequest(dir, operation, { running });
  if (!written.ok) {
    const status = written.reason === "busy" ? 409 : written.reason === "unavailable" ? 503 : 400;
    return { ok: false, status, reason: written.reason };
  }
  return record(written.id, operation, written.requestedAt, actorId, "agent");
}

async function record(
  id: string,
  operation: InstanceOperation,
  at: string,
  actorId: string,
  via: "agent" | "desktop",
): Promise<OperationOutcome> {
  try {
    await recordOperation({ id, operation, actorId, at, via });
  } catch (error) {
    // The request already left: the agent's journal keeps its trace.
    console.error("[instance-ops] history not recorded:", (error as Error).message);
  }
  return { ok: true, id, requestedAt: at };
}
