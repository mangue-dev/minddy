import "server-only";

import { randomUUID } from "node:crypto";

import {
  MAX_PROJECT_SECRETS, MAX_SECRET_BYTES, secretDetailsSchema,
  type ProjectSecret, type ProjectSecretsView, type SecretAccess, type SecretDetails, type SecretEvent,
  type SecretEventAction,
} from "@/lib/project-secrets";
import { hasProjectAccess } from "@/lib/server/project-access";
import {
  canSealSecrets, openSecretDetails, openSecretValue, sealSecretDetails, sealSecretValue,
} from "@/lib/server/project-secret-content";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * A project's secrets (MIN-1277): the one place that reads and writes them.
 *
 * The owner and the people the owner chose have access to all of them; a
 * reader among those people cannot change anything. Someone without access gets
 * the answer they would get for a secret that does not exist. Every write, and
 * every read of a value, is checked again in the database, in its own
 * transaction. No name and no value goes to the logs or into an error.
 */

export type SecretErrorKey =
  | "projectNotFound"
  | "secretNotFound"
  | "secretReadOnly"
  | "secretInvalid"
  | "secretEmpty"
  | "secretTooLarge"
  | "secretStale"
  | "secretLimitReached"
  | "secretUnavailable"
  | "secretOwnerOnly"
  | "secretNotAMember"
  | "databaseError";

export interface SecretFailure { ok: false; status: number; errorKey: SecretErrorKey }
type Outcome<T = object> = ({ ok: true } & T) | SecretFailure;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLUMNS = "id, project_id, details, revision, value_bytes, value_is_text, created_by, created_at, updated_at";
const EVENTS_SHOWN = 50;

interface Row {
  id: string;
  project_id: string;
  details: string;
  revision: number;
  value_bytes: number | null;
  value_is_text: boolean | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const failure = (status: number, errorKey: SecretErrorKey): SecretFailure => ({ ok: false, status, errorKey });

const REFUSALS: Record<string, SecretFailure> = {
  project_secret_not_found: failure(404, "secretNotFound"),
  project_secret_read_only: failure(403, "secretReadOnly"),
  project_secret_stale: failure(409, "secretStale"),
  project_secret_limit_reached: failure(409, "secretLimitReached"),
  project_secret_owner_only: failure(403, "secretOwnerOnly"),
  project_secret_not_a_member: failure(404, "secretNotAMember"),
};

/** Only the code is logged: Postgres quotes the refused row in some messages. */
function refused(action: string, error: { code?: string; message?: string }): SecretFailure {
  const known = REFUSALS[error.message ?? ""];
  if (known) return known;
  console.error(`[secrets] ${action} failed:`, error.code ?? "unknown");
  return failure(500, "databaseError");
}

/** What the person may do with the project's secrets, or null when they cannot open the project. */
export async function secretAccessOf(projectId: string, userId: string): Promise<SecretAccess | null> {
  if (!UUID.test(projectId)) return null;
  const project = await hasProjectAccess(userId, projectId);
  if (!project) return null;
  if (project.isOwner) return "manage";
  const { data, error } = await getServiceClient().from("project_secret_access").select("user_id")
    .eq("project_id", projectId).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Unable to read the access to secrets");
  if (!data) return "none";
  return project.canWrite ? "write" : "read";
}

const canWrite = (access: SecretAccess) => access === "write" || access === "manage";

async function shown(row: Row, actorId: string): Promise<ProjectSecret> {
  return {
    ...await openSecretDetails(row.project_id, row.id, row.details, actorId),
    id: row.id,
    projectId: row.project_id,
    revision: row.revision,
    bytes: row.value_bytes,
    isText: row.value_is_text,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listProjectSecrets(projectId: string, actorId: string): Promise<Outcome<{ view: ProjectSecretsView }>> {
  const access = await secretAccessOf(projectId, actorId);
  if (!access) return failure(404, "projectNotFound");
  if (access === "none") return { ok: true, view: { access } };
  const service = getServiceClient();
  const [secrets, people] = await Promise.all([
    service.from("project_secrets").select(COLUMNS).eq("project_id", projectId)
      .order("created_at", { ascending: true }).limit(MAX_PROJECT_SECRETS),
    service.from("project_secret_access").select("user_id").eq("project_id", projectId)
      .order("created_at", { ascending: true }),
  ]);
  if (secrets.error) return refused("list", secrets.error);
  if (people.error) return refused("people", people.error);
  const ready = canSealSecrets();
  const rows = (secrets.data ?? []) as Row[];
  // Without the root key nothing opens: the page says so instead of failing.
  const opened = ready ? await Promise.all(rows.map((row) => shown(row, actorId))) : [];
  return {
    ok: true,
    view: {
      access, ready,
      secrets: opened.sort((a, b) => a.name.localeCompare(b.name)),
      people: (people.data ?? []).map((row) => row.user_id as string),
    },
  };
}

type Found = Outcome<{ row: Row; access: SecretAccess }>;

/** A secret of that project the actor may open, or the answer given for one that does not exist. */
async function readRow(projectId: string, secretId: string, actorId: string, write = false): Promise<Found> {
  if (!UUID.test(secretId)) return failure(404, "secretNotFound");
  const access = await secretAccessOf(projectId, actorId);
  if (!access || access === "none") return failure(404, "secretNotFound");
  if (write && !canWrite(access)) return failure(403, "secretReadOnly");
  const { data, error } = await getServiceClient().from("project_secrets").select(COLUMNS)
    .eq("id", secretId).eq("project_id", projectId).maybeSingle();
  if (error) return refused("read", error);
  return data ? { ok: true, row: data as Row, access } : failure(404, "secretNotFound");
}

export async function getProjectSecret(projectId: string, secretId: string, actorId: string):
  Promise<Outcome<{ secret: ProjectSecret }>> {
  if (!canSealSecrets()) return failure(503, "secretUnavailable");
  const found = await readRow(projectId, secretId, actorId);
  return found.ok ? { ok: true, secret: await shown(found.row, actorId) } : found;
}

/**
 * The secret a mention names, for someone with access to its project's secrets.
 * The mention holds the secret's id alone.
 */
export async function secretsForMentions(secretIds: readonly string[], actorId: string): Promise<ProjectSecret[]> {
  const ids = secretIds.filter((id) => UUID.test(id));
  if (ids.length === 0 || !canSealSecrets()) return [];
  const { data, error } = await getServiceClient().from("project_secrets").select(COLUMNS).in("id", ids);
  if (error) throw new Error("Unable to read the mentioned secrets");
  const rows = (data ?? []) as Row[];
  const allowed = new Set<string>();
  await Promise.all([...new Set(rows.map((row) => row.project_id))].map(async (projectId) => {
    const access = await secretAccessOf(projectId, actorId);
    if (access && access !== "none") allowed.add(projectId);
  }));
  return Promise.all(rows.filter((row) => allowed.has(row.project_id)).map((row) => shown(row, actorId)));
}

function isText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

function checkedValue(bytes: Uint8Array): SecretFailure | null {
  if (bytes.byteLength === 0) return failure(400, "secretEmpty");
  return bytes.byteLength > MAX_SECRET_BYTES ? failure(413, "secretTooLarge") : null;
}

/** Without a value, the secret is announced and waits for one. */
export async function createProjectSecret({ projectId, actorId, details, value, apiKeyId = null }: {
  projectId: string;
  actorId: string;
  details: unknown;
  value?: Uint8Array;
  apiKeyId?: string | null;
}): Promise<Outcome<{ secret: ProjectSecret }>> {
  const access = await secretAccessOf(projectId, actorId);
  if (!access) return failure(404, "projectNotFound");
  if (access === "none") return failure(404, "secretNotFound");
  if (!canWrite(access)) return failure(403, "secretReadOnly");
  if (!canSealSecrets()) return failure(503, "secretUnavailable");
  const parsed = secretDetailsSchema.safeParse(details);
  if (!parsed.success) return failure(400, "secretInvalid");
  const problem = value && checkedValue(value);
  if (problem) return problem;
  const id = randomUUID();
  const { error } = await getServiceClient().rpc("create_project_secret", {
    p_project_id: projectId, p_actor_id: actorId, p_secret_id: id,
    p_details: await sealSecretDetails(projectId, id, parsed.data),
    p_value: value ? await sealSecretValue(projectId, id, value) : null,
    p_value_bytes: value ? value.byteLength : null,
    p_value_is_text: value ? isText(value) : null,
    p_api_key_id: apiKeyId,
  });
  if (error) return refused("create", error);
  return getProjectSecret(projectId, id, actorId);
}

/** Writes a value over the revision the actor saw. `fileName` follows it when given. */
export async function writeSecretValue({ projectId, secretId, actorId, revision, value, fileName, apiKeyId = null }: {
  projectId: string;
  secretId: string;
  actorId: string;
  revision: number;
  value: Uint8Array;
  fileName?: string | null;
  apiKeyId?: string | null;
}): Promise<Outcome> {
  if (!canSealSecrets()) return failure(503, "secretUnavailable");
  const problem = checkedValue(value);
  if (problem) return problem;
  const found = await readRow(projectId, secretId, actorId, true);
  if (!found.ok) return found;
  let details: SecretDetails | null = null;
  if (fileName !== undefined) {
    const current = await openSecretDetails(projectId, secretId, found.row.details, actorId);
    const parsed = secretDetailsSchema.safeParse({ ...current, fileName });
    if (!parsed.success) return failure(400, "secretInvalid");
    if (parsed.data.fileName !== current.fileName) details = parsed.data;
  }
  const { error } = await getServiceClient().rpc("write_project_secret_value", {
    p_project_id: projectId, p_actor_id: actorId, p_secret_id: secretId, p_expected_revision: revision,
    p_value: await sealSecretValue(projectId, secretId, value),
    p_value_bytes: value.byteLength, p_value_is_text: isText(value),
    p_details: details ? await sealSecretDetails(projectId, secretId, details) : null,
    p_expected_details: details ? found.row.details : null,
    p_api_key_id: apiKeyId,
  });
  return error ? refused("write", error) : { ok: true };
}

export async function updateSecretDetails({ projectId, secretId, actorId, name, note }: {
  projectId: string;
  secretId: string;
  actorId: string;
  name: unknown;
  note: unknown;
}): Promise<Outcome<{ secret: ProjectSecret }>> {
  if (!canSealSecrets()) return failure(503, "secretUnavailable");
  const found = await readRow(projectId, secretId, actorId, true);
  if (!found.ok) return found;
  const current = await openSecretDetails(projectId, secretId, found.row.details, actorId);
  const parsed = secretDetailsSchema.safeParse({ ...current, name, note });
  if (!parsed.success) return failure(400, "secretInvalid");
  const { error } = await getServiceClient().rpc("update_project_secret_details", {
    p_project_id: projectId, p_actor_id: actorId, p_secret_id: secretId,
    p_details: await sealSecretDetails(projectId, secretId, parsed.data), p_expected_details: found.row.details,
  });
  return error ? refused("rename", error) : getProjectSecret(projectId, secretId, actorId);
}

/** The value, once the reading is recorded. */
export async function readSecretValue(projectId: string, secretId: string, actorId: string):
  Promise<Outcome<{ bytes: Buffer }>> {
  if (!UUID.test(projectId) || !UUID.test(secretId)) return failure(404, "secretNotFound");
  if (!canSealSecrets()) return failure(503, "secretUnavailable");
  const { data, error } = await getServiceClient().rpc("read_project_secret_value", {
    p_project_id: projectId, p_actor_id: actorId, p_secret_id: secretId,
  });
  if (error) return refused("read value", error);
  return { ok: true, bytes: await openSecretValue(projectId, secretId, data, actorId) };
}

export async function deleteProjectSecret(projectId: string, secretId: string, actorId: string): Promise<Outcome> {
  if (!UUID.test(projectId) || !UUID.test(secretId)) return failure(404, "secretNotFound");
  const { error } = await getServiceClient().rpc("delete_project_secret", {
    p_project_id: projectId, p_actor_id: actorId, p_secret_id: secretId,
  });
  return error ? refused("delete", error) : { ok: true };
}

/** The latest events of a secret, newest first. */
export async function listSecretEvents(projectId: string, secretId: string, actorId: string):
  Promise<Outcome<{ events: SecretEvent[] }>> {
  const found = await readRow(projectId, secretId, actorId);
  if (!found.ok) return found;
  const { data, error } = await getServiceClient().from("project_secret_events")
    .select("id, action, actor_id, api_key_id, created_at").eq("secret_id", secretId)
    .order("created_at", { ascending: false }).limit(EVENTS_SHOWN);
  if (error) return refused("events", error);
  return {
    ok: true,
    events: (data ?? []).map((event) => ({
      id: event.id as string,
      action: event.action as SecretEventAction,
      actorId: event.actor_id as string | null,
      viaKey: event.api_key_id !== null,
      createdAt: event.created_at as string,
    })),
  };
}

/** The owner gives or takes the access to every secret of the project. */
export async function setSecretAccess({ projectId, actorId, userId, allowed }: {
  projectId: string;
  actorId: string;
  userId: string;
  allowed: boolean;
}): Promise<Outcome> {
  const access = await secretAccessOf(projectId, actorId);
  if (!access) return failure(404, "projectNotFound");
  if (access !== "manage") return failure(403, "secretOwnerOnly");
  if (!UUID.test(userId)) return failure(404, "secretNotAMember");
  const { error } = await getServiceClient().rpc("set_project_secret_access", {
    p_project_id: projectId, p_actor_id: actorId, p_user_id: userId, p_allowed: allowed,
  });
  return error ? refused("access", error) : { ok: true };
}
