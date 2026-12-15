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
  roleOfUsageKey,
  roleUsageKey,
  type AiProviderChoice,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import { sharedAiRoles, sharedAiSource } from "@/lib/managed-services";
import { providerServesModelKey } from "@/lib/model-catalog-capability";
import { DatabaseOperationError } from "@/lib/server/failure-diagnostics";
import { effectiveInstanceUsagePlan } from "@/lib/server/instance-usage-plans";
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
 * On an instance with no shared AI, or for an account whose usage plan has
 * no access to it (MIN-864), a call type with no route has no provider: its
 * route reads `null`, never the shared provider, so no screen offers a
 * provider the account cannot use (MIN-862). A credential takes those
 * call types when it is connected (`routeUnservedUsages`).
 */

export type AiRoutes = Record<ByokModelKey, AiProviderChoice | null>;

/**
 * Whether the shared AI serves this account. On a self-hosted instance a
 * usage plan without access to the instance AI (MIN-864) takes it away: the
 * account then has only its own keys, as on an instance without shared AI. A
 * plan that cannot be read leaves the instance AI in place, as budget checks do.
 */
export async function sharedAiServesAccount(userId: string): Promise<boolean> {
  const shared = sharedAiSource();
  if (shared !== "instance") return shared !== null;
  try {
    return (await effectiveInstanceUsagePlan(userId))?.aiAccess !== false;
  } catch (err) {
    console.error("[ai-routes] usage plan unreadable, keeping the instance AI:", (err as Error).message);
    return true;
  }
}

/**
 * The model roles the shared AI runs for this account (MIN-1182): none when it
 * does not serve the account, and on an instance only the roles its providers
 * run, so Anthropic alone gives no embeddings and no speech to text. A role
 * outside this list has no provider until the account routes a key to it.
 */
async function sharedRolesFor(userId: string): Promise<ReadonlySet<AiModelRole>> {
  return new Set(await sharedAiServesAccount(userId) ? sharedAiRoles() : []);
}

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
 * The provider of every call type: the shared AI where no route exists and it
 * runs the call type's role, else `null` (`sharedRolesFor`).
 */
export async function getAiRoutes(userId: string): Promise<AiRoutes> {
  const [rows, keys, shared] = await Promise.all([readRoutes(userId), readKeys(userId), sharedRolesFor(userId)]);
  const providerByKey = new Map(keys.map((key) => [key.id, key.provider]));
  const routes = Object.fromEntries(
    BYOK_MODEL_KEYS.map((usageKey) => [usageKey, shared.has(roleOfUsageKey(usageKey)) ? SHARED_AI_PROVIDER : null]),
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

function optionsFor(keys: KeyRow[], usageKey: ByokModelKey, shared: ReadonlySet<AiModelRole>): AiProviderOption[] {
  return [
    ...(shared.has(roleOfUsageKey(usageKey)) ? [{ id: SHARED_AI_PROVIDER, label: sharedAiProviderLabel() }] : []),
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
  const [keys, shared] = await Promise.all([readKeys(userId), sharedRolesFor(userId)]);
  return optionsFor(keys, usageKey, shared);
}

/** Providers the account can choose for every call type, from one key read. */
export async function getAllAiProviderOptions(userId: string): Promise<Record<ByokModelKey, AiProviderOption[]>> {
  const [keys, shared] = await Promise.all([readKeys(userId), sharedRolesFor(userId)]);
  return Object.fromEntries(BYOK_MODEL_KEYS.map((usageKey) => [usageKey, optionsFor(keys, usageKey, shared)])) as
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
    if (!(await sharedAiServesAccount(userId))) {
      throw new AiRouteError("Your usage plan does not include the instance AI.");
    }
    if (!sharedAiRoles().includes(roleOfUsageKey(usageKey))) {
      throw new AiRouteError("The instance AI does not run this kind of model.");
    }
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
 * A call type the shared AI does not run for the account (none on the
 * instance, a usage plan without access, or a role no instance provider runs:
 * MIN-1182) has no provider at all: a newly connected credential takes every
 * such call type it can serve. What the shared AI runs stays on it until the
 * account chooses.
 */
export async function routeUnservedUsages(userId: string, provider: AgentProviderId): Promise<void> {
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
