"use client";

import { trackEvent } from "./analytics";
import { apiErrorCode, HttpResponseError } from "./backend-availability";
import { fetchClientRead } from "./client-read";
import type { WorkflowPreview } from "./workflows/import";
import type { ProjectWorkflow, WorkflowContent } from "./workflows/schema";

async function parseJson<T>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new HttpResponseError((data as { error?: string } | null)?.error || "Request failed", response.status, apiErrorCode(data));
  }
  return data as T;
}

const url = (projectId: string, path = "") => `/api/projects/${projectId}/workflows${path}`;

const post = (body?: unknown): RequestInit => ({
  method: "POST",
  ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
});

export async function fetchProjectWorkflowsApi(projectId: string, signal?: AbortSignal): Promise<ProjectWorkflow[]> {
  return parseJson(await fetchClientRead(url(projectId), { signal }));
}

export async function previewWorkflowImportApi(
  projectId: string, source: { url: string } | { file: string; name: string },
): Promise<WorkflowPreview> {
  return parseJson(await fetch(url(projectId, "/import"), post(source)));
}

export async function addWorkflowApi(projectId: string, workflow: WorkflowContent): Promise<ProjectWorkflow> {
  trackEvent("workflow_imported", {});
  return parseJson(await fetch(url(projectId), post(workflow)));
}

export async function trashWorkflowApi(projectId: string, workflowId: string): Promise<void> {
  await parseJson(await fetch(url(projectId, `/${workflowId}`), { method: "DELETE" }));
}

export async function undoWorkflowApi(projectId: string, workflowId: string, version: number): Promise<ProjectWorkflow> {
  return parseJson(await fetch(url(projectId, `/${workflowId}/undo`), post({ version })));
}

export interface WorkflowShare {
  token: string;
  createdAt: string;
}

const readShare = async (response: Response) => (await parseJson<{ share: WorkflowShare | null }>(response)).share;

export async function fetchWorkflowShareApi(projectId: string, workflowId: string, signal?: AbortSignal): Promise<WorkflowShare | null> {
  return readShare(await fetchClientRead(url(projectId, `/${workflowId}/share`), { signal }));
}

export async function shareWorkflowApi(projectId: string, workflowId: string): Promise<WorkflowShare | null> {
  trackEvent("workflow_shared", {});
  return readShare(await fetch(url(projectId, `/${workflowId}/share`), post()));
}

export async function revokeWorkflowShareApi(projectId: string, workflowId: string): Promise<void> {
  await readShare(await fetch(url(projectId, `/${workflowId}/share`), { method: "DELETE" }));
}
