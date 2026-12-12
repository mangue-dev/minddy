import "server-only";

import { getAppConfigValue, setAppConfigValue } from "@/lib/server/app-config";
import { isInstanceOperation, type InstanceOperation } from "@/lib/instance-ops";

/**
 * The instance operations asked from the admin dashboard (MIN-1146), next to
 * the instance variables' history: an `app_config` row, so encrypted at rest
 * by the system-scope codec and readable by `service_role` only. The last
 * entries are kept; the agent's journal (journald) keeps the rest.
 */

const HISTORY_KEY = "instance_operations_history";
const HISTORY_LIMIT = 20;

export interface InstanceOperationEntry {
  id: string;
  operation: InstanceOperation;
  actorId: string;
  at: string;
  via: "agent" | "desktop";
}

function valid(entry: unknown): entry is InstanceOperationEntry {
  if (!entry || typeof entry !== "object") return false;
  const value = entry as Record<string, unknown>;
  return typeof value.id === "string" && isInstanceOperation(value.operation) &&
    typeof value.actorId === "string" && typeof value.at === "string" &&
    (value.via === "agent" || value.via === "desktop");
}

export async function readOperationHistory(): Promise<InstanceOperationEntry[]> {
  const raw = await getAppConfigValue(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(valid) : [];
  } catch {
    return [];
  }
}

export async function recordOperation(entry: InstanceOperationEntry): Promise<void> {
  const history = await readOperationHistory();
  await setAppConfigValue(HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, HISTORY_LIMIT)));
}
