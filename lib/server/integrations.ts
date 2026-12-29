import "server-only";

import { randomUUID } from "node:crypto";

import { getServiceClient } from "@/lib/supabase-service";
import { validateFeedbackObjective } from "./feedback/objective";
import { generateIntegrationKey } from "@/lib/server/integration-key";
import {
  isIntegrationKind,
  type IntegrationKind,
} from "@/lib/feedback/integration-contract";
import {
  isWebhookEvent,
  isWebhookScope,
  normalizeWebhookStatus,
  WEBHOOK_EVENTS,
  type WebhookEvent,
  type WebhookScope,
} from "@/lib/server/webhooks";
import { assertPublicHttpUrl } from "@/lib/server/safe-fetch";
import { decodeIntegration, decodeIntegrationField,
  encodeIntegrationField, shouldProtectIntegrations,
  type StoredIntegration } from "./integration-content";

/**
 * Management of project integrations (Feedback API). Writes via the
 * customer service — calling routes MUST have verified that the actor
 * is the owner of the project. key_hash never leaves here.
 */

export const INTEGRATION_SUMMARY_SELECT =
  "id, project_id, name, kind, objective_id, key_prefix, created_at, last_used_at, revoked_at, " +
  "webhook_url, webhook_events, webhook_scope, webhook_last_status, webhook_last_at";

// The kind and its guard live in purity with the API contract they describe
// (lib/feedback/integration-contract.ts); re-exported here for callers.
export { isIntegrationKind, type IntegrationKind };

export interface IntegrationSummary {
  objective_id: string | null;
  id: string;
  name: string;
  kind: IntegrationKind;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
  webhook_url: string | null;
  webhook_events: WebhookEvent[];
  webhook_scope: WebhookScope;
  webhook_last_status: string | null;
  webhook_last_at: string | null;
}

/** A row of the table, returned to the caller: the state of the last
 delivery replaces the remote HTTP code (MIN-341). */
async function toSummary(row: unknown): Promise<IntegrationSummary> {
  const raw = await decodeIntegration(row as IntegrationSummary & StoredIntegration);
  return { ...raw, webhook_last_status: normalizeWebhookStatus(raw.webhook_last_status) };
}

const MAX_NAME_LENGTH = 60;
// Classic URL terminal (it is persisted then replayed on each delivery).
const MAX_WEBHOOK_URL_LENGTH = 2048;

/**
 * The project's integration rows as stored, not yet decoded. A route may read
 * them beside its access check and decode them only once access is granted
 * ({@link summarizeIntegrations}); null on a failed read.
 */
export async function readIntegrationRows(projectId: string): Promise<unknown[] | null> {
  const service = getServiceClient();
  const { data, error } = await service
    .from("integrations")
    .select(INTEGRATION_SUMMARY_SELECT)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[integrations] list failed:", error.message);
    return null;
  }
  return data ?? [];
}

/** Decode rows from {@link readIntegrationRows} for a caller already authorized. */
export function summarizeIntegrations(rows: unknown[]): Promise<IntegrationSummary[]> {
  return Promise.all(rows.map(toSummary));
}

export async function listIntegrations(
  projectId: string,
): Promise<IntegrationSummary[] | null> {
  const rows = await readIntegrationRows(projectId);
  return rows && summarizeIntegrations(rows);
}

export async function createIntegration({
  projectId,
  actorId,
  name,
  kind,
  objectiveId,
}: {
  projectId: string;
  actorId: string;
  name: unknown;
  kind: unknown;
  objectiveId?: unknown;
}): Promise<
  | { ok: true; integration: IntegrationSummary; key: string }
  | {
      ok: false;
      status: number;
      errorKey: "integrationNameRequired" | "databaseError" | "objectiveNotFound" | "invalidRequest";
    }
> {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) {
    return { ok: false, status: 400, errorKey: "integrationNameRequired" };
  }

  const { key, hash, prefix } = generateIntegrationKey();
  const service = getServiceClient();
  if (objectiveId != null && kind !== "feedback") return { ok: false, status: 400, errorKey: "invalidRequest" };
  if (!await validateFeedbackObjective(service, projectId, objectiveId)) return { ok: false, status: 400, errorKey: "objectiveNotFound" };
  const id=randomUUID();
  const protectedWrite=await shouldProtectIntegrations();
  const storedName=protectedWrite
    ? await encodeIntegrationField({id,project_id:projectId},"name",trimmed)
    : trimmed;
  const { data, error } = await service
    .from("integrations")
    .insert({
      id,
      project_id: projectId,
      name: storedName,
      kind: isIntegrationKind(kind) ? kind : "issues",
      key_hash: hash,
      key_prefix: prefix,
      created_by: actorId,
      objective_id: objectiveId ?? null,
    })
    .select(INTEGRATION_SUMMARY_SELECT)
    .single();

  if (error) {
    console.error("[integrations] create failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  return { ok: true, integration: await toSummary(data), key };
}

/**
 * Which sets the webhook. A webhook destination is a permanent
 * output channel: everything that passes through the project's exit events goes to
 * the address written there. A prompt injection in a ticket would be enough
 * to make the agent write it — so CHOOSING an address is a human gesture
 * (MIN-341). The agent keeps what doesn't create a channel: turn off the webhook,
 * and set the events and scope of a destination already in place.
 */
export type WebhookActor = "human" | "agent";

export async function updateIntegrationWebhook({
  projectId,
  integrationId,
  input,
  actor,
}: {
  projectId: string;
  integrationId: string;
  input: Record<string, unknown>;
  actor: WebhookActor;
}): Promise<
  | { ok: true; integration: IntegrationSummary }
  | {
      ok: false;
      status: number;
      errorKey:
        | "webhookInvalidUrl"
        | "webhookInvalidConfig"
        | "webhookIssuesOnly"
        | "webhookHumanOnly"
        | "integrationNotFound"
        | "databaseError";
    }
> {
  // webhook_url null = webhook disabled (the events/scope config is preserved).
  let url: string | null = null;
  if (input.webhook_url !== null && input.webhook_url !== undefined) {
    if (typeof input.webhook_url !== "string") {
      return { ok: false, status: 400, errorKey: "webhookInvalidUrl" };
    }
    url = input.webhook_url.trim();
    if (url.length > MAX_WEBHOOK_URL_LENGTH) {
      return { ok: false, status: 400, errorKey: "webhookInvalidUrl" };
    }
    // Same guard as delivery: a URL that we refuse to call has no
    // no reason to be tidy. The check is on the resolved address —
    // `127.0.0.1`, the link-local of the metadata service, the internal network.
    try {
      await assertPublicHttpUrl(url);
    } catch {
      return { ok: false, status: 400, errorKey: "webhookInvalidUrl" };
    }
  }

  // Longer than the complete list of events = necessarily duplicates.
  if (
    !Array.isArray(input.webhook_events) ||
    input.webhook_events.length > WEBHOOK_EVENTS.length ||
    !input.webhook_events.every(isWebhookEvent)
  ) {
    return { ok: false, status: 400, errorKey: "webhookInvalidConfig" };
  }
  if (!isWebhookScope(input.webhook_scope)) {
    return { ok: false, status: 400, errorKey: "webhookInvalidConfig" };
  }

  const service = getServiceClient();

  // A webhook only carries ISSUE events: on a feedback key, it
  // would have nothing to deliver. Enabling it is refused, while disabling
  // a previously configured feedback webhook remains possible.
  {
    const { data: existing, error: readError } = await service
      .from("integrations")
      .select("id, project_id, kind, webhook_url, webhook_url_protected")
      .eq("id", integrationId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (readError) {
      console.error(
        "[integrations] webhook kind read failed:",
        readError.message,
      );
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
    if (!existing)
      return { ok: false, status: 404, errorKey: "integrationNotFound" };
    if (url && existing.kind !== "issues") {
      return { ok: false, status: 400, errorKey: "webhookIssuesOnly" };
    }
    // Set a destination, or move it: human gesture only.
    const previousUrl=await decodeIntegrationField(existing,
      "webhook_url",existing.webhook_url);
    if (url && actor === "agent" && previousUrl !== url) {
      return { ok: false, status: 403, errorKey: "webhookHumanOnly" };
    }
    const storedUrl=url && (existing.webhook_url_protected ||
      await shouldProtectIntegrations())
      ? await encodeIntegrationField(existing,"webhook_url",url)
      : url;
    let update=service.from("integrations").update({
      webhook_url: storedUrl,
      webhook_events: input.webhook_events,
      webhook_scope: input.webhook_scope,
    })
    .eq("id", integrationId)
    .eq("project_id", projectId)
    .is("revoked_at", null);
    update=existing.webhook_url===null
      ? update.is("webhook_url",null)
      : update.eq("webhook_url",existing.webhook_url);
    const {data,error}=await update.select(INTEGRATION_SUMMARY_SELECT);

    if (error) {
      console.error("[integrations] webhook update failed:", error.message);
      return { ok: false, status: 500, errorKey: "databaseError" };
    }
    const row = (data ?? [])[0];
    if (!row) return { ok: false, status: 404, errorKey: "integrationNotFound" };
    return { ok: true, integration: await toSummary(row) };
  }
}

export async function revokeIntegration({
  projectId,
  integrationId,
}: {
  projectId: string;
  integrationId: string;
}): Promise<
  | { ok: true }
  | {
      ok: false;
      status: number;
      errorKey: "integrationNotFound" | "databaseError";
    }
> {
  const service = getServiceClient();
  const { data, error } = await service
    .from("integrations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", integrationId)
    .eq("project_id", projectId)
    .is("revoked_at", null)
    .select("id");

  if (error) {
    console.error("[integrations] revoke failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!data || data.length === 0) {
    return { ok: false, status: 404, errorKey: "integrationNotFound" };
  }
  return { ok: true };
}

/** The projects whose integration keys a person manages: those they own, trashed ones included. */
async function ownedProjectIds(userId: string): Promise<string[]> {
  const { data, error } = await getServiceClient().from("projects").select("id").eq("owner_id", userId);
  if (error) throw new Error("Unable to read the owned projects");
  return (data as Array<{ id: string }>).map((project) => project.id);
}

/** How many live integration keys the projects a person owns have. */
export async function countOwnedIntegrations(userId: string): Promise<number> {
  const projectIds = await ownedProjectIds(userId);
  if (projectIds.length === 0) return 0;
  const { count, error } = await getServiceClient().from("integrations")
    .select("id", { count: "exact", head: true }).in("project_id", projectIds).is("revoked_at", null);
  if (error || count === null) throw new Error("Unable to count the integration keys");
  return count;
}

/** Revokes every integration key of the projects a person owns (MIN-1282). */
export async function revokeOwnedIntegrations(userId: string): Promise<void> {
  const projectIds = await ownedProjectIds(userId);
  if (projectIds.length === 0) return;
  const { error } = await getServiceClient().from("integrations")
    .update({ revoked_at: new Date().toISOString() }).in("project_id", projectIds).is("revoked_at", null);
  if (error) throw new Error("Unable to revoke the integration keys");
}

/**
 * Give a live integration a new key. The hash is replaced in place, so the old
 * key is refused as soon as this write lands, while the name, the webhook, the
 * default objective and the issues already created stay attached. Webhook
 * signatures are keyed by that same hash and change with it. `last_used_at`
 * describes the current key, so it starts over.
 */
export async function regenerateIntegrationKey({
  projectId,
  integrationId,
}: {
  projectId: string;
  integrationId: string;
}): Promise<
  | { ok: true; integration: IntegrationSummary; key: string }
  | {
      ok: false;
      status: number;
      errorKey: "integrationNotFound" | "databaseError";
    }
> {
  const { key, hash, prefix } = generateIntegrationKey();
  const { data, error } = await getServiceClient()
    .from("integrations")
    .update({ key_hash: hash, key_prefix: prefix, last_used_at: null })
    .eq("id", integrationId)
    .eq("project_id", projectId)
    .is("revoked_at", null)
    .select(INTEGRATION_SUMMARY_SELECT)
    .maybeSingle();

  if (error) {
    console.error("[integrations] key regeneration failed:", error.message);
    return { ok: false, status: 500, errorKey: "databaseError" };
  }
  if (!data) return { ok: false, status: 404, errorKey: "integrationNotFound" };
  return { ok: true, integration: await toSummary(data), key };
}

/** Change the objective for future submissions; existing feedback is unchanged. */
export async function updateIntegrationObjective(params: {
  projectId: string; integrationId: string; objectiveId: unknown;
}): Promise<{ ok: true; integration: IntegrationSummary } | {
  ok: false; status: number; errorKey: "invalidRequest" | "objectiveNotFound" | "databaseError";
}> {
  const service = getServiceClient();
  if (params.objectiveId === undefined || !await validateFeedbackObjective(service, params.projectId, params.objectiveId)) {
    return { ok: false, status: 400, errorKey: "objectiveNotFound" };
  }
  const { data, error } = await service.from("integrations")
    .update({ objective_id: params.objectiveId }).eq("id", params.integrationId)
    .eq("project_id", params.projectId).eq("kind", "feedback").is("revoked_at", null)
    .select(INTEGRATION_SUMMARY_SELECT).maybeSingle();
  if (error) return { ok: false, status: 500, errorKey: "databaseError" };
  if (!data) return { ok: false, status: 400, errorKey: "invalidRequest" };
  return { ok: true, integration: await toSummary(data) };
}
