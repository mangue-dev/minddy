import "server-only";

import { createHash } from "node:crypto";
import { isMcpAgentId } from "@/lib/mcp-agents";
import { getServiceClient } from "@/lib/supabase-service";
import { decodeApiKeyContent, type StoredApiKey } from "./api-key-content";
import { captureServerEventAfter } from "./posthog";

/**
 * Usage analytics of the keys behind MCP clients (MIN-1189). `last_used_at`
 * only keeps the latest use, so a key's history was invisible: these helpers
 * add one `api_key_used` event per key and per UTC day, and name the agent
 * behind a key on MCP events. Nothing here runs before the response.
 */

/** The UTC day of a timestamp, `YYYY-MM-DD`; null for a missing or invalid one. */
export function utcDay(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : new Date(time).toISOString().slice(0, 10);
}

/** Whether a use at `now` is the key's first of its UTC day. */
export function isFirstUseOfDay(previousUse: string | null | undefined, now: string): boolean {
  const previousDay = utcDay(previousUse);
  return previousDay === null || previousDay < (utcDay(now) ?? "");
}

// Fixed namespace of the name-based ids below.
const USAGE_NAMESPACE = Buffer.from("6f1f3c3e5a0b4c7e9a51d2b8c4e7f019", "hex");

/**
 * A name-based (version 5) UUID for a key's day: requests racing on the first
 * use of the day send the same id, and PostHog keeps one event.
 */
export function dailyUsageEventId(keyId: string, day: string): string {
  const hash = createHash("sha1").update(USAGE_NAMESPACE).update(`api_key_used:${keyId}:${day}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const MAX_CACHED_AGENTS = 500;
const agents = new Map<string, string>();

/**
 * The agent behind a key, as an analytics dimension: a known agent id
 * (`claude`, `codex`, `cursor`…) or `other`. Never the key's name, which can
 * hold a folder or project name. Kept per process; null when the read fails.
 */
export async function analyticsAgentForKey(keyId: string): Promise<string | null> {
  const cached = agents.get(keyId);
  if (cached) return cached;
  const { data, error } = await getServiceClient()
    .from("api_keys")
    .select("*")
    .eq("id", keyId)
    .maybeSingle();
  if (error || !data) return null;
  const { agent } = await decodeApiKeyContent(data as StoredApiKey);
  const value = isMcpAgentId(agent) ? agent : "other";
  if (agents.size >= MAX_CACHED_AGENTS) {
    const oldest = agents.keys().next();
    if (!oldest.done) agents.delete(oldest.value);
  }
  agents.set(keyId, value);
  return value;
}

/**
 * Records the key's first use of the UTC day, after the response. `previousUse`
 * is the key's `last_used_at` read with the token, so the other uses of the
 * day cost nothing.
 */
export function recordApiKeyUse({ userId, keyId, previousUse, now }: {
  userId: string;
  keyId: string;
  previousUse: string | null;
  now: string;
}): void {
  if (!isFirstUseOfDay(previousUse, now)) return;
  const day = utcDay(now);
  if (!day) return;
  captureServerEventAfter(async () => ({
    distinctId: userId,
    event: "api_key_used",
    properties: {
      source: "mcp",
      agent: (await analyticsAgentForKey(keyId)) ?? "other",
      key_id: keyId,
      returning: previousUse !== null,
    },
    uuid: dailyUsageEventId(keyId, day),
  }));
}
