import "server-only";

import { randomUUID } from "node:crypto";

import { isCodeAgentCli, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import { codeCommandInputSchema } from "@/lib/code-agent/remote-schemas";
import {
  CODE_COMMAND_TTL_MS, CODE_DEVICE_FRESH_MS, isCodeCommandFailure,
  type CodeCommand, type CodeCommandInput, type CodeCommandResult, type CodeCommandState, type CodeCommandStatus,
  type CodeDevice, type CodeHeartbeat,
} from "@/lib/code-agent/remote";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeCommandPayload, encodeCodeCommandPayload } from "./code-session-content";
import type { CodeSessionRow } from "./repository";

/**
 * Driving a code agent session from another device of its owner (MIN-1200),
 * on the service client: the routes check who calls.
 *
 * A desktop installation reports itself online with a heartbeat. A command
 * is addressed to the installation that runs its session, only while that
 * installation is online, and only that installation of the same account
 * claims it. A command nobody took in `CODE_COMMAND_TTL_MS` is never run.
 */

const service = () => getServiceClient();

const since = (ms: number) => new Date(Date.now() - ms).toISOString();

interface DeviceRow {
  id: string;
  clis: string[];
  capabilities: Record<string, unknown> | null;
  seen_at: string;
}

function toDevice(row: DeviceRow): CodeDevice {
  const clis = row.clis.filter(isCodeAgentCli);
  const capabilities: CodeDevice["capabilities"] = {};
  for (const [cli, declared] of Object.entries(row.capabilities ?? {})) {
    // Stored from a validated heartbeat; a CLI no longer ready is left out.
    if (isCodeAgentCli(cli) && clis.includes(cli)) capabilities[cli] = declared as CodeDevice["capabilities"][CodeAgentCli];
  }
  return { id: row.id, clis, capabilities, seenAt: row.seen_at };
}

/** Records that the caller's desktop installation is online, with what its CLIs declare. */
export async function heartbeatCodeDevice(userId: string, deviceId: string, input: CodeHeartbeat): Promise<void> {
  const { error } = await service().from("code_devices").upsert({
    id: deviceId,
    user_id: userId,
    clis: [...new Set(input.clis)],
    seen_at: new Date().toISOString(),
    ...(input.capabilities ? { capabilities: input.capabilities } : {}),
  }, { onConflict: "user_id,id" });
  if (error) throw new Error("Unable to record the code device");
}

/** The installation closed: it is offline at once rather than after its silence. */
export async function forgetCodeDevice(userId: string, deviceId: string): Promise<void> {
  const { error } = await service().from("code_devices").delete().eq("user_id", userId).eq("id", deviceId);
  if (error) throw new Error("Unable to forget the code device");
}

/** The caller's desktop installations online now. */
export async function listOnlineCodeDevices(userId: string): Promise<CodeDevice[]> {
  const { data, error } = await service().from("code_devices")
    .select("id, clis, capabilities, seen_at")
    .eq("user_id", userId).gte("seen_at", since(CODE_DEVICE_FRESH_MS))
    .order("seen_at", { ascending: false }).limit(20);
  if (error) throw new Error("Unable to list the code devices");
  return ((data ?? []) as DeviceRow[]).map(toDevice);
}

async function deviceOnline(userId: string, deviceId: string): Promise<boolean> {
  const { data, error } = await service().from("code_devices").select("id")
    .eq("user_id", userId).eq("id", deviceId).gte("seen_at", since(CODE_DEVICE_FRESH_MS)).maybeSingle();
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
  if (input.kind === "send" &&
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

interface CommandRow {
  id: string;
  session_id: string;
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
export async function claimCodeCommands(userId: string, deviceId: string): Promise<CodeCommand[]> {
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

  const { data: sessions, error: sessionError } = await client.from("code_sessions")
    .select("id, project_id").in("id", [...new Set(rows.map((row) => row.session_id))])
    .eq("user_id", userId).eq("device_id", deviceId).is("archived_at", null);
  if (sessionError) throw new Error("Unable to read the commands' sessions");
  const projects = new Map(((sessions ?? []) as Array<{ id: string; project_id: string }>)
    .map((session) => [session.id, session.project_id]));

  const commands: CodeCommand[] = [];
  const unreadable: string[] = [];
  for (const row of rows) {
    const projectId = projects.get(row.session_id);
    const parsed = projectId ? codeCommandInputSchema.safeParse({
      ...(await decodeCodeCommandPayload(row.id, projectId, row.payload, userId) as object), kind: row.kind,
    }) : null;
    if (parsed?.success) commands.push({ ...parsed.data, id: row.id, sessionId: row.session_id, createdAt: row.created_at });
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

/** Records how a command the caller's installation took ended. False when it holds no such command. */
export async function finishCodeCommand(userId: string, commandId: string, result: CodeCommandResult): Promise<boolean> {
  const { data, error } = await service().from("code_session_commands")
    .update({
      status: result.status,
      reason: result.status === "failed" ? result.reason : null,
      finished_at: new Date().toISOString(),
    })
    .eq("id", commandId).eq("user_id", userId).eq("status", "taken")
    .select("id");
  if (error) throw new Error("Unable to finish the code command");
  return (data?.length ?? 0) > 0;
}
