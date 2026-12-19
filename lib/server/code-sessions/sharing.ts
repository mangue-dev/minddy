import "server-only";

import { canShareCodeMachine } from "@/lib/code-agent/remote";
import type { CodeSessionOwner } from "@/lib/code-agent/sessions";
import { displayName } from "@/lib/display-name";
import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import { fetchAvatarSeeds } from "@/lib/server/avatar-seeds";
import { accessibleProjectIds, listWritableProjectIds, writableProjectIds } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Runners shared with the team of chosen projects (MIN-1215), on the service
 * client: the routes check who calls.
 *
 * Its owner shares a runner with projects they can write in; none until they
 * do. A member who can write in one of them may start conversations there on
 * that runner and drive them. The owner must still be a member of the
 * project for the share to count: leaving it ends their machine's use there
 * without a write.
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
 * conversations is shared; every project must be one the owner can write in.
 */
export async function setCodeDeviceShares(ownerId: string, deviceId: string,
  projectIds: readonly string[]): Promise<SetCodeDeviceSharesResult> {
  const client = service();
  const { data: device, error } = await client.from("code_devices").select("kind, version")
    .eq("user_id", ownerId).eq("id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  if (!device) return { ok: false, status: 404, reason: "not_found" };
  const wanted = [...new Set(projectIds.map((id) => id.toLowerCase()))];
  const row = device as { kind: string; version: string | null };
  if (wanted.length > 0 && !canShareCodeMachine({ kind: row.kind === "runner" ? "runner" : "desktop", version: row.version })) {
    return { ok: false, status: 409, reason: "unsupported" };
  }
  const writable = await writableProjectIds(ownerId, wanted);
  if (wanted.some((id) => !writable.has(id))) return { ok: false, status: 403, reason: "project" };

  const { data: current, error: readError } = await client.from("code_device_shares")
    .select("project_id").eq("user_id", ownerId).eq("device_id", deviceId);
  if (readError) throw new Error("Unable to read the machine's shares");
  const dropped = ((current ?? []) as Array<{ project_id: string }>)
    .map((row) => row.project_id).filter((projectId) => !wanted.includes(projectId));
  if (dropped.length > 0) {
    const { error: deleteError } = await client.from("code_device_shares").delete()
      .eq("user_id", ownerId).eq("device_id", deviceId).in("project_id", dropped);
    if (deleteError) throw new Error("Unable to update the machine's shares");
  }
  if (wanted.length > 0) {
    const { error: insertError } = await client.from("code_device_shares").upsert(
      wanted.map((projectId) => ({ user_id: ownerId, device_id: deviceId, project_id: projectId })),
      { onConflict: "user_id,device_id,project_id", ignoreDuplicates: true },
    );
    if (insertError) throw new Error("Unable to update the machine's shares");
  }
  return { ok: true, projectIds: wanted };
}

/** Keeps the shares whose owner can still read the project. */
async function liveShares(rows: readonly CodeDeviceShareRow[]): Promise<CodeDeviceShareRow[]> {
  const byOwner = new Map<string, CodeDeviceShareRow[]>();
  for (const row of rows) {
    const held = byOwner.get(row.user_id);
    if (held) held.push(row);
    else byOwner.set(row.user_id, [row]);
  }
  const kept = await Promise.all([...byOwner].map(async ([ownerId, owned]) => {
    const readable = await accessibleProjectIds(ownerId, [...new Set(owned.map((row) => row.project_id))]);
    return owned.filter((row) => readable.has(row.project_id));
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
  // Only a teammate who is still a member of the project serves it.
  const others = ((shares ?? []) as CodeDeviceShareRow[]).filter((row) => row.user_id !== actorId);
  const [share] = await liveShares(others);
  return share?.user_id ?? actorId;
}

/** The owner shares this machine with the project now, and can still read it. */
export async function isCodeDeviceShared(ownerId: string, deviceId: string, projectId: string): Promise<boolean> {
  const { data, error } = await service().from("code_device_shares")
    .select("user_id, device_id, project_id")
    .eq("user_id", ownerId).eq("device_id", deviceId).eq("project_id", projectId);
  if (error) throw new Error("Unable to read the shared machines");
  return (await liveShares((data ?? []) as CodeDeviceShareRow[])).length > 0;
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
