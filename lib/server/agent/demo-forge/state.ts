import "server-only";

import type { RepoProviderId } from "@/lib/repo-providers";
import { getServiceClient } from "@/lib/supabase-service";
import { getEncryptedStore } from "@/lib/server/encryption/registry";
import type { Encrypted } from "@/lib/server/encryption/store";
import { assertDemoForgeEnabled, isDemoConnectionSource } from "@/lib/server/git/demo-forge-flag";
import { ForgeApiError } from "../forge-error";
import type { DemoRepoHandle, DemoStore } from "./engine";
import { seedDemoRepository } from "./fixtures";
import { DEMO_STATE_VERSION, demoRepositoryFor, type DemoRepoState } from "./model";

/**
 * Where a demo repository's state lives (MIN-1094): one row of
 * `demo_forge_repositories` per repository of a demo connection, holding the
 * whole document, sealed under the connection owner's key like the rest of
 * their content. Only the service role reads the table.
 *
 * The document is created on first read, from the fixtures: linking a demo
 * repository and sweeping its pull requests is what fills it. Deleting the
 * connection deletes its rows (foreign key cascade).
 *
 * Writes are optimistic: a write applies its change to the document it read
 * and saves only if `revision` has not moved, otherwise it reads again and
 * retries, so two gestures at the same moment never lose one another.
 */

const TABLE = "demo_forge_repositories";
const WRITE_ATTEMPTS = 5;

interface DemoConnection {
  id: string;
  user_id: string;
  provider: string;
  source: string | null;
  account_login: string | null;
}

interface StateRow {
  id: string;
  encrypted_content: string;
  revision: number;
}

function context(userId: string, connectionId: string, externalRepoId: string) {
  return {
    scope: { kind: "user" as const, id: userId },
    table: TABLE,
    column: "encrypted_content",
    rowId: JSON.stringify([connectionId, externalRepoId]),
  };
}

async function loadConnection(connectionId: string): Promise<DemoConnection | null> {
  const { data, error } = await getServiceClient()
    .from("git_connections")
    .select("id, user_id, provider, source, account_login")
    .eq("id", connectionId)
    .maybeSingle();
  if (error) throw new Error("Unable to read the demo connection");
  return (data as DemoConnection | null) ?? null;
}

async function readRow(connectionId: string, externalRepoId: string): Promise<StateRow | null> {
  const { data, error } = await getServiceClient()
    .from("demo_forge_repositories")
    .select("id, encrypted_content, revision")
    .eq("connection_id", connectionId)
    .eq("external_repo_id", externalRepoId)
    .maybeSingle();
  if (error) throw new Error("Unable to read the demo repository");
  return (data as StateRow | null) ?? null;
}

export const databaseDemoStore: DemoStore = {
  async open({ connectionId, provider, repoFullName }) {
    assertDemoForgeEnabled();
    const connection = await loadConnection(connectionId);
    const repository = connection?.account_login
      ? demoRepositoryFor(connection.account_login, repoFullName) : null;
    if (!connection || !isDemoConnectionSource(connection.source) ||
        connection.provider !== provider || !repository) {
      throw new ForgeApiError("Not Found", 404);
    }
    const userId = connection.user_id;
    const externalRepoId = repository.externalRepoId;
    const cryptoContext = context(userId, connectionId, externalRepoId);
    const store = getEncryptedStore();

    const decode = async (row: StateRow): Promise<DemoRepoState> => {
      const state = await store.decrypt(row.encrypted_content as Encrypted<DemoRepoState>, cryptoContext);
      if (state.version !== DEMO_STATE_VERSION) throw new Error("Unsupported demo repository version");
      return state;
    };

    /** The row, created from the fixtures the first time. */
    const ensureRow = async (): Promise<StateRow> => {
      const existing = await readRow(connectionId, externalRepoId);
      if (existing) return existing;
      const seeded = seedDemoRepository({ provider: provider as RepoProviderId, repoFullName, now: Date.now() });
      const ciphertext = await store.encrypt(seeded, cryptoContext);
      const { error } = await getServiceClient().from("demo_forge_repositories").upsert({
        connection_id: connectionId,
        user_id: userId,
        external_repo_id: externalRepoId,
        encrypted_content: ciphertext,
        encryption_version: store.versionOf(ciphertext),
        revision: 0,
      }, { onConflict: "connection_id,external_repo_id", ignoreDuplicates: true });
      if (error) throw new Error("Unable to create the demo repository");
      const created = await readRow(connectionId, externalRepoId);
      if (!created) throw new Error("Unable to create the demo repository");
      return created;
    };

    const handle: DemoRepoHandle = {
      accountLogin: connection.account_login!,
      async read() {
        return decode(await ensureRow());
      },
      async update(mutate) {
        for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt += 1) {
          const row = await ensureRow();
          const state = await decode(row);
          const result = mutate(state);
          const ciphertext = await store.encrypt(state, cryptoContext);
          const { data, error } = await getServiceClient()
            .from("demo_forge_repositories")
            .update({
              encrypted_content: ciphertext,
              encryption_version: store.versionOf(ciphertext),
              revision: row.revision + 1,
              updated_at: new Date().toISOString(),
            })
            .eq("id", row.id)
            .eq("revision", row.revision)
            .select("id");
          if (error) throw new Error("Unable to save the demo repository");
          if ((data ?? []).length === 1) return result;
        }
        throw new ForgeApiError("The demo repository is busy, try again", 409);
      },
    };
    return handle;
  },
};

/**
 * Forgets a demo repository: the next read starts again from the fixtures.
 * Unlinking it from its last project calls this.
 */
export async function deleteDemoRepositoryState(connectionId: string, externalRepoId: string): Promise<void> {
  const { error } = await getServiceClient()
    .from("demo_forge_repositories")
    .delete()
    .eq("connection_id", connectionId)
    .eq("external_repo_id", externalRepoId);
  if (error) throw new Error("Unable to delete the demo repository");
}

/** Runs `mutate` on a demo repository's state, outside any pull request. */
export async function updateDemoRepository<T>(opts: {
  connectionId: string;
  provider: RepoProviderId;
  repoFullName: string;
  mutate: (state: DemoRepoState) => T;
}): Promise<T> {
  const handle = await databaseDemoStore.open(opts);
  return handle.update(opts.mutate);
}
