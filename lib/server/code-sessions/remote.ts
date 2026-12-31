import "server-only";

import { randomUUID } from "node:crypto";

import { declaredCodeCapabilities, isAgentForMembers, isSharedOnRequest, sharedAddedAgents, type CodeReadyAccounts } from "@/lib/code-agent/accounts";
import { isCodeAgentCli, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { codeCommandInputSchema, type CodeMachinePatch } from "@/lib/code-agent/remote-schemas";
import {
  CODE_COMMAND_TTL_MS, CODE_DEVICE_FRESH_MS, CODE_DEVICE_SILENCE_MS, CODE_MACHINE_PLATFORMS, canRunCodeRoutine, canRunCodeSideChat, canRunCodeWithoutFolder, canShareCodeMachine, isCodeCommandFailure, isCodeMachineIcon,
  type CodeCommandInput, type CodeCommandResult, type CodeCommandState, type CodeCommandStatus,
  type CodeDevice, type CodeHeartbeat, type CodeMachineCommand, type CodeMachineKind, type CodeMachinePlatform,
} from "@/lib/code-agent/remote";
import { revokeCodeAgentGrants } from "@/lib/server/oauth/code-agent";
import { getServiceClient } from "@/lib/supabase-service";
import {
  codeSessionScope, decodeCodeAccounts, decodeCodeCommandPayload, decodeCodeMachineName, decodeCodeRepoFolders, encodeCodeAccounts, encodeCodeCommandPayload, encodeCodeMachineName,
  encodeCodeRepoFolders, type CodeRepoFolders,
} from "./code-session-content";
import type { CodeSessionRow } from "./repository";
import {
  codeMachineOwners, isCodeDeviceShared, mayCodeSessionRun, mayGuestRunAgent, readOwnCodeDeviceShares, sharedCodeDevicesFor,
} from "./sharing";

/**
 * Driving a code agent session from another device of its owner (MIN-1200),
 * on the service client: the routes check who calls.
 *
 * A machine (a desktop installation, or a runner since MIN-1212) reports
 * itself online with a heartbeat, and stays listed once offline until its
 * owner removes it. A command is addressed to the machine that runs its
 * session, only while that machine is online, and only that machine of its
 * owner's account claims it. The session's owner sends it: on a runner
 * shared with the project (MIN-1215), that is a teammate of the machine's
 * owner, while the share holds. A command nobody took in
 * `CODE_COMMAND_TTL_MS` is never run.
 */

const service = () => getServiceClient();

const since = (ms: number) => new Date(Date.now() - ms).toISOString();

const DEVICE_COLUMNS = "id, user_id, kind, platform, name, icon, version, clis, cli_accounts, capabilities, repo_projects, repo_folders, clones, seen_at, offline_at";

interface DeviceRow {
  id: string;
  user_id: string;
  kind: string;
  platform: string | null;
  name: string | null;
  icon: string | null;
  version: string | null;
  clis: string[];
  /** Null from a machine that takes one account per CLI. */
  cli_accounts: string | null;
  capabilities: Record<string, unknown> | null;
  repo_projects: string[] | null;
  repo_folders: string | null;
  clones: boolean;
  seen_at: string;
  offline_at: string | null;
}

async function toDevice(row: DeviceRow, actorId: string, sharedProjectIds: string[] = []): Promise<CodeDevice> {
  const clis = row.clis.filter(isCodeAgentCli);
  const capabilities: CodeDevice["capabilities"] = {};
  for (const [cli, declared] of Object.entries(row.capabilities ?? {})) {
    // Stored from a validated heartbeat; a CLI no longer ready is left out.
    if (isCodeAgentCli(cli) && clis.includes(cli)) capabilities[cli] = declared as CodeDevice["capabilities"][CodeAgentCli];
  }
  let name: string | null = null;
  try {
    name = await decodeCodeMachineName("code_devices", row.id, row.user_id, row.name, actorId);
  } catch {
    // A name that no longer opens shows the default one.
  }
  const repoProjects = row.repo_projects ?? [];
  const folders = await readRepoFolders(row, repoProjects, actorId);
  const accounts = await readAccounts(row, actorId);
  return {
    id: row.id,
    kind: row.kind === "runner" ? "runner" : "desktop",
    platform: (CODE_MACHINE_PLATFORMS as readonly string[]).includes(row.platform ?? "") ? row.platform as CodeMachinePlatform : null,
    name,
    icon: isCodeMachineIcon(row.icon) ? row.icon : null,
    version: row.version,
    clis,
    ...(accounts ? { accounts } : {}),
    capabilities,
    repoProjects,
    repoFolders: folders.names,
    repoPaths: folders.paths,
    clones: row.clones,
    seenAt: row.seen_at,
    offlineAt: row.offline_at,
    owner: null,
    sharedProjectIds,
  };
}

/** The accounts ready on a machine; undefined when it takes one per CLI, or when they no longer open. */
async function readAccounts(row: DeviceRow, actorId: string): Promise<CodeReadyAccounts | undefined> {
  if (!row.cli_accounts) return undefined;
  try {
    return await decodeCodeAccounts(row.id, row.user_id, row.cli_accounts, actorId);
  } catch {
    return undefined;
  }
}

/** The folders of `projectIds` on a machine. Those that no longer open are not shown. */
async function readRepoFolders(row: DeviceRow, projectIds: readonly string[], actorId: string): Promise<CodeRepoFolders> {
  try {
    const { names, paths } = await decodeCodeRepoFolders(row.id, row.user_id, row.repo_folders, actorId);
    // Only the folders still linked: a name outlives its link until the next heartbeat.
    const linked = (folders: Record<string, string>) => Object.fromEntries(
      projectIds.flatMap((projectId) => folders[projectId] ? [[projectId, folders[projectId]]] : []),
    );
    return { names: linked(names), paths: linked(paths) };
  } catch {
    return { names: {}, paths: {} };
  }
}

/**
 * Someone else's runner as a teammate sees it (MIN-1215): what it can run,
 * whether it is online, and where the folders of the projects it serves them
 * in are (MIN-1234). Its name, its other folders and the accounts its owner added
 * (MIN-1280) stay its owner's: a CLI only those are signed in to is not ready
 * for a teammate. Of the agents that speak ACP (MIN-1281), only those its owner
 * shared show, an added one by its name. OpenCode cannot leave the owner's MCP
 * servers out, and refuses a teammate's conversation.
 */
async function toSharedDevice(row: DeviceRow, owner: NonNullable<CodeDevice["owner"]>, projectIds: string[],
  actorId: string): Promise<CodeDevice> {
  const repoProjects = (row.repo_projects ?? []).filter((projectId) => projectIds.includes(projectId));
  const accounts = await readAccounts(row, actorId);
  const added = sharedAddedAgents(accounts);
  const clis = row.clis.filter(isCodeAgentCli).filter((cli) => {
    if (cli === "acp") return added.length > 0;
    return isAgentForMembers(accounts, cli, null) && (isSharedOnRequest(cli) || (accounts?.[cli]?.some(({ id }) => id === null) ?? true));
  });
  const capabilities: CodeDevice["capabilities"] = {};
  for (const [cli, declared] of Object.entries(row.capabilities ?? {})) {
    if (isCodeAgentCli(cli) && clis.includes(cli)) capabilities[cli] = declared as CodeDevice["capabilities"][CodeAgentCli];
  }
  // Declared for the owner's first added agent, which may not be the first they see.
  const acp = declaredCodeCapabilities({ capabilities, accounts }, "acp", added[0]?.id ?? null);
  if (acp) capabilities.acp = acp;
  return {
    id: row.id,
    kind: "runner",
    platform: (CODE_MACHINE_PLATFORMS as readonly string[]).includes(row.platform ?? "") ? row.platform as CodeMachinePlatform : null,
    name: null,
    icon: isCodeMachineIcon(row.icon) ? row.icon : null,
    version: row.version,
    clis,
    ...(added.length > 0 ? { accounts: { acp: added } } : {}),
    capabilities,
    repoProjects,
    repoFolders: {},
    repoPaths: (await readRepoFolders(row, repoProjects, actorId)).paths,
    clones: row.clones,
    seenAt: row.seen_at,
    offlineAt: row.offline_at,
    owner,
    sharedProjectIds: projectIds,
  };
}

/**
 * Records that the caller's machine is online, with what its CLIs declare.
 * `kind` comes from how the caller proved who it is, never from the body: a
 * window's session is a desktop installation, a machine token a runner.
 * True when the machine is back: it was unknown, offline or silent before.
 * Null when it is a new one and the account already has too many.
 */
export async function heartbeatCodeDevice(userId: string, deviceId: string, input: CodeHeartbeat,
  kind: CodeMachineKind = "desktop"): Promise<boolean | null> {
  const { data: before, error: readError } = await service().from("code_devices").select("seen_at, offline_at")
    .eq("user_id", userId).eq("id", deviceId).maybeSingle();
  if (readError) throw new Error("Unable to read the code device");
  const known = before as { seen_at: string; offline_at: string | null } | null;
  if (!known && await tooManyCodeDevices(userId)) return null;
  const byProject = (folders: Record<string, string> = {}) => Object.fromEntries(
    Object.entries(folders).map(([projectId, value]) => [projectId.toLowerCase(), value]),
  );
  const repoFolders = input.repoFolders
    ? { names: byProject(input.repoFolders), paths: byProject(input.repoPaths) }
    : null;
  const { error } = await service().from("code_devices").upsert({
    id: deviceId,
    user_id: userId,
    kind,
    clis: [...new Set(input.clis)],
    seen_at: new Date().toISOString(),
    offline_at: null,
    cli_accounts: input.accounts ? await encodeCodeAccounts(deviceId, userId, input.accounts) : null,
    ...(input.capabilities ? { capabilities: input.capabilities } : {}),
    ...(input.platform ? { platform: input.platform } : {}),
    ...(input.version ? { version: input.version } : {}),
    ...(input.repoProjects ? { repo_projects: [...new Set(input.repoProjects.map((id) => id.toLowerCase()))] } : {}),
    ...(repoFolders ? { repo_folders: await encodeCodeRepoFolders(deviceId, userId, repoFolders) } : {}),
    ...(input.clones === undefined ? {} : { clones: input.clones }),
  }, { onConflict: "user_id,id" });
  if (error) throw new Error("Unable to record the code device");
  return !known || known.offline_at !== null || Date.now() - Date.parse(known.seen_at) > CODE_DEVICE_SILENCE_MS;
}

/** Machines an account keeps at most: far beyond anyone's own, short of a script that makes up ids. */
const CODE_DEVICES_MAX = 100;

export async function tooManyCodeDevices(userId: string): Promise<boolean> {
  const { data, error } = await service().from("code_devices").select("id").eq("user_id", userId).limit(CODE_DEVICES_MAX);
  if (error) throw new Error("Unable to count the code devices");
  return (data?.length ?? 0) >= CODE_DEVICES_MAX;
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
 * Removes one of the caller's machines: its row, for a runner its machine
 * tokens, and the access to minddy its CLIs hold (MIN-1275), all ended at
 * once. False when the caller has no such machine.
 */
export async function removeCodeDevice(userId: string, deviceId: string): Promise<boolean> {
  const client = service();
  const now = new Date().toISOString();
  const { error: revokeError } = await client.from("code_runner_credentials").update({ revoked_at: now })
    .eq("user_id", userId).eq("device_id", deviceId).is("revoked_at", null);
  if (revokeError) throw new Error("Unable to revoke the machine's tokens");
  await revokeCodeAgentGrants(userId, deviceId);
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
  return data ? toDevice(data as DeviceRow, userId, (await readOwnCodeDeviceShares(userId)).get(deviceId) ?? []) : null;
}

/**
 * Every machine of the caller, online or not, the most recently seen first,
 * each with the projects it is shared with; then the runners others shared
 * with the caller's projects (MIN-1215).
 */
export async function listCodeDevices(userId: string): Promise<CodeDevice[]> {
  const [{ data, error }, shares, shared] = await Promise.all([
    service().from("code_devices")
      .select(DEVICE_COLUMNS)
      .eq("user_id", userId)
      .order("seen_at", { ascending: false }).limit(50),
    readOwnCodeDeviceShares(userId),
    sharedCodeDevicesFor(userId),
  ]);
  if (error) throw new Error("Unable to list the code devices");
  const own = await Promise.all(((data ?? []) as DeviceRow[])
    .map((row) => toDevice(row, userId, shares.get(row.id) ?? [])));
  return [...own, ...await listSharedCodeDevices(shared, new Set(own.map((device) => device.id)), userId)];
}

async function listSharedCodeDevices(shared: Awaited<ReturnType<typeof sharedCodeDevicesFor>>,
  ownIds: ReadonlySet<string>, actorId: string): Promise<CodeDevice[]> {
  // A device id names one installation: the caller's own one with that id wins.
  const wanted = shared.filter((machine) => !ownIds.has(machine.deviceId));
  if (wanted.length === 0) return [];
  const { data, error } = await service().from("code_devices").select(DEVICE_COLUMNS)
    .in("id", [...new Set(wanted.map((machine) => machine.deviceId))]).eq("kind", "runner");
  if (error) throw new Error("Unable to list the shared code devices");
  const rows = new Map(((data ?? []) as DeviceRow[]).map((row) => [`${row.user_id}:${row.id}`, row]));
  const owners = await codeMachineOwners(wanted.map((machine) => machine.ownerId));
  const devices = await Promise.all(wanted.flatMap((machine) => {
    const row = rows.get(`${machine.ownerId}:${machine.deviceId}`);
    const owner = owners.get(machine.ownerId);
    return row && owner ? [toSharedDevice(row, owner, machine.projectIds, actorId)] : [];
  }));
  return devices.sort((a, b) => b.seenAt.localeCompare(a.seenAt));
}

/** One machine of the caller, or null. */
export async function readCodeDevice(userId: string, deviceId: string): Promise<CodeDevice | null> {
  const { data, error } = await service().from("code_devices").select(DEVICE_COLUMNS)
    .eq("user_id", userId).eq("id", deviceId).maybeSingle();
  if (error) throw new Error("Unable to read the code device");
  return data ? toDevice(data as DeviceRow, userId, (await readOwnCodeDeviceShares(userId)).get(deviceId) ?? []) : null;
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
  | { ok: false; status: 400 | 409; reason: "attachment" | "device_offline" | "not_shared" | "unsupported" };

/**
 * Addresses a command to the installation that runs `session`, which must be
 * online. The caller is the session's owner (`authorizeCodeSession` with
 * "write"). The files of a message must be in the owner's own chat storage.
 * On someone else's runner (MIN-1215), the runner must still be shared with
 * the session's project, and recent enough to be shared. A machine too old to
 * give a session a folder of its own is never asked to run one without its
 * project's (MIN-1308): it would work in that folder instead. Nor is one too
 * old for side chats asked to start one (MIN-1279), nor one that would leave a
 * routine's agent waiting for an answer (MIN-1362), nor one that would run a
 * session with another account than its own (MIN-1280).
 */
export async function createCodeCommand(
  session: Pick<CodeSessionRow, "id" | "user_id" | "cli" | "device_id" | "device_user_id" | "project_id" | "without_folder" | "side_chat_of"> & Partial<Pick<CodeSessionRow, "routine_id" | "cli_account_id">>,
  input: CodeCommandInput): Promise<CreateCodeCommandResult> {
  if ((input.kind === "send" || input.kind === "start") &&
    input.attachments?.some((file) => !file.storage_path.startsWith(`chat/${session.user_id}/`))) {
    return { ok: false, status: 400, reason: "attachment" };
  }
  const machineOwner = session.device_user_id ?? session.user_id;
  const guest = machineOwner !== session.user_id;
  const startsTurn = input.kind === "send" || input.kind === "start";
  if (guest || ((session.without_folder || session.side_chat_of || session.routine_id || session.cli_account_id) && startsTurn)) {
    const [shared, device] = await Promise.all([
      !guest || (session.project_id !== null && isCodeDeviceShared(machineOwner, session.device_id, session.project_id)),
      service().from("code_devices").select("kind, version, cli_accounts")
        .eq("user_id", machineOwner).eq("id", session.device_id).maybeSingle(),
    ]);
    if (device.error) throw new Error("Unable to read the code device");
    const row = device.data as { kind: string; version: string | null; cli_accounts: string | null } | null;
    if (startsTurn && row && ((session.without_folder && !canRunCodeWithoutFolder(row)) ||
      (session.side_chat_of && !canRunCodeSideChat(row)) || (session.routine_id && !canRunCodeRoutine(row)) || (session.cli_account_id && !row.cli_accounts))) {
      return { ok: false, status: 409, reason: "unsupported" };
    }
    if (guest && startsTurn && !(await mayGuestRunAgent(machineOwner, session.device_id,
      { cli: session.cli, accountId: session.cli_account_id ?? null }, session.user_id))) {
      return { ok: false, status: 409, reason: "not_shared" };
    }
    if (guest && (!shared || !row || !canShareCodeMachine({ kind: row.kind === "runner" ? "runner" : "desktop", version: row.version }))) {
      return { ok: false, status: 409, reason: "not_shared" };
    }
  }
  if (!(await deviceOnline(machineOwner, session.device_id))) {
    return { ok: false, status: 409, reason: "device_offline" };
  }
  const id = randomUUID();
  const { kind, ...payload } = input;
  const { error } = await service().from("code_session_commands").insert({
    id,
    session_id: session.id,
    // The machine's owner claims it; its sender reads how it went.
    user_id: machineOwner,
    sender_id: session.user_id,
    device_id: session.device_id,
    kind,
    payload: await encodeCodeCommandPayload(id, codeSessionScope(session), payload),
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
    id, session_id: null, user_id: userId, sender_id: userId, device_id: deviceId, kind: "update", payload: "{}",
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
 * is reported failed rather than returned, and so is a teammate's message or
 * answer once the runner is no longer shared with them (MIN-1275): only their
 * stops still go through.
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
    .select("id, user_id, project_id, device_id, device_user_id").in("id", sessionIds)
    .eq("device_user_id", userId).eq("device_id", deviceId).is("archived_at", null);
  if (sessionError) {
    // None of them was handed over: the next claim takes them again.
    await client.from("code_session_commands").update({ status: "pending", taken_at: null })
      .in("id", rows.map((row) => row.id)).eq("status", "taken");
    throw new Error("Unable to read the commands' sessions");
  }
  type CommandSession = Pick<CodeSessionRow, "id" | "user_id" | "project_id" | "device_id" | "device_user_id">;
  const held = new Map(((sessions ?? []) as CommandSession[]).map((session) => [session.id, session]));
  const ended = new Set((await Promise.all([...held.values()].filter((session) => session.user_id !== userId)
    .map(async (session) => await mayCodeSessionRun(session) ? [] : [session.id]))).flat());

  const commands: CodeMachineCommand[] = [];
  const unreadable: string[] = [];
  const notShared: string[] = [];
  for (const row of rows) {
    if (row.kind === "update" && row.session_id === null) {
      commands.push({ kind: "update", id: row.id, sessionId: null, createdAt: row.created_at });
      continue;
    }
    if (row.session_id && ended.has(row.session_id) && row.kind !== "interrupt" && row.kind !== "stop_command") {
      notShared.push(row.id);
      continue;
    }
    const session = row.session_id ? held.get(row.session_id) : undefined;
    // A payload that does not open must not lose the other commands of the claim.
    const payload = session ? await decodeCodeCommandPayload(row.id, codeSessionScope(session), row.payload, userId).catch(() => null) : null;
    const parsed = payload ? codeCommandInputSchema.safeParse({ ...(payload as object), kind: row.kind }) : null;
    if (parsed?.success && row.session_id) {
      commands.push({ ...parsed.data, id: row.id, sessionId: row.session_id, createdAt: row.created_at });
    }
    else unreadable.push(row.id);
  }
  if (unreadable.length > 0) {
    await client.from("code_session_commands")
      .update({ status: "failed", reason: "failed", finished_at: now }).in("id", unreadable);
  }
  if (notShared.length > 0) {
    await client.from("code_session_commands")
      .update({ status: "failed", reason: "not_shared", finished_at: now }).in("id", notShared);
  }
  return commands;
}

/** The `reason` of a command taken by a runner that clones its repository; `taken_at` then dates its last report. */
const CLONING = "cloning";

/**
 * Where a command the caller sent stands. Null when they did not send it. A
 * clone its runner stopped reporting (MIN-1344) reads as a computer gone
 * offline, or its sender would wait for good.
 */
export async function readCodeCommand(userId: string, commandId: string): Promise<CodeCommandState | null> {
  const { data, error } = await service().from("code_session_commands")
    .select("id, status, reason, created_at, taken_at").eq("id", commandId).eq("sender_id", userId).maybeSingle();
  if (error) throw new Error("Unable to read the code command");
  if (!data) return null;
  const row = data as { id: string; status: CodeCommandStatus; reason: string | null; created_at: string; taken_at: string | null };
  // Nobody took it in time: the computer is offline, and it never will be run.
  if (row.status === "pending" && Date.parse(row.created_at) < Date.now() - CODE_COMMAND_TTL_MS) {
    return { id: row.id, status: "failed", reason: "device_offline" };
  }
  if (row.status === "taken" && row.reason === CLONING) {
    return Date.parse(row.taken_at ?? row.created_at) < Date.now() - CODE_DEVICE_FRESH_MS
      ? { id: row.id, status: "failed", reason: "device_offline" }
      : { id: row.id, status: "taken", reason: null, cloning: true };
  }
  return { id: row.id, status: row.status, reason: isCodeCommandFailure(row.reason) ? row.reason : null };
}

/**
 * Records that the runner clones the repository a command it took needs, or
 * that it is done cloning (MIN-1344). False when it holds no such command.
 */
export async function reportCodeCommandClone(userId: string, commandId: string, deviceId: string,
  cloning: boolean): Promise<boolean> {
  const { data, error } = await service().from("code_session_commands")
    .update({ reason: cloning ? CLONING : null, taken_at: new Date().toISOString() })
    .eq("id", commandId).eq("user_id", userId).eq("device_id", deviceId).eq("status", "taken").select("id");
  if (error) throw new Error("Unable to record the clone of the code command");
  return (data?.length ?? 0) > 0;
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
