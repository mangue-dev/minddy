import "server-only";

import { getServiceClient } from "@/lib/supabase-service";
import {
  getAgentProvider,
  isKnownAgentProvider,
  type AgentProviderId,
} from "@/lib/agent-providers";
import {
  AI_MODEL_ROLES,
  BYOK_MODEL_KEYS,
  SHARED_AI_PROVIDER,
  ROLE_USAGE_KEYS,
  type AiModelRole,
  roleUsageKey,
  type AiProviderChoice,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { sharedAiSource } from "@/lib/managed-services";
import { providerServesModelKey } from "@/lib/model-catalog-capability";
import { DatabaseOperationError } from "@/lib/server/failure-diagnostics";
import type { AiProviderOption } from "@/lib/ai-provider-options";

/**
 * Which provider serves each AI call type of an account (MIN-826).
 *
 * A row of `user_ai_usage_routes` routes a call type (Numo conversations,
 * conversation titles, Smart Fill, transcription…) to one credential; no row
 * means the shared AI (Minddy Cloud's plan AI, or the instance AI of a
 * self-hosted instance, MIN-860). Every call type is independent: Numo conversations can
 * run on a personal key while their titles and everything else stay on
 * the shared AI.
 *
 * Since MIN-954 a route is chosen per model ROLE (LLM, embeddings, speech to
 * text): the role's call type holds the row, and every call type of the role
 * follows it. Rows saved for other call types before are ignored.
 *
 * On an instance with no shared AI, a call type with no route has no
 * provider: its route reads `null`, never the shared provider, so no screen
 * offers a provider that does not exist (MIN-862). A credential takes those
 * call types when it is connected (`routeUnservedUsages`).
 */

export type AiRoutes = Record<ByokModelKey, AiProviderChoice | null>;

interface KeyRow {
  id: string;
  provider: string;
  validated_at: string | null;
}

/** A validated server-side credential whose provider can serve the call type. */
function keyServesUsage(key: KeyRow, usageKey: ByokModelKey): key is KeyRow & { provider: AgentProviderId } {
  if (!isKnownAgentProvider(key.provider)) return false;
  return !!key.validated_at && providerServesModelKey(key.provider, usageKey);
}

async function readKeys(userId: string): Promise<KeyRow[]> {
  const { data, error, status } = await getServiceClient().from("user_ai_keys")
    .select("id, provider, validated_at").eq("user_id", userId);
  if (error) throw new DatabaseOperationError("read_ai_keys", error, status);
  return (data ?? []) as KeyRow[];
}

async function readRoutes(userId: string): Promise<Array<{ usage_key: ByokModelKey; ai_key_id: string }>> {
  const { data, error, status } = await getServiceClient().from("user_ai_usage_routes")
    .select("usage_key, ai_key_id").eq("user_id", userId);
  if (error) throw new DatabaseOperationError("read_ai_routes", error, status);
  return (data ?? []) as Array<{ usage_key: ByokModelKey; ai_key_id: string }>;
}

/**
 * The provider of every call type: the shared AI where no route exists, or
 * `null` on an instance that has none.
 */
export async function getAiRoutes(userId: string): Promise<AiRoutes> {
  const [rows, keys] = await Promise.all([readRoutes(userId), readKeys(userId)]);
  const providerByKey = new Map(keys.map((key) => [key.id, key.provider]));
  const unrouted = sharedAiSource() ? SHARED_AI_PROVIDER : null;
  const routes = Object.fromEntries(
    BYOK_MODEL_KEYS.map((usageKey) => [usageKey, unrouted]),
  ) as AiRoutes;
  for (const row of rows) {
    if (roleUsageKey(row.usage_key) !== row.usage_key) continue;
    const provider = providerByKey.get(row.ai_key_id);
    if (provider && isKnownAgentProvider(provider)) routes[row.usage_key] = provider;
  }
  for (const usageKey of BYOK_MODEL_KEYS) routes[usageKey] = routes[roleUsageKey(usageKey)];
  return routes;
}

/**
 * The shared provider's name in API answers. The interface shows its own
 * localized name (`ProviderOptionLabel`); this one is for logs and clients
 * that print the label as is. Only Minddy Cloud is called "minddy Cloud".
 */
function sharedAiProviderLabel(): string {
  return sharedAiSource() === "cloud_plan" ? "minddy Cloud" : "Instance AI";
}

function optionsFor(keys: KeyRow[], usageKey: ByokModelKey): AiProviderOption[] {
  return [
    ...(sharedAiSource() ? [{ id: SHARED_AI_PROVIDER, label: sharedAiProviderLabel() }] : []),
    ...keys.filter((key) => keyServesUsage(key, usageKey)).map((key) => ({
      id: key.provider as AgentProviderId,
      label: getAgentProvider(key.provider)?.label ?? key.provider,
    })),
  ];
}

/** Providers the account can choose for one call type: the shared AI, then its credentials. */
export async function getAiProviderOptions(
  userId: string,
  usageKey: ByokModelKey,
): Promise<AiProviderOption[]> {
  return optionsFor(await readKeys(userId), usageKey);
}

/** Providers the account can choose for every call type, from one key read. */
export async function getAllAiProviderOptions(userId: string): Promise<Record<ByokModelKey, AiProviderOption[]>> {
  const keys = await readKeys(userId);
  return Object.fromEntries(BYOK_MODEL_KEYS.map((usageKey) => [usageKey, optionsFor(keys, usageKey)])) as
    Record<ByokModelKey, AiProviderOption[]>;
}

export class AiRouteError extends Error {
  constructor(message: string, readonly status = 422) {
    super(message);
    this.name = "AiRouteError";
  }
}

/** Routes a call type to a provider; the shared AI removes the route. */
export async function setAiRoute(
  userId: string,
  usageKey: ByokModelKey,
  provider: AiProviderChoice,
): Promise<void> {
  usageKey = roleUsageKey(usageKey);
  const service = getServiceClient();
  if (provider === SHARED_AI_PROVIDER) {
    if (!sharedAiSource()) throw new AiRouteError("This instance has no shared AI.");
    const { error, status } = await service.from("user_ai_usage_routes")
      .delete().eq("user_id", userId).eq("usage_key", usageKey);
    if (error) throw new DatabaseOperationError("delete_ai_route", error, status);
    return;
  }
  const key = (await readKeys(userId)).find((entry) => entry.provider === provider);
  if (!key) throw new AiRouteError("Connect this provider before choosing it.");
  if (!keyServesUsage(key, usageKey)) throw new AiRouteError("This provider cannot serve this usage.");
  const { error, status } = await service.from("user_ai_usage_routes").upsert({
    user_id: userId, usage_key: usageKey, ai_key_id: key.id, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,usage_key" });
  if (error) throw new DatabaseOperationError("save_ai_route", error, status);
}

/**
 * On an instance without shared AI, a call type with no route has no
 * provider at all: a newly connected credential takes every call type still
 * unrouted that it can serve. With shared AI nothing moves until the account
 * chooses.
 */
export async function routeUnservedUsages(userId: string, provider: AgentProviderId): Promise<void> {
  if (sharedAiSource()) return;
  const [routes, keys] = await Promise.all([getAiRoutes(userId), readKeys(userId)]);
  const key = keys.find((entry) => entry.provider === provider);
  if (!key) return;
  const usageKeys = Object.values(ROLE_USAGE_KEYS).filter((usageKey) =>
    routes[usageKey] === null && keyServesUsage(key, usageKey));
  if (usageKeys.length === 0) return;
  const { error, status } = await getServiceClient().from("user_ai_usage_routes").upsert(
    usageKeys.map((usageKey) => ({ user_id: userId, usage_key: usageKey, ai_key_id: key.id })),
    { onConflict: "user_id,usage_key", ignoreDuplicates: true },
  );
  if (error) throw new DatabaseOperationError("save_ai_route", error, status);
}

/**
 * The model roles the account's own credentials serve: a role counts when its
 * route names a validated credential that can serve it, the same rule
 * `resolveAiRuntime` follows before it calls a provider.
 */
export async function rolesServedByOwnKeys(userId: string): Promise<Set<AiModelRole>> {
  const [rows, keys] = await Promise.all([readRoutes(userId), readKeys(userId)]);
  const keyById = new Map(keys.map((key) => [key.id, key]));
  const served = new Set<AiModelRole>();
  for (const role of AI_MODEL_ROLES) {
    const usageKey = ROLE_USAGE_KEYS[role];
    const route = rows.find((row) => row.usage_key === usageKey);
    const key = route ? keyById.get(route.ai_key_id) : undefined;
    if (key && keyServesUsage(key, usageKey)) served.add(role);
  }
  return served;
}

/** The call types each credential serves, for the key list. */
export async function routedUsagesByKey(userId: string): Promise<Map<string, ByokModelKey[]>> {
  const byKey = new Map<string, ByokModelKey[]>();
  for (const row of await readRoutes(userId)) {
    byKey.set(row.ai_key_id, [...(byKey.get(row.ai_key_id) ?? []), row.usage_key]);
  }
  return byKey;
}
