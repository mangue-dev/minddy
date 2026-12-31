import "server-only";

import { randomUUID } from "node:crypto";

import type { CodeReadyAccounts } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLIS, isCodeAgentCli } from "@/lib/code-agent/capabilities";
import {
  CODE_DEVICE_FRESH_MS, CODE_MACHINE_PLATFORMS, canReadCodeUsage, type CodeMachineKind, type CodeMachinePlatform,
} from "@/lib/code-agent/remote";
import { codeMachineUsageSchema } from "@/lib/code-agent/remote-schemas";
import { CODE_USAGE_KEEP_MS, codePlanKey, type CodeMachineUsage, type CodeUsageMachine } from "@/lib/code-agent/usage";
import { broadcastToTopic } from "@/lib/server/agent/live";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeAccounts, decodeCodeMachineName, encodeCodeMachineRequestValue } from "./code-session-content";
import { wakeDesktop } from "./machine-requests";

/**
 * The coding agents' plans of a person's computers, on their other devices
 * (MIN-1431). A computer sends its reading when a turn ends and when asked;
 * the last one stays on its row, and a content-free message tells the owner's
 * devices to read it. They are the owner's alone: a teammate a runner is
 * shared with never sees them.
 */

const service = () => getServiceClient();
const since = (ms: number) => new Date(Date.now() - ms).toISOString();

/** A computer is asked again once its reading is this old, whatever the number of devices that show it. */
const ASK_AFTER_MS = 50_000;

/** `code_devices.usage`: an object the machines that predate MIN-1431 filled without `readAt`, read as none. */
interface StoredUsage {
  readAt: string;
  plans: CodeMachineUsage;
}

function storedUsage(value: unknown): StoredUsage | null {
  const stored = value as Partial<StoredUsage> | null;
  if (!stored || typeof stored.readAt !== "string" || Number.isNaN(Date.parse(stored.readAt))) return null;
  const parsed = codeMachineUsageSchema.safeParse({ plans: stored.plans });
  return parsed.success ? { readAt: stored.readAt, plans: parsed.data.plans } : null;
}

/** The same plans whatever the order of their keys, which `jsonb` does not keep. */
function samePlans(a: CodeMachineUsage, b: CodeMachineUsage): boolean {
  const comparable = (plans: CodeMachineUsage) => JSON.stringify(Object.keys(plans).sort().map((key) => [
    key, plans[key]!.windows.map(({ period, model, percent, resetsAt }) => [period, model, percent, resetsAt]),
  ]));
  return comparable(a) === comparable(b);
}

/**
 * Keeps what one of the caller's machines read of its plans, and tells the
 * owner's devices when it changed. False when the caller has no such machine.
 */
export async function saveCodeUsage(userId: string, deviceId: string, plans: CodeMachineUsage): Promise<boolean> {
  const client = service();
  const { data: before, error: readError } = await client.from("code_devices").select("usage")
    .eq("user_id", userId).eq("id", deviceId).maybeSingle();
  if (readError) throw new Error("Unable to read the machine's usage");
  if (!before) return false;
  const usage: StoredUsage = { readAt: new Date().toISOString(), plans };
  const { error } = await client.from("code_devices").update({ usage }).eq("user_id", userId).eq("id", deviceId);
  if (error) throw new Error("Unable to save the machine's usage");
  // The reading is the answer to whoever asked.
  await client.from("code_machine_requests").delete()
    .eq("user_id", userId).eq("device_id", deviceId).eq("kind", "usage");

  const last = storedUsage((before as { usage: unknown }).usage);
  const shown = last !== null && Date.parse(last.readAt) >= Date.now() - CODE_USAGE_KEEP_MS;
  if (!shown || !samePlans(last.plans, plans)) {
    await broadcastToTopic(`user:${userId.toLowerCase()}`, "UPDATE", {
      operation: "UPDATE", table: "code_device_usage", schema: "public",
      record: { id: deviceId, user_id: userId }, old_record: null,
    });
  }
  return true;
}

interface UsageRow {
  id: string;
  kind: string;
  platform: string | null;
  name: string | null;
  version: string | null;
  clis: string[];
  cli_accounts: string | null;
  usage: unknown;
}

/**
 * The caller's computers that are online with a coding agent, and the plans
 * each last read. Asks those whose reading is getting old for a new one: it reaches the
 * caller's devices through the broadcast of `saveCodeUsage`.
 */
export async function watchCodeUsage(userId: string): Promise<CodeUsageMachine[]> {
  const { data, error } = await service().from("code_devices")
    .select("id, kind, platform, name, version, clis, cli_accounts, usage")
    .eq("user_id", userId).is("offline_at", null).gte("seen_at", since(CODE_DEVICE_FRESH_MS));
  if (error) throw new Error("Unable to list the machines' usage");
  const rows = ((data ?? []) as UsageRow[]).filter((row) => row.clis.some(isCodeAgentCli))
    .map((row) => ({ row, stored: storedUsage(row.usage) }));

  await askForUsage(userId, rows.filter(({ row, stored }) => canReadCodeUsage({ kind: kindOf(row), version: row.version })
    && (!stored || Date.parse(stored.readAt) < Date.now() - ASK_AFTER_MS)).map(({ row }) => row));

  const machines = await Promise.all(rows.map(({ row, stored }) => toMachine(userId, row,
    stored && Date.parse(stored.readAt) >= Date.now() - CODE_USAGE_KEEP_MS ? stored : null)));
  return machines.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "") || a.id.localeCompare(b.id));
}

const kindOf = (row: UsageRow): CodeMachineKind => row.kind === "runner" ? "runner" : "desktop";

async function toMachine(userId: string, row: UsageRow, stored: StoredUsage | null): Promise<CodeUsageMachine> {
  // A name that no longer opens shows the default one; accounts that no longer open are left out.
  const name = await decodeCodeMachineName("code_devices", row.id, userId, row.name, userId).catch(() => null);
  const accounts: CodeReadyAccounts = row.cli_accounts
    ? await decodeCodeAccounts(row.id, userId, row.cli_accounts, userId).catch(() => ({})) : {};
  return {
    id: row.id,
    kind: kindOf(row),
    platform: (CODE_MACHINE_PLATFORMS as readonly string[]).includes(row.platform ?? "") ? row.platform as CodeMachinePlatform : null,
    name,
    plans: CODE_AGENT_CLIS.filter((cli) => row.clis.includes(cli))
      // A CLI left out has its own account alone.
      .flatMap((cli) => (accounts[cli] ?? [{ id: null, name: null }]).flatMap((account) => {
        const usage = stored?.plans[codePlanKey(cli, account.id)];
        return usage && usage.windows.length > 0 ? [{ cli, accountId: account.id, accountName: account.name, usage }] : [];
      })),
    readAt: stored?.readAt ?? null,
  };
}

/** Asks each machine once: a request it has not answered yet holds the next ones back for a while. */
async function askForUsage(userId: string, rows: readonly UsageRow[]): Promise<void> {
  if (rows.length === 0) return;
  const client = service();
  const { data, error } = await client.from("code_machine_requests").select("device_id")
    .eq("user_id", userId).eq("kind", "usage").gte("created_at", since(ASK_AFTER_MS));
  if (error) throw new Error("Unable to read the usage requests");
  const asked = new Set(((data ?? []) as Array<{ device_id: string }>).map((request) => request.device_id));
  const due = rows.filter((row) => !asked.has(row.id));
  if (due.length === 0) return;
  // Those a machine never answered.
  await client.from("code_machine_requests").delete().eq("user_id", userId).eq("kind", "usage")
    .in("device_id", due.map((row) => row.id));
  const requests = await Promise.all(due.map(async (row) => {
    const id = randomUUID();
    return { id, user_id: userId, device_id: row.id, kind: "usage", payload: await encodeCodeMachineRequestValue("payload", id, userId, {}) };
  }));
  const { error: insertError } = await client.from("code_machine_requests").insert(requests);
  if (insertError) throw new Error("Unable to store the usage requests");
  // A runner polls; the desktop app claims on a broadcast.
  await Promise.all(due.flatMap((row, index) => kindOf(row) === "desktop" ? [wakeDesktop(userId, row.id, requests[index]!.id)] : []));
}
