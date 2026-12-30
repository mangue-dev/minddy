import "server-only";

import { secretDetailsSchema, type SecretDetails } from "@/lib/project-secrets";
import { auditDecryption } from "@/lib/server/encryption/audit";
import { hasDataRootKey } from "@/lib/server/encryption/local-key-wrapper";
import { getEncryptedStore } from "@/lib/server/encryption/registry";

/**
 * The codec of a project's secrets (MIN-1277), sealed under the project's key.
 *
 * Unlike the rest of a project's content, a secret has no clear form: it does
 * not wait for content encryption to be activated, and without a root key it is
 * neither written nor read. Each envelope is bound to its table, column and
 * secret, so one copied to another row does not open.
 */

const details = (projectId: string, secretId: string) => ({
  scope: { kind: "project" as const, id: projectId }, table: "project_secrets", column: "details", rowId: secretId,
});
const value = (projectId: string, secretId: string) => ({
  scope: { kind: "project" as const, id: projectId }, table: "project_secret_values", column: "value", rowId: secretId,
});

/** Whether this instance can hold secrets. */
export function canSealSecrets(): boolean {
  return hasDataRootKey();
}

function assertReady(): void {
  if (!canSealSecrets()) throw new Error("Secrets need the data root key");
}

export async function sealSecretDetails(projectId: string, secretId: string, content: SecretDetails): Promise<string> {
  assertReady();
  return getEncryptedStore().encrypt(content, details(projectId, secretId));
}

/** The caller must have checked that `actorId` has access to the project's secrets. */
export async function openSecretDetails(projectId: string, secretId: string, sealed: unknown,
  actorId: string): Promise<SecretDetails> {
  assertReady();
  const store = getEncryptedStore();
  const context = details(projectId, secretId);
  const parsed = secretDetailsSchema.safeParse(await store.decrypt(store.fromDatabase<unknown>(sealed), context));
  // The parser's own message would quote the secret's name.
  if (!parsed.success) throw new Error("Invalid secret details");
  auditDecryption(context, { actorId, reason: "repository_read" });
  return parsed.data;
}

export async function sealSecretValue(projectId: string, secretId: string, bytes: Uint8Array): Promise<string> {
  assertReady();
  return getEncryptedStore().encryptBytes(bytes, value(projectId, secretId));
}

/** The caller must hold the value from `read_project_secret_value`, which records the reading. */
export async function openSecretValue(projectId: string, secretId: string, sealed: unknown,
  actorId: string): Promise<Buffer> {
  assertReady();
  const store = getEncryptedStore();
  const context = value(projectId, secretId);
  const bytes = await store.decryptBytes(store.fromDatabase<Uint8Array>(sealed), context);
  auditDecryption(context, { actorId, reason: "repository_read" });
  return bytes;
}
