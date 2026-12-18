import "server-only";

import { randomUUID } from "node:crypto";

import {
  CODE_COMMAND_TTL_MS, CODE_MACHINE_REQUEST_FAILURES,
  type CodeMachineRequest, type CodeMachineRequestAnswer, type CodeMachineRequestFailure,
  type CodeMachineRequestInput, type CodeMachineRequestState,
} from "@/lib/code-agent/remote";
import { codeMachineRequestAnswerSchema, codeMachineRequestInputSchema } from "@/lib/code-agent/remote-schemas";
import { getProjectAccess } from "@/lib/server/project-access";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeCodeMachineRequestValue, encodeCodeMachineRequestValue } from "./code-session-content";
import { deviceOnline, readCodeDevice } from "./remote";

/**
 * Requests to a runner from another device of its owner (MIN-1212): browse
 * the machine's folders, and link one to a project as its repository. The
 * runner takes them with its commands and answers each once; the sender
 * reads the answer, which deletes the request. Only runners take them: the
 * desktop app links a folder through its own folder dialog, and its pages
 * never pass it a path.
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
 * Takes the requests waiting for the caller's runner, oldest first, each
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
    const parsed = codeMachineRequestInputSchema.safeParse({ ...(payload as object), kind: row.kind });
    if (parsed.success) requests.push({ ...parsed.data, id: row.id, createdAt: row.created_at });
    else unreadable.push(row.id);
  }
  if (unreadable.length > 0) {
    await client.from("code_machine_requests")
      .update({ status: "failed", reason: "failed", finished_at: now }).in("id", unreadable);
  }
  return requests;
}

/** Records the runner's answer to a request it took. False when it holds no such request. */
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
