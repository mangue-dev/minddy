import "server-only";

import { randomUUID } from "node:crypto";

import { isCodeAgentCli, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { codeCommandInputSchema, type CodeMachinePatch } from "@/lib/code-agent/remote-schemas";
import {
  CODE_COMMAND_TTL_MS, CODE_DEVICE_FRESH_MS, CODE_MACHINE_PLATFORMS, isCodeCommandFailure, isCodeMachineIcon,
  type CodeCommandInput, type CodeCommandResult, type CodeCommandState, type CodeCommandStatus,
  type CodeDevice, type CodeHeartbeat, type CodeMachineCommand, type CodeMachineKind, type CodeMachinePlatform,
} from "@/lib/code-agent/remote";
import type { CodeCliUsage } from "@/lib/code-agent/usage";
import { getServiceClient } from "@/lib/supabase-service";
import {
  decodeCodeCommandPayload, decodeCodeMachineName, decodeCodeRepoFolders, encodeCodeCommandPayload, encodeCodeMachineName,
  encodeCodeRepoFolders,
} from "./code-session-content";
import type { CodeSessionRow } from "./repository";

/**
 * Driving a code agent session from another device of its owner (MIN-1200),
 * on the service client: the routes check who calls.
 *
 * A machine (a desktop installation, or a runner since MIN-1212) reports
 * itself online with a heartbeat, and stays listed once offline until its
 * owner removes it. A command is addressed to the machine that runs its
 * session, only while that machine is online, and only that machine of the
 * same account claims it. A command nobody took in `CODE_COMMAND_TTL_MS` is
 * never run.
 */

const service = () => getServiceClient();

const since = (ms: number) => new Date(Date.now() - ms).toISOString();

const DEVICE_COLUMNS = "id, user_id, kind, platform, name, icon, version, clis, capabilities, usage, repo_projects, repo_folders, clones, seen_at, offline_at";

interface DeviceRow {
  id: string;
  user_id: string;
  kind: string;
  platform: string | null;
  name: string | null;
  icon: string | null;
  version: string | null;
  clis: string[];
  capabilities: Record<string, unknown> | null;
  usage: Record<string, unknown> | null;
  repo_projects: string[] | null;
  repo_folders: string | null;
  clones: boolean;
  seen_at: string;
  offline_at: string | null;
}

async function toDevice(row: DeviceRow, actorId: string): Promise<CodeDevice> {
  const clis = row.clis.filter(isCodeAgentCli);
  const capabilities: CodeDevice["capabilities"] = {};
  for (const [cli, declared] of Object.entries(row.capabilities ?? {})) {
    // Stored from a validated heartbeat; a CLI no longer ready is left out.
    if (isCodeAgentCli(cli) && clis.includes(cli)) capabilities[cli] = declared as CodeDevice["capabilities"][CodeAgentCli];
  }
  const usage: CodeDevice["usage"] = {};
  for (const [cli, read] of Object.entries(row.usage ?? {})) {
    if (isCodeAgentCli(cli) && clis.includes(cli)) usage[cli] = read as CodeCliUsage;
  }
  let name: string | null = null;
  try {
    name = await decodeCodeMachineName("code_devices", row.id, row.user_id, row.name, actorId);
  } catch {
    // A name that no longer opens shows the default one.
  }
  const repoProjects = row.repo_projects ?? [];
  const repoFolders: Record<string, string> = {};
  try {
    const folders = await decodeCodeRepoFolders(row.id, row.user_id, row.repo_folders, actorId);
    // Only the folders still linked: a name outlives its link until the next heartbeat.
    for (const projectId of repoProjects) if (folders[projectId]) repoFolders[projectId] = folders[projectId];
  } catch {
    // Folder names that no longer open are not shown.
  }
  return {
    id: row.id,
    kind: row.kind === "runner" ? "runner" : "desktop",
    platform: (CODE_MACHINE_PLATFORMS as readonly string[]).includes(row.platform ?? "") ? row.platform as CodeMachinePlatform : null,
    name,
    icon: isCodeMachineIcon(row.icon) ? row.icon : null,
    version: row.version,
    clis,
    capabilities,
    usage,
    repoProjects,
    repoFolders,
    clones: row.clones,
    seenAt: row.seen_at,
    offlineAt: row.offline_at,
  };
}

/**
 * Records that the caller's machine is online, with what its CLIs declare.
 * `kind` comes from how the caller proved who it is, never from the body: a
 * window's session is a desktop installation, a machine token a runner.
 */
export async function heartbeatCodeDevice(userId: string, deviceId: string, input: CodeHeartbeat,
  kind: CodeMachineKind = "desktop"): Promise<void> {
  const repoFolders = input.repoFolders ? Object.fromEntries(
    Object.entries(input.repoFolders).map(([projectId, name]) => [projectId.toLowerCase(), name]),
  ) : null;
  const { error } = await service().from("code_devices").upsert({
    id: deviceId,
    user_id: userId,
    kind,
    clis: [...new Set(input.clis)],
    seen_at: new Date().toISOString(),
    offline_at: null,
    ...(input.capabilities ? { capabilities: input.capabilities } : {}),
    ...(input.platform ? { platform: input.platform } : {}),
    ...(input.version ? { version: input.version } : {}),
    ...(input.usage ? { usage: input.usage } : {}),
    ...(input.repoProjects ? { repo_projects: [...new Set(input.repoProjects.map((id) => id.toLowerCase()))] } : {}),
    ...(repoFolders ? { repo_folders: await encodeCodeRepoFolders(deviceId, userId, repoFolders) } : {}),
    ...(input.clones === undefined ? {} : { clones: input.clones }),
  }, { onConflict: "user_id,id" });
  if (error) throw new Error("Unable to record the code device");
}

/**
 * The desktop app closed: the machine is offline at once rather than after
 * its silence, and stays listed.
 */
export async function leaveCodeDevice(userId: string, deviceId: string): Promise<void> {
  const { error } = await service().from("code_devices").update({ offline_at: new Date().toISOString() })
    .eq("user_id", userId).eq("id", deviceId);
  if (error) throw new Error("Unable to mark the code device offline");
}

/**
 * Removes one of the caller's machines: its row, and for a runner its
 * machine tokens, revoked at once. False when the caller has no such machine.
 */
export async function removeCodeDevice(userId: string, deviceId: string): Promise<boolean> {
  const client = service();
  const now = new Date().toISOString();
  const { error: revokeError } = await client.from("code_runner_credentials").update({ revoked_at: now })
    .eq("user_id", userId).eq("device_id", deviceId).is("revoked_at", null);
  if (revokeError) throw new Error("Unable to revoke the machine's tokens");
  const { data, error } = await client.from("code_devices").delete()
    .eq("user_id", userId).eq("id", deviceId).select("id");
  if (error) throw new Error("Unable to remove the code device");
  return (data?.length ?? 0) > 0;
}

/** Renames one of the caller's machines or changes its icon. Null when the caller has no such machine. */
export async function updateCodeDevice(userId: string, deviceId: string, patch: CodeMachinePatch): Promise<CodeDevice | null> {
  const change: Record<string, unknown> = {};
  if (patch.name !== undefined) change.name = await encodeCodeMachineName("code_devices", deviceId, userId, patch.name);
  if (patch.icon !== undefined) change.icon = patch.icon;
  const { data, error } = await service().from("code_devices").update(change)
    .eq("user_id", userId).eq("id", deviceId).select(DEVICE_COLUMNS).maybeSingle();
  if (error) throw new Error("Unable to update the code device");
  return data ? toDevice(data as DeviceRow, userId) : null;
}

/** Every machine of the caller, online or not, the most recently seen first. */
export async function listCodeDevices(userId: string): Promise<CodeDevice[]> {
  const { data, error } = await service().from("code_devices")
    .select(DEVICE_COLUMNS)
    .eq("user_id", userId)
    .order("seen_at", { ascending: false }).limit(50);
  if (error) throw new Error("Unable to list the code devices");
  return Promise.all(((data ?? []) as DeviceRow[]).map((row) => toDevice(row, userId)));
}

/** One machine of the caller, or null. */
export async function readCodeDevice(userId: string, deviceId: string): Promise<CodeDevice | null> {
  const { data, error } = await service().from("code_devices").select(DEVICE_COLUMNS)
    .eq("user_id", userId).eq("id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  return data ? toDevice(data as DeviceRow, userId) : null;
}

/** The machine is the caller's and online now. */
export async function deviceOnline(userId: string, deviceId: string): Promise<boolean> {
  const { data, error } = await service().from("code_devices").select("id")
    .eq("user_id", userId).eq("id", deviceId).is("offline_at", null)
    .gte("seen_at", since(CODE_DEVICE_FRESH_MS)).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  return data !== null;
}

export type CreateCodeCommandResult =
  | { ok: true; command: CodeCommandState }
  | { ok: false; status: 400 | 409; reason: "attachment" | "device_offline" };

/**
 * Addresses a command to the installation that runs `session`, which must be
 * online. The caller is the session's owner (`authorizeCodeSession` with
 * "write"). The files of a message must be in the owner's own chat storage.
 */
export async function createCodeCommand(session: Pick<CodeSessionRow, "id" | "user_id" | "device_id" | "project_id">,
  input: CodeCommandInput): Promise<CreateCodeCommandResult> {
  if ((input.kind === "send" || input.kind === "start") &&
    input.attachments?.some((file) => !file.storage_path.startsWith(`chat/${session.user_id}/`))) {
    return { ok: false, status: 400, reason: "attachment" };
  }
  if (!(await deviceOnline(session.user_id, session.device_id))) {
    return { ok: false, status: 409, reason: "device_offline" };
  }
  const id = randomUUID();
  const { kind, ...payload } = input;
  const { error } = await service().from("code_session_commands").insert({
    id,
    session_id: session.id,
    user_id: session.user_id,
    device_id: session.device_id,
    kind,
    payload: await encodeCodeCommandPayload(id, session.project_id, payload),
  });
  if (error) throw new Error("Unable to store the code command");
  return { ok: true, command: { id, status: "pending", reason: null } };
}

/**
 * Asks one of the caller's runners to install its latest version (MIN-1212).
 * The runner waits for its conversations to end first. Only a runner online
 * now takes one.
 */
export async function createCodeUpdateCommand(userId: string, deviceId: string): Promise<CreateCodeCommandResult> {
  const device = await readCodeDevice(userId, deviceId);
  if (!device || device.kind !== "runner" || !(await deviceOnline(userId, deviceId))) {
    return { ok: false, status: 409, reason: "device_offline" };
  }
  const id = randomUUID();
  const { error } = await service().from("code_session_commands").insert({
    id, session_id: null, user_id: userId, device_id: deviceId, kind: "update", payload: "{}",
  });
  if (error) throw new Error("Unable to store the code command");
  return { ok: true, command: { id, status: "pending", reason: null } };
}

interface CommandRow {
  id: string;
  session_id: string | null;
  kind: string;
  payload: string;
  created_at: string;
}

/**
 * Takes the commands waiting for the caller's installation, oldest first.
 * Each one is taken once: a second claim, from another window or a retry,
 * does not see it again. One whose session is gone, or that no longer reads,
 * is reported failed rather than returned.
 */
export async function claimCodeCommands(userId: string, deviceId: string): Promise<CodeMachineCommand[]> {
  const client = service();
  const now = new Date().toISOString();
  const { data, error } = await client.from("code_session_commands")
    .update({ status: "taken", taken_at: now })
    .eq("user_id", userId).eq("device_id", deviceId).eq("status", "pending")
    .gte("created_at", since(CODE_COMMAND_TTL_MS))
    .select("id, session_id, kind, payload, created_at");
  if (error) throw new Error("Unable to claim the code commands");
  const rows = ((data ?? []) as CommandRow[]).sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (rows.length === 0) return [];

  const sessionIds = [...new Set(rows.flatMap((row) => row.session_id ? [row.session_id] : []))];
  const { data: sessions, error: sessionError } = sessionIds.length === 0 ? { data: [], error: null } : await client.from("code_sessions")
    .select("id, project_id").in("id", sessionIds)
    .eq("user_id", userId).eq("device_id", deviceId).is("archived_at", null);
  if (sessionError) throw new Error("Unable to read the commands' sessions");
  const projects = new Map(((sessions ?? []) as Array<{ id: string; project_id: string }>)
    .map((session) => [session.id, session.project_id]));

  const commands: CodeMachineCommand[] = [];
  const unreadable: string[] = [];
  for (const row of rows) {
    if (row.kind === "update" && row.session_id === null) {
      commands.push({ kind: "update", id: row.id, sessionId: null, createdAt: row.created_at });
      continue;
    }
    const projectId = row.session_id ? projects.get(row.session_id) : undefined;
    const parsed = projectId ? codeCommandInputSchema.safeParse({
      ...(await decodeCodeCommandPayload(row.id, projectId, row.payload, userId) as object), kind: row.kind,
    }) : null;
    if (parsed?.success && row.session_id) {
      commands.push({ ...parsed.data, id: row.id, sessionId: row.session_id, createdAt: row.created_at });
    }
    else unreadable.push(row.id);
  }
  if (unreadable.length > 0) {
    await client.from("code_session_commands")
      .update({ status: "failed", reason: "failed", finished_at: now }).in("id", unreadable);
  }
  return commands;
}

/** Where one of the caller's commands stands. Null when it is not theirs. */
export async function readCodeCommand(userId: string, commandId: string): Promise<CodeCommandState | null> {
  const { data, error } = await service().from("code_session_commands")
    .select("id, status, reason, created_at").eq("id", commandId).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Unable to read the code command");
  if (!data) return null;
  const row = data as { id: string; status: CodeCommandStatus; reason: string | null; created_at: string };
  // Nobody took it in time: the computer is offline, and it never will be run.
  if (row.status === "pending" && Date.parse(row.created_at) < Date.now() - CODE_COMMAND_TTL_MS) {
    return { id: row.id, status: "failed", reason: "device_offline" };
  }
  return { id: row.id, status: row.status, reason: isCodeCommandFailure(row.reason) ? row.reason : null };
}

/**
 * Records how a command the caller's machine took ended. False when it holds
 * no such command; with `deviceId`, only one addressed to that machine.
 */
export async function finishCodeCommand(userId: string, commandId: string, result: CodeCommandResult,
  deviceId: string | null = null): Promise<boolean> {
  let query = service().from("code_session_commands")
    .update({
      status: result.status,
      reason: result.status === "failed" ? result.reason : null,
      finished_at: new Date().toISOString(),
    })
    .eq("id", commandId).eq("user_id", userId).eq("status", "taken");
  // A runner reports the commands addressed to its own machine only.
  if (deviceId) query = query.eq("device_id", deviceId);
  const { data, error } = await query.select("id");
  if (error) throw new Error("Unable to finish the code command");
  return (data?.length ?? 0) > 0;
}
