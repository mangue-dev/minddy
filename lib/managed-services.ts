import { resolveDeploymentEdition } from "@/lib/env";
import { readPlatformApiKey } from "@/lib/platform-key";
import type { SharedAiSource } from "@/lib/shared-ai";
import { AI_MODEL_ROLES, type AiModelRole } from "@/lib/ai-surfaces";
import {
  INSTANCE_AI_PROVIDERS_ENV,
  instanceAiProvidersIn,
  instanceAiRoles,
  type InstanceAiProviderId,
} from "@/lib/instance-ai-providers";

export type { SharedAiSource };

/**
 * Capabilities operated by minddy, separate from the self-hosted core.
 *
 * Flags are voluntarily opt-in: an instance that copies secrets
 * or uses an OpenRouter key for its own purposes should not start
 * serving minddy quota or billing without a decision explicit. A
 * self-hosted key only ever becomes the instance AI (MIN-860): a shared
 * provider with no plan, quota or billing attached. Its keys may come from
 * several providers (MIN-852, `lib/instance-ai-providers.ts`).
 */
export interface ManagedServiceEnvironment {
  [key: string]: string | undefined;
  MINDDY_EDITION?: string;
  MINDDY_MANAGED_BILLING?: string;
  MINDDY_MANAGED_AI?: string;
  MINDDY_MANAGED_FORGE?: string;
  MINDDY_FORGE_RELAY_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_ID_CLOUD?: string;
  STRIPE_PRICE_ID_CLOUD_YEARLY?: string;
  OPENROUTER_API_KEY?: string;
  /** A key of the instance AI on a self-hosted instance (MIN-852); unused on Cloud. */
  /** Providers added in Administration → AI (`MINDDY_INSTANCE_AI_PROVIDERS`). */
  MINDDY_INSTANCE_AI_PROVIDERS?: string;
  OPENROUTER_MANAGEMENT_KEY?: string;
  /** Former name of the management key, still read so a deployment keeps working. */
  OPENROUTER_PROVISIONING_KEY?: string;
}

/**
 * How managed AI pays OpenRouter (MIN-761). `per_user`: every billed call uses
 * an OpenRouter key issued for its account and capped at its included usage.
 * `shared`: the single `OPENROUTER_API_KEY`, capped only by Minddy's pre-flight.
 */
export type ManagedAiKeyMode = "per_user" | "shared";

export interface ManagedServices {
  billing: boolean;
  /**
   * Minddy Cloud's plan AI: quota, billing and per-account keys. Every budget
   * check reads this flag, never `sharedAi`, so the instance AI never inherits
   * a Cloud quota.
   */
  ai: boolean;
  /** The shared AI of the instance, if any: the plan AI or the instance AI. */
  sharedAi: SharedAiSource | null;
  /**
   * The providers the shared AI runs on, in preference order (MIN-852): the
   * plan AI's OpenRouter, or each provider of the instance AI whose key is
   * set. Empty without shared AI.
   */
  aiProviders: InstanceAiProviderId[];
  forge: boolean;
  /** Meaningful only when `ai` is on. */
  aiKeyMode: ManagedAiKeyMode;
}

function enabled(value: string | undefined): boolean {
  return value === "1";
}

/** All Stripe settings actually used by Checkout and the webhook. */
export function hasManagedBillingConfiguration(env: ManagedServiceEnvironment): boolean {
  return Boolean(
    env.STRIPE_SECRET_KEY &&
      env.STRIPE_WEBHOOK_SECRET &&
      env.STRIPE_PRICE_ID_CLOUD &&
      env.STRIPE_PRICE_ID_CLOUD_YEARLY,
  );
}

export function resolveManagedServices(env: ManagedServiceEnvironment): ManagedServices {
  const cloud = resolveDeploymentEdition(env) === "cloud";
  const billing = cloud && enabled(env.MINDDY_MANAGED_BILLING) && hasManagedBillingConfiguration(env);
  const managementKey = Boolean(
    env.OPENROUTER_MANAGEMENT_KEY?.trim() || env.OPENROUTER_PROVISIONING_KEY?.trim(),
  );
  const planAi = cloud && enabled(env.MINDDY_MANAGED_AI) && Boolean(env.OPENROUTER_API_KEY);
  // On a self-hosted instance a provider is the decision: an administrator
  // adds one or more in Administration → AI (or OpenRouter's key in the
  // environment file) to share AI with every account. Without any, each account brings its own
  // provider.
  const instanceProviders = cloud ? [] : instanceAiProvidersIn(env);
  const instanceAi = instanceProviders.length > 0;
  return {
    billing,
    ai: planAi,
    sharedAi: planAi ? "cloud_plan" : instanceAi ? "instance" : null,
    aiProviders: planAi ? ["openrouter"] : instanceProviders,
    // Billed plans always use per-account keys: without a management key the
    // billed calls fail closed rather than fall back to the uncapped shared
    // key. A management key alone (preview) opts into the same mode.
    aiKeyMode: cloud && (billing || managementKey) ? "per_user" : "shared",
    // The managed forge relay (docs/managed-forge-relay-plan.md): the Cloud
    // deployment operates the GitHub App / GitLab OAuth relay for opting-in
    // self-hosted instances. Active only with the explicit flag AND a
    // configured relay control-plane URL.
    forge: cloud && enabled(env.MINDDY_MANAGED_FORGE) && Boolean(env.MINDDY_FORGE_RELAY_URL?.trim()),
  };
}

export function managedServices(): ManagedServices {
  return resolveManagedServices({
    MINDDY_EDITION: process.env.MINDDY_EDITION,
    MINDDY_MANAGED_BILLING: process.env.MINDDY_MANAGED_BILLING,
    MINDDY_MANAGED_AI: process.env.MINDDY_MANAGED_AI,
    MINDDY_MANAGED_FORGE: process.env.MINDDY_MANAGED_FORGE,
    MINDDY_FORGE_RELAY_URL: process.env.MINDDY_FORGE_RELAY_URL,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_PRICE_ID_CLOUD: process.env.STRIPE_PRICE_ID_CLOUD,
    STRIPE_PRICE_ID_CLOUD_YEARLY: process.env.STRIPE_PRICE_ID_CLOUD_YEARLY,
    OPENROUTER_API_KEY: readPlatformApiKey(),
    [INSTANCE_AI_PROVIDERS_ENV]: process.env[INSTANCE_AI_PROVIDERS_ENV],
    OPENROUTER_MANAGEMENT_KEY: process.env.OPENROUTER_MANAGEMENT_KEY,
    OPENROUTER_PROVISIONING_KEY: process.env.OPENROUTER_PROVISIONING_KEY,
  });
}

export function isManagedBillingEnabled(): boolean {
  return managedServices().billing;
}

export function isManagedAiEnabled(): boolean {
  return managedServices().ai;
}

/** The shared AI of this instance (MIN-860), or `null` when there is none. */
export function sharedAiSource(): SharedAiSource | null {
  return managedServices().sharedAi;
}

/** True when every account is offered a shared provider: plan AI or instance AI. */
/** The providers the shared AI runs on, in preference order (MIN-852). */
export function sharedAiProviders(): InstanceAiProviderId[] {
  return managedServices().aiProviders;
}

/**
 * The model roles the shared AI runs (MIN-1182): every role for minddy
 * Cloud's plan AI, the roles its providers offer for an instance AI, none
 * without a shared AI.
 */
export function sharedAiRoles(): AiModelRole[] {
  const services = managedServices();
  if (services.sharedAi === "cloud_plan") return [...AI_MODEL_ROLES];
  return services.sharedAi === "instance" ? instanceAiRoles(services.aiProviders) : [];
}

export function isSharedAiEnabled(): boolean {
  return managedServices().sharedAi !== null;
}

export function managedAiKeyMode(): ManagedAiKeyMode {
  return managedServices().aiKeyMode;
}

export function isManagedForgeEnabled(): boolean {
  return managedServices().forge;
}
