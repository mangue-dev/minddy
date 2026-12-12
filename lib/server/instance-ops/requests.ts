import "server-only";

import { randomUUID } from "node:crypto";
import { readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { isInstanceOperation, type InstanceOperation } from "@/lib/instance-ops";
import { requestsDir } from "@/lib/server/instance-ops/state";

/**
 * Requests left for the host agent (MIN-1146). A request is one file,
 * `<uuid>.json`, holding a single canonical line:
 *
 *   {"id":"<uuid>","operation":"backup","requestedAt":"2026-12-12T10:00:00.000Z"}
 *
 * The agent matches that whole line against a fixed pattern, checks the id
 * against the file name and runs nothing else: no parameter, no command, no
 * path ever crosses from the application to the host. Anything that does not
 * match is refused and logged. The application writes the file under a dot
 * name first and renames it, so the agent never reads half a request.
 */

const REQUEST_FILE = /^[0-9a-f-]{36}\.json$/;

export type RequestWrite =
  | { ok: true; id: string; requestedAt: string }
  | { ok: false; reason: "unknown_operation" | "busy" | "unavailable" };

/** The canonical request line. Kept in one place: the agent's pattern matches exactly this. */
export function requestLine(id: string, operation: InstanceOperation, requestedAt: string): string {
  return `${JSON.stringify({ id, operation, requestedAt })}\n`;
}

/** Ids of the requests the agent has not picked up yet. */
export async function pendingRequestIds(dir: string): Promise<string[]> {
  try {
    return (await readdir(requestsDir(dir)))
      .filter((name) => REQUEST_FILE.test(name))
      .map((name) => name.slice(0, -".json".length));
  } catch {
    return [];
  }
}

/**
 * Leaves a request for the agent. One at a time: while a request waits, or
 * the agent reports one running, another is refused as `busy`.
 */
export async function writeOperationRequest(
  dir: string,
  operation: unknown,
  options: { running: boolean; now?: Date },
): Promise<RequestWrite> {
  if (!isInstanceOperation(operation)) return { ok: false, reason: "unknown_operation" };
  if (options.running || (await pendingRequestIds(dir)).length > 0) return { ok: false, reason: "busy" };
  const id = randomUUID();
  const requestedAt = (options.now ?? new Date()).toISOString();
  const folder = requestsDir(dir);
  const staging = path.join(folder, `.${id}.tmp`);
  try {
    await writeFile(staging, requestLine(id, operation, requestedAt), { mode: 0o600, flag: "wx" });
    await rename(staging, path.join(folder, `${id}.json`));
  } catch (error) {
    await rm(staging, { force: true }).catch(() => {});
    console.error("[instance-ops] request not written:", (error as Error).message);
    return { ok: false, reason: "unavailable" };
  }
  return { ok: true, id, requestedAt };
}
