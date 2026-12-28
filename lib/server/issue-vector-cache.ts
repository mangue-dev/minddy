import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { listProjectEmbeddingVersions, readProjectEmbeddings } from "@/lib/server/issue-embedding-store";
import { int8Vector } from "@/lib/server/issue-vector-format";

/**
 * Issue vectors held in process memory between two searches (MIN-1366).
 *
 * Search compares a query with every vector of a project. Reading and
 * decrypting them all per query was, with the embedding call, what made it
 * slow. Each search now reads the project's manifest (issue ids and content
 * versions, no content) and loads only the vectors that are new or changed.
 *
 * - **Never stale.** The manifest is read on every search, so an edited issue
 *   is reloaded and a removed vector is dropped before anything is ranked. A
 *   content version changes whenever the text behind the vector does.
 * - **No access decision.** The caller has already established which projects
 *   the user can read; entries are keyed by project and index version.
 * - **Bounded.** Vectors are derived private content, so they stay in memory
 *   only, one byte per dimension: at most `MAX_BYTES` in all, least recently
 *   used projects first out, and dropped after `IDLE_TTL_MS` without a search.
 */

export interface ProjectVector {
  issue_id: string;
  project_id: string;
  embedding: Int8Array;
}

interface CachedVector {
  contentVersion: string;
  embedding: Int8Array;
}

interface Entry {
  vectors: Map<string, CachedVector>;
  bytes: number;
  timer: ReturnType<typeof setTimeout>;
}

const IDLE_TTL_MS = 10 * 60_000;
/** About 30,000 vectors of 1,536 dimensions. */
const MAX_BYTES = 48 * 1024 * 1024;
/** Ids per read: they travel in the URL, which proxies cap at about 8 KB. */
const READ_CHUNK = 100;
const READ_CONCURRENCY = 4;

const entries = new Map<string, Entry>();

function evict(key: string): void {
  const entry = entries.get(key);
  if (!entry) return;
  clearTimeout(entry.timer);
  entries.delete(key);
}

/** Test hook: forget every vector. */
export function clearIssueVectorCache(): void {
  for (const key of entries.keys()) evict(key);
}

/** Keep `vectors` as the most recently used entry, then make room. */
function remember(key: string, vectors: Map<string, CachedVector>, maxBytes: number): void {
  evict(key);
  let bytes = 0;
  for (const vector of vectors.values()) bytes += vector.embedding.byteLength;
  if (bytes === 0 || bytes > maxBytes) return;
  const timer = setTimeout(() => evict(key), IDLE_TTL_MS);
  timer.unref();
  entries.set(key, { vectors, bytes, timer });
  let total = 0;
  for (const entry of entries.values()) total += entry.bytes;
  for (const [oldest, entry] of entries) {
    if (total <= maxBytes) break;
    total -= entry.bytes;
    evict(oldest);
  }
}

/**
 * The vectors of one index version in a project, at most `maxRows` (the most
 * recently indexed ones). Rows that cannot be decoded are skipped, and tried
 * again by the next search.
 */
export async function loadProjectVectors(
  service: SupabaseClient,
  projectId: string,
  indexVersion: string,
  maxRows: number,
  maxBytes = MAX_BYTES,
): Promise<ProjectVector[]> {
  const key = `${projectId}\u0000${indexVersion}`;
  const manifest = await listProjectEmbeddingVersions(service, projectId, indexVersion, maxRows);
  const held = entries.get(key)?.vectors;
  const current = new Map<string, CachedVector>();
  const missing: string[] = [];
  for (const row of manifest) {
    const known = held?.get(row.issue_id);
    if (known && known.contentVersion === row.content_version) current.set(row.issue_id, known);
    else missing.push(row.issue_id);
  }

  let next = 0;
  const readChunks = async () => {
    while (next < missing.length) {
      const ids = missing.slice(next, next + READ_CHUNK);
      next += READ_CHUNK;
      for (const row of await readProjectEmbeddings(service, projectId, indexVersion, ids)) {
        current.set(row.issue_id, { contentVersion: row.content_version, embedding: int8Vector(row.embedding) });
      }
    }
  };
  const reads = await Promise.allSettled(Array.from({ length: READ_CONCURRENCY }, readChunks));

  // Keep what was read even when a chunk failed or the deadline aborted it:
  // the next search only has the rest to load.
  remember(key, current, maxBytes);
  const failed = reads.find((read) => read.status === "rejected");
  if (failed) throw failed.reason;
  return Array.from(current, ([issue_id, { embedding }]) => ({ issue_id, project_id: projectId, embedding }));
}
