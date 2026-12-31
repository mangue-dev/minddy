import "server-only";

import { randomUUID } from "node:crypto";

import { sharedAddedAgents } from "@/lib/code-agent/accounts";
import { canShareCodeMachine } from "@/lib/code-agent/remote";
import { CODE_AGENT_FRESH_MS } from "@/lib/code-agent/running-agents";
import type { CodeSessionOwner } from "@/lib/code-agent/sessions";
import { displayName } from "@/lib/display-name";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { getProjectAccess, listWritableProjectIds, writableProjectIds } from "@/lib/server/project-access";
import { revokeCodeAgentGrants } from "@/lib/server/oauth/code-agent";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeAccounts, encodeCodeCommandPayload } from "./code-session-content";

/**
 * Runners shared with the team of chosen projects (MIN-1215), on the service
 * client: the routes check who calls.
 *
 * Its owner shares a runner with projects they can write in; none until they
 * do. A member who can write in one of them may start conversations there on
 * that runner and drive them. The owner must still be able to write in the
 * project for the share to count, and losing that right deletes the share
 * (`remove_project_member_guarded`, `update_project_member_role_guarded`).
 *
 * A teammate's agent runs under the runner's own account on the machine, so
 * it can read what the runner holds there, its machine token included. What
 * that token gives is narrowed for good at the first share
 * (`code_runner_credentials.shared_at`, MIN-1275).
 */

const service = () => getServiceClient();

/** Projects one runner is shared with at most. */
export const CODE_DEVICE_SHARES_MAX = 200;

export interface CodeDeviceShareRow {
  user_id: string;
  device_id: string;
  project_id: string;
}

/** The projects each of the owner's machines is shared with, by device id. */
export async function readOwnCodeDeviceShares(ownerId: string): Promise<Map<string, string[]>> {
  const { data, error } = await service().from("code_device_shares")
    .select("device_id, project_id").eq("user_id", ownerId);
  if (error) throw new Error("Unable to read the machine's shares");
  const shares = new Map<string, string[]>();
  for (const row of (data ?? []) as Pick<CodeDeviceShareRow, "device_id" | "project_id">[]) {
    const held = shares.get(row.device_id);
    if (held) held.push(row.project_id);
    else shares.set(row.device_id, [row.project_id]);
  }
  return shares;
}

export type SetCodeDeviceSharesResult =
  | { ok: true; projectIds: string[] }
  | { ok: false; status: 404 | 403 | 409; reason: "not_found" | "project" | "unsupported" };

/**
 * Replaces the projects one of the owner's runners is shared with. Only a
 * runner recent enough to keep minddy's tools away from its teammates'
 * conversations is shared; every project added must be one the owner can
 * write in. One already shared where they no longer can is dropped rather
 * than refused: the page sends the whole list back.
 */
export async function setCodeDeviceShares(ownerId: string, deviceId: string,
  projectIds: readonly string[]): Promise<SetCodeDeviceSharesResult> {
  const client = service();
  const { data: device, error } = await client.from("code_devices").select("kind, version")
    .eq("user_id", ownerId).eq("id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  if (!device) return { ok: false, status: 404, reason: "not_found" };
  const asked = [...new Set(projectIds.map((id) => id.toLowerCase()))];
  const row = device as { kind: string; version: string | null };
  if (asked.length > 0 && !canShareCodeMachine({ kind: row.kind === "runner" ? "runner" : "desktop", version: row.version })) {
    return { ok: false, status: 409, reason: "unsupported" };
  }
  const { data: current, error: readError } = await client.from("code_device_shares")
    .select("project_id").eq("user_id", ownerId).eq("device_id", deviceId);
  if (readError) throw new Error("Unable to read the machine's shares");
  const held = ((current ?? []) as Array<{ project_id: string }>).map((row) => row.project_id);
  const writable = await writableProjectIds(ownerId, asked);
  if (asked.some((id) => !writable.has(id) && !held.includes(id))) return { ok: false, status: 403, reason: "project" };
  const wanted = asked.filter((id) => writable.has(id));
  const dropped = held.filter((projectId) => !wanted.includes(projectId));
  if (dropped.length > 0) {
    const { error: deleteError } = await client.from("code_device_shares").delete()
      .eq("user_id", ownerId).eq("device_id", deviceId).in("project_id", dropped);
    if (deleteError) throw new Error("Unable to update the machine's shares");
    await Promise.all(dropped.map((projectId) =>
      interruptGuestCodeSessions(projectId, { machine: { ownerId, deviceId } })));
  }
  if (wanted.length > 0) {
    await markCodeDeviceShared(ownerId, deviceId);
    const { error: insertError } = await client.from("code_device_shares").upsert(
      wanted.map((projectId) => ({ user_id: ownerId, device_id: deviceId, project_id: projectId })),
      { onConflict: "user_id,device_id,project_id", ignoreDuplicates: true },
    );
    if (insertError) throw new Error("Unable to update the machine's shares");
  }
  return { ok: true, projectIds: wanted };
}

/**
 * Before a project is shared: the machine's token stops giving its owner's
 * whole access for good, and the access it already handed out ends. In this
 * order, so that a token asked for meanwhile is either revoked here or issued
 * limited; and each time, so that a revocation that failed is made up for.
 */
async function markCodeDeviceShared(ownerId: string, deviceId: string): Promise<void> {
  const { error } = await service().from("code_runner_credentials")
    .update({ shared_at: new Date().toISOString() })
    .eq("user_id", ownerId).eq("device_id", deviceId).is("shared_at", null);
  if (error) throw new Error("Unable to limit the machine's access");
  await revokeCodeAgentGrants(ownerId, deviceId, { accountWide: true });
}

/** The machine is or was shared with someone since it was paired. */
export async function wasCodeDeviceShared(ownerId: string, deviceId: string): Promise<boolean> {
  const { data, error } = await service().from("code_runner_credentials").select("id")
    .eq("user_id", ownerId).eq("device_id", deviceId).not("shared_at", "is", null).limit(1);
  if (error) throw new Error("Unable to read the machine's shares");
  return (data?.length ?? 0) > 0;
}

/**
 * Stops the conversations alive in a project on someone else's machine, once
 * what allowed them ended: the machine is no longer shared there (`machine`),
 * or a member lost their access (`memberId`: their conversations on the
 * others' machines, and the others' on theirs). One with no turn running may
 * have left a command in the background, which keeps its heartbeat going
 * (MIN-1335): it is told to stop too, and the machine then closes its CLI,
 * with what it started. The machine starts no other turn: it asks whether it
 * may before each one. Best effort: the access is already gone, and the
 * answer to the next heartbeat closes a conversation that is not stopped here.
 */
export async function interruptGuestCodeSessions(projectId: string,
  scope: { machine: { ownerId: string; deviceId: string } } | { memberId: string }): Promise<void> {
  try {
    const heardSince = new Date(Date.now() - CODE_AGENT_FRESH_MS).toISOString();
    const query = service().from("code_sessions").select("id, user_id, device_id, device_user_id")
      .eq("project_id", projectId).is("archived_at", null)
      .or(`status.in.(running,waiting_input),heartbeat_at.gte.${heardSince}`);
    const { data, error } = await ("machine" in scope
      ? query.eq("device_user_id", scope.machine.ownerId).eq("device_id", scope.machine.deviceId)
      : query.or(`user_id.eq.${scope.memberId},device_user_id.eq.${scope.memberId}`));
    if (error) throw new Error("Unable to read the live conversations");
    const guests = ((data ?? []) as Array<{ id: string; user_id: string; device_id: string; device_user_id: string }>)
      .filter((row) => row.user_id !== row.device_user_id);
    if (guests.length === 0) return;
    const commands = await Promise.all(guests.map(async (row) => {
      const id = randomUUID();
      return {
        id, session_id: row.id, user_id: row.device_user_id, sender_id: row.user_id, device_id: row.device_id,
        kind: "interrupt", payload: await encodeCodeCommandPayload(id, { kind: "project", id: projectId }, {}),
      };
    }));
    const { error: insertError } = await service().from("code_session_commands").insert(commands);
    if (insertError) throw new Error("Unable to store the stops");
  } catch {
    console.error("[code-sessions] guest_interrupt_failed");
  }
}

/** Keeps the shares whose owner can still write in the project. */
async function liveShares(rows: readonly CodeDeviceShareRow[]): Promise<CodeDeviceShareRow[]> {
  const byOwner = new Map<string, CodeDeviceShareRow[]>();
  for (const row of rows) {
    const held = byOwner.get(row.user_id);
    if (held) held.push(row);
    else byOwner.set(row.user_id, [row]);
  }
  const kept = await Promise.all([...byOwner].map(async ([ownerId, owned]) => {
    const writable = await writableProjectIds(ownerId, [...new Set(owned.map((row) => row.project_id))]);
    return owned.filter((row) => writable.has(row.project_id));
  }));
  return kept.flat();
}

export interface SharedCodeDevice {
  ownerId: string;
  deviceId: string;
  /** The caller's projects it serves. */
  projectIds: string[];
}

/** The machines other people shared with projects the caller can write in. */
export async function sharedCodeDevicesFor(actorId: string): Promise<SharedCodeDevice[]> {
  const projectIds = await listWritableProjectIds(actorId);
  if (projectIds.length === 0) return [];
  const { data, error } = await service().from("code_device_shares")
    .select("user_id, device_id, project_id").in("project_id", projectIds).limit(1_000);
  if (error) throw new Error("Unable to read the shared machines");
  const others = ((data ?? []) as CodeDeviceShareRow[]).filter((row) => row.user_id !== actorId);
  const machines = new Map<string, SharedCodeDevice>();
  for (const row of await liveShares(others)) {
    const key = `${row.user_id}:${row.device_id}`;
    const held = machines.get(key);
    if (held) held.projectIds.push(row.project_id);
    else machines.set(key, { ownerId: row.user_id, deviceId: row.device_id, projectIds: [row.project_id] });
  }
  return [...machines.values()];
}

/**
 * Whose machine a new conversation of `actorId` in `projectId` runs on: the
 * caller's own when they have a machine with that id, else the owner of a
 * runner shared with that project, else the caller (as before sharing: a
 * machine that has not reported itself yet).
 */
export async function codeMachineOwnerFor(actorId: string, projectId: string, deviceId: string): Promise<string> {
  const client = service();
  const id = deviceId.toLowerCase();
  const { data: own, error } = await client.from("code_devices").select("id")
    .eq("user_id", actorId).eq("id", id).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  if (own) return actorId;
  const { data: shares, error: shareError } = await client.from("code_device_shares")
    .select("user_id, device_id, project_id").eq("device_id", id).eq("project_id", projectId);
  if (shareError) throw new Error("Unable to read the shared machines");
  // Only a teammate who can still write in the project serves it.
  const others = ((shares ?? []) as CodeDeviceShareRow[]).filter((row) => row.user_id !== actorId);
  const [share] = await liveShares(others);
  return share?.user_id ?? actorId;
}

/** The owner shares this machine with the project now, and can still write in it. */
export async function isCodeDeviceShared(ownerId: string, deviceId: string, projectId: string): Promise<boolean> {
  const { data, error } = await service().from("code_device_shares")
    .select("user_id, device_id, project_id")
    .eq("user_id", ownerId).eq("device_id", deviceId).eq("project_id", projectId);
  if (error) throw new Error("Unable to read the shared machines");
  return (await liveShares((data ?? []) as CodeDeviceShareRow[])).length > 0;
}

/**
 * Whether a teammate may run this agent on someone else's machine (MIN-1281):
 * a CLI with its own sign-in, never an account its owner added, or an agent
 * they added by its command and shared. OpenCode cannot leave the owner's MCP
 * servers out.
 */
export async function mayGuestRunAgent(ownerId: string, deviceId: string, agent: { cli: string; accountId: string | null },
  actorId: string): Promise<boolean> {
  const { cli, accountId } = agent;
  if (cli !== "acp") return cli !== "opencode" && accountId === null;
  if (accountId === null) return false;
  const { data, error } = await service().from("code_devices").select("cli_accounts")
    .eq("user_id", ownerId).eq("id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  const stored = (data as { cli_accounts: string | null } | null)?.cli_accounts;
  const accounts = stored ? await decodeCodeAccounts(deviceId, ownerId, stored, actorId).catch(() => undefined) : undefined;
  return sharedAddedAgents(accounts).some(({ id }) => id === accountId);
}

/**
 * Whether a session may still run a turn on its machine: its starter can
 * write in the project and, on someone else's runner, the runner is still
 * shared with it. One without a project (MIN-1308) runs on its starter's own
 * machine, and nobody else's.
 */
export async function mayCodeSessionRun(row: { user_id: string; device_id: string; device_user_id: string | null; project_id: string | null }):
  Promise<boolean> {
  const machineOwner = row.device_user_id ?? row.user_id;
  if (!row.project_id) return machineOwner === row.user_id;
  const [access, shared] = await Promise.all([
    getProjectAccess(row.user_id, row.project_id),
    machineOwner === row.user_id ? true : isCodeDeviceShared(machineOwner, row.device_id, row.project_id),
  ]);
  return access?.canWrite === true && shared;
}

/** Display names and avatars of machine owners, by id. */
export async function codeMachineOwners(ids: readonly string[]): Promise<Map<string, CodeSessionOwner>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const client = service();
  const [users, avatars] = await Promise.all([fetchAuthUsersById(client, unique), fetchAvatarSeeds(client, unique)]);
  return new Map(unique.map((id) => [id, {
    id,
    name: displayName(toNamed(users.get(id)), "User"),
    avatarSeed: avatars.get(id) ?? null,
  }]));
}
