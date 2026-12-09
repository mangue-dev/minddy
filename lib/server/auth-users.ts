import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Live user resolution from Supabase Auth (auth.users) via the admin API — the
 * single source of truth for names/emails. No `profiles` mirror table: the
 * display name is read straight from the account's auth metadata, so it always
 * reflects what Supabase Auth shows.
 *
 * Server-only (uses the service-role client). Feed the returned
 * `{ email, full_name }` shape to `displayName()` from lib/display-name.ts.
 */

/** First non-empty string among the given metadata keys, else null. */
function pickString(meta: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const v = meta[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

/** Map an auth user to minddy's { email, full_name } display shape.
    Name: display_name → full_name → name.

    No avatar here on purpose: the picture is no longer an account field. Every
    account carries a generated mark, whose seed lives in its own table — see
    lib/server/avatar-seeds.ts. */
export function toNamed(
  user: User | null | undefined
): { email: string | null; full_name: string | null } {
  if (!user) return { email: null, full_name: null };
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    email: user.email ?? null,
    full_name: pickString(meta, ["display_name", "full_name", "name"]),
  };
}

// Identity cache (id → account) shared at the module level. Each
// `getUserById` is a round trip to the GoTrue admin API, and the same
// members are resolved on EACH loading of board / poll of notifications
// (me/board, notifications, members, invitations) — an N+1 recurring network.
// A short TTL is enough: names/avatars/emails rarely move, and Fluid Compute
// reuses the instance so the cache stays hot between requests. The 1st view
// pays for round trips; the following ones read the cache.
const IDENTITY_TTL_MS = 60_000;
const identityCache = new Map<string, { user: User; expires: number }>();

/**
 * Lookups already on their way to GoTrue, by id. Twenty people opening the
 * same project at once all miss the cache for the same members; without this
 * each of their requests asked GoTrue for every member, and the burst made
 * Auth unhealthy (sign-ins timed out, MIN-910). Concurrent requests now share
 * one lookup per id.
 */
const inFlight = new Map<string, Promise<User | null>>();

/**
 * Admin lookups this instance sends to GoTrue at the same time, whatever the
 * number of requests: enough to resolve a project's members quickly, few
 * enough that a burst queues here instead of on Auth.
 */
const GOTRUE_LOOKUP_CONCURRENCY = 8;
let lookupsRunning = 0;
const lookupQueue: Array<() => void> = [];

async function withLookupSlot<T>(run: () => Promise<T>): Promise<T> {
  if (lookupsRunning >= GOTRUE_LOOKUP_CONCURRENCY) {
    await new Promise<void>((resolve) => lookupQueue.push(resolve));
  } else {
    lookupsRunning++;
  }
  try {
    return await run();
  } finally {
    // The slot passes straight to the next waiter, so the count stays put.
    const next = lookupQueue.shift();
    if (next) next();
    else lookupsRunning--;
  }
}

function lookUpUser(service: SupabaseClient, id: string, fresh: boolean): Promise<User | null> {
  // A fresh read must not take an answer that left before the reader's
  // rename; it still shares its own lookup with those that come after it.
  const pending = fresh ? undefined : inFlight.get(id);
  if (pending) return pending;
  const lookup = withLookupSlot(async () => {
    const { data, error } = await service.auth.admin.getUserById(id);
    return error ? null : data.user;
  })
    .catch(() => null)
    .finally(() => {
      if (inFlight.get(id) === lookup) inFlight.delete(id);
    });
  inFlight.set(id, lookup);
  return lookup;
}

/**
 * Resolve auth users by id (best-effort; missing ids are skipped), served from
 * a short TTL memory cache. Only missing or expired ids reach the admin API,
 * at most `GOTRUE_LOOKUP_CONCURRENCY` at a time per instance, and a lookup
 * already in flight for an id is shared rather than repeated.
 *
 * `fresh` ids skip the cache: the reader's own account, whose name changes in
 * the browser straight through Supabase Auth, out of this cache's sight
 * (MIN-964).
 */
export async function fetchAuthUsersById(
  service: SupabaseClient,
  ids: string[],
  fresh: readonly string[] = [],
): Promise<Map<string, User>> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return new Map();

  const now = Date.now();
  const result = new Map<string, User>();
  const misses: string[] = [];
  for (const id of unique) {
    const hit = fresh.includes(id) ? undefined : identityCache.get(id);
    if (hit && hit.expires > now) {
      result.set(id, hit.user);
    } else {
      misses.push(id);
    }
  }

  if (misses.length > 0) {
    const fetched = await Promise.all(misses.map((id) => lookUpUser(service, id, fresh.includes(id))));
    const expires = Date.now() + IDENTITY_TTL_MS;
    for (const user of fetched) {
      if (!user) continue;
      identityCache.set(user.id, { user, expires });
      result.set(user.id, user);
    }
  }

  // Opportunistic pruning of stale entries to limit the cache size.
  if (identityCache.size > 2_000) {
    for (const [id, entry] of identityCache) {
      if (entry.expires <= now) identityCache.delete(id);
    }
  }

  return result;
}

/** Find an account by email via the admin API (pages through auth.users). */
export async function findAuthUserByEmail(
  service: SupabaseClient,
  email: string
): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  const maxPages = 50;
  for (let page = 1; page <= maxPages; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const match = data.users.find((u) => u.email?.toLowerCase() === normalized) ?? null;
    if (match) return match;
    if (data.users.length < 200) return null; // reached the last page
  }
  return null;
}
