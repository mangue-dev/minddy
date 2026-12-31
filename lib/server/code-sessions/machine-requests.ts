import "server-only";

import { randomUUID } from "node:crypto";

import {
  CODE_COMMAND_TTL_MS, CODE_MACHINE_REQUEST_FAILURES,
  type CodeMachineRequest, type CodeMachineRequestAnswer, type CodeMachineRequestFailure,
  type CodeMachineRequestInput, type CodeMachineRequestState,
} from "@/lib/code-agent/remote";
import { codeMachineRequestAnswerSchema, codeMachineStoredRequestSchema } from "@/lib/code-agent/remote-schemas";
import { getProjectAccess } from "@/lib/server/project-access";
import { broadcastToTopic } from "@/lib/server/agent/live";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeMachineRequestValue, encodeCodeMachineRequestValue } from "./code-session-content";
import { deviceOnline, readCodeDevice } from "./remote";

/**
 * Requests to a runner from another device of its owner (MIN-1212): browse
 * the machine's folders, and link one to a project as its repository. The
 * runner takes them with its commands and answers each once; the sender
 * reads the answer, which deletes the request. Another device asks runners
 * only: the desktop app's folders are chosen on its own computer.
 *
 * An agent minddy runs asks the computer it runs on, a desktop app included,
 * to link the project's folder (MIN-1292): the MCP server makes the request
 * for it (`linkFolderOnMachine`) and waits for the answer.
 *
 * The server asks both to read their CLIs' plans (`./usage.ts`, MIN-1431).
 */

const service = () => getServiceClient();
const since = (ms: number) => new Date(Date.now() - ms).toISOString();

export type CreateCodeMachineRequestResult =
  | { ok: true; id: string }
  | { ok: false; status: 403 | 404 | 409; reason: "project" | "read_only" | "device_offline" | "unsupported" };

/** Addresses a request to one of the caller's runners, online now. */
export async function createCodeMachineRequest(userId: string, deviceId: string,
  input: CodeMachineRequestInput): Promise<CreateCodeMachineRequestResult> {
  const device = await readCodeDevice(userId, deviceId);
  if (!device) return { ok: false, status: 404, reason: "device_offline" };
  if (device.kind !== "runner") return { ok: false, status: 409, reason: "unsupported" };
  return storeCodeMachineRequest(userId, deviceId, input);
}

async function storeCodeMachineRequest(userId: string, deviceId: string,
  input: CodeMachineRequestInput): Promise<CreateCodeMachineRequestResult> {
  if (!(await deviceOnline(userId, deviceId))) return { ok: false, status: 409, reason: "device_offline" };
  if (input.kind === "link_repo") {
    const access = await getProjectAccess(userId, input.projectId);
    if (!access) return { ok: false, status: 404, reason: "project" };
    if (!access.canWrite) return { ok: false, status: 403, reason: "read_only" };
  }
  const id = randomUUID();
  const { kind, ...payload } = input;
  const { error } = await service().from("code_machine_requests").insert({
    id,
    user_id: userId,
    device_id: deviceId,
    kind,
    payload: await encodeCodeMachineRequestValue("payload", id, userId, payload),
  });
  if (error) throw new Error("Unable to store the machine request");
  return { ok: true, id };
}

interface RequestRow {
  id: string;
  kind: string;
  payload: string;
  created_at: string;
}

/**
 * Takes the requests waiting for the caller's machine, oldest first, each
 * once. One that no longer reads is reported failed rather than returned.
 */
export async function claimCodeMachineRequests(userId: string, deviceId: string): Promise<CodeMachineRequest[]> {
  const client = service();
  const now = new Date().toISOString();
  const { data, error } = await client.from("code_machine_requests")
    .update({ status: "taken", taken_at: now })
    .eq("user_id", userId).eq("device_id", deviceId).eq("status", "pending")
    .gte("created_at", since(CODE_COMMAND_TTL_MS))
    .select("id, kind, payload, created_at");
  if (error) throw new Error("Unable to claim the machine requests");
  const rows = ((data ?? []) as RequestRow[]).sort((a, b) => a.created_at.localeCompare(b.created_at));

  const requests: CodeMachineRequest[] = [];
  const unreadable: string[] = [];
  for (const row of rows) {
    const payload = await decodeCodeMachineRequestValue("payload", row.id, userId, row.payload, userId).catch(() => null);
    const parsed = codeMachineStoredRequestSchema.safeParse({ ...(payload as object), kind: row.kind });
    if (parsed.success) requests.push({ ...parsed.data, id: row.id, createdAt: row.created_at });
    else unreadable.push(row.id);
  }
  if (unreadable.length > 0) {
    await client.from("code_machine_requests")
      .update({ status: "failed", reason: "failed", finished_at: now }).in("id", unreadable);
  }
  return requests;
}

/** Records the machine's answer to a request it took. False when it holds no such request. */
export async function finishCodeMachineRequest(userId: string, deviceId: string, requestId: string,
  answer: CodeMachineRequestAnswer): Promise<boolean> {
  const { status, ...rest } = answer;
  const { data, error } = await service().from("code_machine_requests")
    .update({
      status,
      reason: status === "failed" && "reason" in rest ? rest.reason : null,
      result: status === "done" ? await encodeCodeMachineRequestValue("result", requestId, userId, rest) : null,
      finished_at: new Date().toISOString(),
    })
    .eq("id", requestId).eq("user_id", userId).eq("device_id", deviceId).eq("status", "taken")
    .select("id");
  if (error) throw new Error("Unable to finish the machine request");
  return (data?.length ?? 0) > 0;
}

function failureOf(value: unknown): CodeMachineRequestFailure {
  return (CODE_MACHINE_REQUEST_FAILURES as readonly unknown[]).includes(value) ? value as CodeMachineRequestFailure : "failed";
}

/**
 * Where one of the caller's requests stands. Once it ended, its answer is
 * returned and the request deleted: a folder listing is read once. Null when
 * it is not theirs, or was already read.
 */
export async function readCodeMachineRequest(userId: string, requestId: string): Promise<CodeMachineRequestState | null> {
  const client = service();
  const { data, error } = await client.from("code_machine_requests")
    .select("id, status, reason, result, created_at").eq("id", requestId).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Unable to read the machine request");
  if (!data) return null;
  const row = data as { id: string; status: string; reason: string | null; result: string | null; created_at: string };

  let state: CodeMachineRequestState;
  if (row.status === "pending" || row.status === "taken") {
    // Nobody took it in time, or the runner never answered: it is offline, or predates requests.
    if (Date.parse(row.created_at) >= Date.now() - CODE_COMMAND_TTL_MS) return { id: row.id, status: row.status };
    state = { id: row.id, status: "failed", reason: row.status === "pending" ? "device_offline" : "failed" };
  } else if (row.status === "done" && row.result) {
    const result = await decodeCodeMachineRequestValue("result", row.id, userId, row.result, userId);
    const parsed = codeMachineRequestAnswerSchema.safeParse({ ...(result as object), status: "done" });
    state = parsed.success ? { id: row.id, ...parsed.data } : { id: row.id, status: "failed", reason: "failed" };
  } else {
    state = { id: row.id, status: "failed", reason: failureOf(row.reason) };
  }
  await client.from("code_machine_requests").delete().eq("id", row.id).eq("user_id", userId);
  return state;
}

/** How long an agent waits for its computer: a desktop app that missed the broadcast looks every 30 seconds. */
const LINK_WAIT_MS = 40_000;
const LINK_POLL_MS = 500;

/** Folders minddy makes for its conversations: a worktree (engine/worktree.ts), or one of their own (engine/own-folder.ts). */
const CONVERSATION_FOLDER = /[\\/](?:\.minddy[\\/]worktrees|code-conversations[\\/][0-9a-f-]{36})(?:[\\/]|$)/i;

/** An absolute path, on any platform. */
const ABSOLUTE_PATH = /^(?:\/|[a-z]:[\\/]|\\\\)/i;

export type LinkFolderResult =
  | { ok: true; folderName: string }
  | { ok: false; reason: "relative" | "conversation_folder" | "read_only" | "project" | "no_answer" | CodeMachineRequestFailure }
  /** Another folder is linked; `path` is null when the machine is too old to say which. */
  | { ok: false; reason: "already_linked"; path: string | null };

/** One spelling per folder: the same separators, no trailing one, and no case where the platform ignores it. */
function comparable(path: string, platform: string | null): string {
  const normal = path.replaceAll("\\", "/").replace(/(?<=.)\/+$/, "");
  return platform === "linux" ? normal : normal.toLowerCase();
}

/**
 * Links a folder of the caller's machine to a project, for an agent running
 * there (MIN-1292), and waits for the machine to say it did. The folder of
 * one conversation is never a project's, and another folder already linked
 * is replaced only when asked (`replace`). A request nobody answered in time
 * is withdrawn, so that it does not run after the agent was told it failed.
 */
export async function linkFolderOnMachine(userId: string, deviceId: string,
  { projectId, path, replace = false }: { projectId: string; path: string; replace?: boolean },
  { waitMs = LINK_WAIT_MS, pollMs = LINK_POLL_MS }: { waitMs?: number; pollMs?: number } = {}): Promise<LinkFolderResult> {
  if (!ABSOLUTE_PATH.test(path)) return { ok: false, reason: "relative" };
  if (CONVERSATION_FOLDER.test(path)) return { ok: false, reason: "conversation_folder" };
  const device = await readCodeDevice(userId, deviceId);
  if (!device) return { ok: false, reason: "device_offline" };
  if (!replace && device.repoProjects.includes(projectId)) {
    const linked = device.repoPaths[projectId] ?? null;
    if (linked === null || comparable(linked, device.platform) !== comparable(path, device.platform)) {
      return { ok: false, reason: "already_linked", path: linked };
    }
  }
  const created = await storeCodeMachineRequest(userId, deviceId, { kind: "link_repo", projectId, path });
  if (!created.ok) return { ok: false, reason: created.reason };
  // A runner polls; the desktop app claims on a broadcast, as it does its commands.
  if (device.kind === "desktop") await wakeDesktop(userId, deviceId, created.id);

  const deadline = Date.now() + waitMs;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    const state = await readCodeMachineRequest(userId, created.id);
    if (state?.status === "done" && "folderName" in state) return { ok: true, folderName: state.folderName };
    if (!state || state.status === "done") return { ok: false, reason: "failed" };
    if (state.status === "failed") return { ok: false, reason: state.reason };
    if (Date.now() >= deadline) {
      await service().from("code_machine_requests").delete().eq("id", created.id).eq("user_id", userId);
      return { ok: false, reason: "no_answer" };
    }
  }
}

/** The same content-free message a new command broadcasts from the database. */
export async function wakeDesktop(userId: string, deviceId: string, requestId: string): Promise<void> {
  await broadcastToTopic(`user:${userId.toLowerCase()}`, "INSERT", {
    operation: "INSERT", table: "code_machine_requests", schema: "public",
    record: { id: requestId, user_id: userId, device_id: deviceId }, old_record: null,
  });
}
