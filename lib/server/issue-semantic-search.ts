import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { stripModelSuffix } from "@/lib/ai-model-config";
import { indexVersion, similarityFloors } from "@/lib/server/embedding-profile";
import { resolveAiRuntime } from "@/lib/server/ai-runtime";
import { hasUsageBudget } from "@/lib/server/usage";
import { cosineSimilarity, requestEmbeddings } from "@/lib/server/embeddings";
import { loadProjectVectors, type ProjectVector } from "@/lib/server/issue-vector-cache";
import { issueStore } from "@/lib/server/issue-store";
import { getServiceClient } from "@/lib/supabase-service";
import { withSupabaseAbortSignal } from "@/lib/server/supabase-fetch";
import { resolveIssueIndexing } from "@/lib/smart-fill";
import { isSemanticQuery, normalizeSemanticQuery } from "@/lib/issue-semantic-query";

/**
 * SEMANTIC ISSUE SEARCH (MIN-718) — the MIN-717 issue index, queried by meaning.
 *
 * It returns ranked issue ids only. Every caller already holds the issues it
 * may show (its own candidate list, built under its permission, status and
 * exclusion rules) or reads them itself, and intersects these ids with it:
 * nothing here exposes a title or a snippet.
 *
 * - **Same index, same contract.** No second vector per issue. The query is
 *   embedded by the SEARCHING user's runtime for `issue_embedding_model`, and
 *   only vectors of that exact index version (`provider:model:dims`) are
 *   compared — an admin model change routes queries to the new version at
 *   once, and issues not reindexed yet stay reachable lexically.
 * - **Opt-out.** A user who turned off "Index issues" has refused embeddings:
 *   no query vector is created for them, and lexical search is all they get.
 * - **Cost.** One embedding call per distinct query, billed to the searching
 *   user under `issue_search`, after their budget check. The query vector is
 *   cached per user and per embedding target, so a repeated query, the same
 *   query from another picker or a model change never mix up or re-bill.
 * - **Speed (MIN-1366).** The embedding call dominates, so nothing waits for it
 *   needlessly: the account checks run together, and the vectors are read
 *   while the query is embedded, from the version this instance last saw for
 *   that model. `issue-vector-cache.ts` keeps them between searches.
 * - **Bounds.** At most 25 projects, 3,000 vectors each, a deadline that also
 *   aborts the reads still in flight, and the model's similarity floor. Any failure
 *   answers "unavailable": the picker keeps its lexical results.
 */

export type SemanticSearchStatus =
  | "ok"
  | "skipped_query"
  | "opted_out"
  | "budget_exhausted"
  | "unavailable"
  | "timeout";

export interface SemanticHit {
  id: string;
  project_id: string;
  score: number;
}

export const SEMANTIC_MAX_PROJECTS = 25;
const MAX_VECTORS_PER_PROJECT = 3_000;
const DEFAULT_DEADLINE_MS = 4_000;
const QUERY_CACHE_TTL_MS = 15 * 60_000;
const QUERY_CACHE_MAX = 500;

/** Query vectors by user, embedding target and normalized text. Per server instance. */
const queryCache = new Map<string, { vector: number[]; version: string; at: number }>();

/** Index version by embedding target: a model's dimension count is only known once it has answered. */
const targetVersions = new Map<string, string>();

/** Test hook: forget every cached query vector and known index version. */
export function clearSemanticQueryCache(): void {
  queryCache.clear();
  targetVersions.clear();
}

function cacheGet(key: string) {
  const hit = queryCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > QUERY_CACHE_TTL_MS) {
    queryCache.delete(key);
    return null;
  }
  // Refresh recency: the Map's insertion order is the eviction order.
  queryCache.delete(key);
  queryCache.set(key, hit);
  return hit;
}

function cacheSet(key: string, value: { vector: number[]; version: string }) {
  queryCache.set(key, { ...value, at: Date.now() });
  while (queryCache.size > QUERY_CACHE_MAX) {
    const oldest = queryCache.keys().next().value;
    if (oldest === undefined) break;
    queryCache.delete(oldest);
  }
}

async function enabledForUser(userId: string): Promise<SemanticSearchStatus | null> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error || !data.user) return "unavailable";
  if (!resolveIssueIndexing((data.user.user_metadata ?? {}) as Record<string, unknown>)) return "opted_out";
  return null;
}

interface QueryVector {
  vector: number[];
  version: string;
}

/**
 * The searching user's query vector, cached. Once every check allows the
 * embedding call, `onVersion` receives the index version it should answer in,
 * so the caller can start reading vectors meanwhile.
 */
async function queryVector(
  userId: string,
  query: string,
  onVersion: (version: string) => void,
): Promise<QueryVector | SemanticSearchStatus> {
  // Independent reads, answered together. Only the opt-out always decides;
  // a cached query needs no budget.
  const budget = hasUsageBudget(userId, "automations", "issue_embedding_model").catch(() => null);
  const [refused, runtime] = await Promise.all([
    enabledForUser(userId),
    resolveAiRuntime({ userId, modelKey: "issue_embedding_model", surface: "automations" }).catch(() => null),
  ]);
  if (refused) return refused;
  if (!runtime) return "unavailable";
  const target = `${runtime.provider}:${stripModelSuffix(runtime.model)}`;
  const key = `${userId}\u0000${target}\u0000${query}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  const allowed = await budget;
  if (allowed === null) return "unavailable";
  if (!allowed) return "budget_exhausted";
  const expected = targetVersions.get(target);
  if (expected) onVersion(expected);
  const batch = await requestEmbeddings([query], {
    modelKey: "issue_embedding_model",
    surface: "automations",
    feature: "issue_search",
    billedUserId: userId,
    record: { billTo: { userId } },
    dimensions: "any",
    xTitle: "Issue search",
    timeoutMs: 3_000,
  });
  const vector = batch?.vectors[0];
  if (!batch || !vector) return "unavailable";
  const value = { vector, version: indexVersion(batch.provider, batch.model, vector.length) };
  targetVersions.set(target, value.version);
  cacheSet(key, value);
  return value;
}

/** Rank every project's vectors of `version` against the query of that version. Pure over its inputs. */
export function rankHits(
  query: number[],
  version: string,
  rows: { issue_id: string; project_id: string; embedding: ArrayLike<number> }[],
): SemanticHit[] {
  const floor = similarityFloors(version).search;
  const hits: SemanticHit[] = [];
  for (const row of rows) {
    const score = cosineSimilarity(query, row.embedding);
    if (score !== null && score >= floor) {
      hits.push({ id: row.issue_id, project_id: row.project_id, score });
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/**
 * Semantic hits for `query` among `projectIds`, which the CALLER has already
 * established the user can read. Deleted issues are dropped before returning.
 * Never throws.
 */
export async function searchIssuesSemantically(input: {
  userId: string;
  query: string;
  projectIds: string[];
  limit?: number;
  deadlineMs?: number;
  service?: SupabaseClient;
}): Promise<{ status: SemanticSearchStatus; hits: SemanticHit[] }> {
  const query = normalizeSemanticQuery(input.query);
  if (!isSemanticQuery(query)) return { status: "skipped_query", hits: [] };
  const projectIds = [...new Set(input.projectIds)].slice(0, SEMANTIC_MAX_PROJECTS);
  if (projectIds.length === 0) return { status: "ok", hits: [] };
  const limit = Math.max(1, Math.min(input.limit ?? 10, 25));

  const work = async (): Promise<{ status: SemanticSearchStatus; hits: SemanticHit[] }> => {
    const service = input.service ?? getServiceClient();
    const reads = new Map<string, Promise<ProjectVector[][]>>();
    // One read per version: the early one is awaited again below. An unreadable
    // project yields nothing rather than failing the others, so a read whose
    // result ends up unused never rejects.
    const readVectors = (version: string) => {
      const read = reads.get(version) ?? Promise.all(projectIds.map((projectId) =>
        loadProjectVectors(service, projectId, version, MAX_VECTORS_PER_PROJECT).catch(() => [])
      ));
      reads.set(version, read);
      return read;
    };
    const vector = await queryVector(input.userId, query, (version) => void readVectors(version));
    if (typeof vector === "string") return { status: vector, hits: [] };
    const rows = (await readVectors(vector.version)).flat();
    const ranked = rankHits(vector.vector, vector.version, rows).slice(0, limit * 3);
    if (ranked.length === 0) return { status: "ok", hits: [] };
    // Trashed issues keep their vector (restoration needs nothing): drop them here.
    const { data, error } = await issueStore(service)
      .select("id")
      .in("project_id", projectIds)
      .in("id", ranked.map((hit) => hit.id))
      .is("deleted_at", null);
    if (error) return { status: "unavailable", hits: [] };
    const alive = new Set(((data ?? []) as { id: string }[]).map((row) => row.id));
    return { status: "ok", hits: ranked.filter((hit) => alive.has(hit.id)).slice(0, limit) };
  };

  // The deadline answers AND cancels: database reads still in flight are
  // aborted instead of running on for a result nobody will read.
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<{ status: SemanticSearchStatus; hits: SemanticHit[] }>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ status: "timeout", hits: [] });
    }, input.deadlineMs ?? DEFAULT_DEADLINE_MS);
  });
  try {
    return await Promise.race([withSupabaseAbortSignal(controller.signal, work), deadline]);
  } catch {
    return { status: "unavailable", hits: [] };
  } finally {
    clearTimeout(timer);
  }
}
