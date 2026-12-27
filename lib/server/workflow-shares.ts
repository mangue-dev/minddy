import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import { fetchAuthUsersById, toNamed } from "@/lib/server/auth-users";
import {
  decodeShareToken, encodeShareToken, shouldProtectShareTokens,
} from "@/lib/server/encryption/share-token-content";
import { sha256Hex } from "@/lib/server/oauth/crypto";
import { decodeProjectWorkflow } from "@/lib/server/project-workflow-content";
import { writableWorkflow, type WorkflowFailure } from "@/lib/server/project-workflows";
import { getServiceClient } from "@/lib/supabase-service";
import type { WorkflowContent } from "@/lib/workflows/schema";

/**
 * The public link of a project's workflow (MIN-1284). It opens the current
 * method and nothing else: no project, no conversation, no result, and of its
 * author only the name they gave themselves. The table is server-only; whoever
 * may write in the project reads, creates and revokes the link.
 *
 * The token is 128 random bits, so its plain digest finds the row without
 * giving it away. The token itself is sealed like those of the other links.
 */
export interface WorkflowShare {
  token: string;
  createdAt: string;
}

export type WorkflowShareOutcome = { ok: true; share: WorkflowShare | null } | WorkflowFailure;

const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const TABLE = "project_workflow_shares";

const databaseFailure = (action: string, message: string): WorkflowFailure => {
  console.error(`[workflow-shares] ${action} failed:`, message);
  return { ok: false, status: 500, errorKey: "databaseError" };
};

export async function getWorkflowShare(workflowId: string, actorId: string, projectId: string): Promise<WorkflowShareOutcome> {
  const allowed = await writableWorkflow(workflowId, actorId, projectId);
  if (!allowed.ok) return allowed;
  const { data, error } = await getServiceClient().from(TABLE)
    .select("id, token, created_at").eq("workflow_id", workflowId).maybeSingle();
  if (error) return databaseFailure("read", error.message);
  if (!data) return { ok: true, share: null };
  return { ok: true, share: { token: await decodeShareToken(data.id, data.token, TABLE), createdAt: data.created_at } };
}

/** The workflow's link, created on first use. */
export async function shareWorkflow(workflowId: string, actorId: string, projectId: string): Promise<WorkflowShareOutcome> {
  const existing = await getWorkflowShare(workflowId, actorId, projectId);
  if (!existing.ok || existing.share) return existing;
  const service = getServiceClient();
  const id = randomUUID();
  const token = randomBytes(16).toString("base64url");
  const { data, error } = await service.from(TABLE).insert({
    id,
    workflow_id: workflowId,
    token: await shouldProtectShareTokens(service) ? await encodeShareToken(id, token, TABLE) : token,
    token_lookup: sha256Hex(token),
    created_by: actorId,
  }).select("created_at").single();
  // Shared at the same moment from elsewhere: that link is the one.
  if (error?.code === "23505") return getWorkflowShare(workflowId, actorId, projectId);
  if (error || !data) return databaseFailure("create", error?.message ?? "no row");
  return { ok: true, share: { token, createdAt: data.created_at } };
}

/** The link stops opening anything. Sharing again gives another one. */
export async function revokeWorkflowShare(workflowId: string, actorId: string, projectId: string): Promise<WorkflowShareOutcome> {
  const allowed = await writableWorkflow(workflowId, actorId, projectId);
  if (!allowed.ok) return allowed;
  const { error } = await getServiceClient().from(TABLE).delete().eq("workflow_id", workflowId);
  return error ? databaseFailure("revoke", error.message) : { ok: true, share: null };
}

export interface SharedWorkflow {
  workflow: WorkflowContent;
  /** The name its author gave themselves, never their email address. */
  sharedBy: string | null;
}

/** What the public link opens, or null for a link that opens nothing (any more). */
export async function sharedWorkflowByToken(token: string): Promise<SharedWorkflow | null> {
  if (!TOKEN.test(token)) return null;
  const service = getServiceClient();
  const { data: share, error } = await service.from(TABLE)
    .select("workflow_id, created_by").eq("token_lookup", sha256Hex(token)).maybeSingle();
  if (error) throw new Error("Unable to read the workflow's link");
  if (!share) return null;
  const { data: row, error: rowError } = await service.from("project_workflows")
    .select("id, project_id, content, previous_content, encrypted_content, encryption_version, projects!inner(deleted_at)")
    .eq("id", share.workflow_id).is("deleted_at", null).is("projects.deleted_at", null).maybeSingle();
  if (rowError) throw new Error("Unable to read the shared workflow");
  if (!row) return null;
  const [{ content }, users] = await Promise.all([
    decodeProjectWorkflow(row, null),
    share.created_by ? fetchAuthUsersById(service, [share.created_by]) : null,
  ]);
  const name = toNamed(users?.get(share.created_by as string)).full_name?.trim();
  return { workflow: content, sharedBy: name && !name.includes("@") ? name : null };
}
