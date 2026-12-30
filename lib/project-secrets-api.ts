"use client";

import { apiErrorCode, HttpResponseError } from "./backend-availability";
import { fetchClientRead } from "./client-read";
import type { ProjectSecret, ProjectSecretsView, SecretEvent } from "./project-secrets";

/** Kept in memory only: the names say what a project holds (lib/query-provider.tsx). */
export const projectSecretsKey = (projectId: string) => ["project-secrets", projectId] as const;
export const secretEventsKey = (projectId: string, secretId: string) =>
  [...projectSecretsKey(projectId), secretId, "events"] as const;

const url = (projectId: string, path = "") => `/api/projects/${projectId}/secrets${path}`;

async function checked(response: Response): Promise<Response> {
  if (response.ok) return response;
  const data: unknown = await response.json().catch(() => null);
  throw new HttpResponseError((data as { error?: string } | null)?.error || "Request failed", response.status, apiErrorCode(data));
}

const send = (method: string, body: unknown): RequestInit =>
  ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** Base64 without spreading 256 KB into the arguments of one call. */
function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return btoa(binary);
}

async function fetchProjectSecrets(projectId: string, signal?: AbortSignal): Promise<ProjectSecretsView> {
  return (await checked(await fetchClientRead(url(projectId), { signal }))).json() as Promise<ProjectSecretsView>;
}

export const projectSecretsQueryOptions = (projectId: string) => ({
  queryKey: projectSecretsKey(projectId),
  queryFn: ({ signal }: { signal: AbortSignal }) => fetchProjectSecrets(projectId, signal),
});

export async function createSecretApi(projectId: string,
  secret: { name: string; note: string; fileName: string | null; value: Uint8Array }): Promise<ProjectSecret> {
  return (await checked(await fetch(url(projectId), send("POST", { ...secret, value: base64(secret.value) })))).json() as Promise<ProjectSecret>;
}

export async function updateSecretApi(secret: ProjectSecret, details: { name: string; note: string }): Promise<void> {
  await checked(await fetch(url(secret.projectId, `/${secret.id}`), send("PATCH", details)));
}

export async function writeSecretValueApi(secret: ProjectSecret, value: Uint8Array, fileName: string | null): Promise<void> {
  await checked(await fetch(url(secret.projectId, `/${secret.id}/value`),
    send("PUT", { value: base64(value), fileName, revision: secret.revision })));
}

/** The value's bytes, for the caller's own state: never put them in the query cache. */
export async function readSecretValueApi(secret: ProjectSecret): Promise<Uint8Array<ArrayBuffer>> {
  const response = await checked(await fetch(url(secret.projectId, `/${secret.id}/value`), { method: "POST" }));
  return new Uint8Array(await response.arrayBuffer());
}

export async function deleteSecretApi(secret: ProjectSecret): Promise<void> {
  await checked(await fetch(url(secret.projectId, `/${secret.id}`), { method: "DELETE" }));
}

export async function fetchSecretEventsApi(secret: ProjectSecret, signal?: AbortSignal): Promise<SecretEvent[]> {
  return (await checked(await fetchClientRead(url(secret.projectId, `/${secret.id}/events`), { signal }))).json() as Promise<SecretEvent[]>;
}

export async function setSecretAccessApi(projectId: string, userId: string, allowed: boolean): Promise<void> {
  await checked(await fetch(url(projectId, "/access"), send("PUT", { userId, allowed })));
}
