import "server-only";

import { resolveCapabilities, resolvePublicReachability } from "@/lib/capabilities";
import { resolveAppEnv, resolveDeploymentEdition } from "@/lib/env";
import { resolveLocalOwnerAdmin } from "@/lib/local-owner-admin";
import type { PublicRuntimeConfig } from "@/lib/public-runtime-config";
import { resolveProductEmailEnabled } from "@/lib/product-email-config";
import { declaredSupabaseProjectRef } from "@/lib/supabase-project-ref";
import { webPushPublicKey } from "@/lib/web-push-config";

export type RuntimeConfigEnvironment = Record<string, string | undefined>;

export interface RuntimeConfig {
  public: PublicRuntimeConfig;
}

function required(env: RuntimeConfigEnvironment, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing required runtime configuration: ${name}`);
  return value;
}

function origin(value: string, name: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid ${name}: expected an absolute http(s) origin`);
  }
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(`Invalid ${name}: expected an absolute http(s) origin without path, query or credentials`);
  }
  return parsed.origin;
}

function optionalUrl(value: string | undefined, name: string): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password
    ) {
      throw new Error();
    }
    return parsed.toString();
  } catch {
    throw new Error(`Invalid ${name}: expected an absolute http(s) URL without credentials`);
  }
}

/** The `role` claim of a legacy Supabase JWT key, or null for any other shape. */
function jwtRole(key: string): string | null {
  const parts = key.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload: unknown = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload && typeof payload === "object" && "role" in payload && typeof payload.role === "string"
      ? payload.role
      : null;
  } catch {
    return null;
  }
}

/**
 * The public Supabase key is served to every visitor. Swapping it with the
 * service key in the installer would publish a key that bypasses every
 * policy (MIN-1106): refuse a secret key, a JWT for another role, or the
 * service key itself.
 */
function publicSupabaseKey(env: RuntimeConfigEnvironment): string {
  const key = required(env, "MINDDY_PUBLIC_SUPABASE_ANON_KEY");
  const role = jwtRole(key);
  if (
    key.startsWith("sb_secret_") ||
    (role !== null && role !== "anon") ||
    key === env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  ) {
    throw new Error(
      "Invalid MINDDY_PUBLIC_SUPABASE_ANON_KEY: expected the public anon key, not the service key",
    );
  }
  return key;
}

/**
 * Validates operator-controlled settings at process start and exposes only the
 * browser-safe projection. No server secret is copied into this object.
 */
export function resolveRuntimeConfig(env: RuntimeConfigEnvironment): RuntimeConfig {
  const appUrl = origin(required(env, "MINDDY_PUBLIC_APP_URL"), "MINDDY_PUBLIC_APP_URL");
  const supabaseUrl = origin(
    required(env, "MINDDY_PUBLIC_SUPABASE_URL"),
    "MINDDY_PUBLIC_SUPABASE_URL",
  );
  const supabaseAnonKey = publicSupabaseKey(env);
  const supabaseProjectRef = declaredSupabaseProjectRef(env.MINDDY_PUBLIC_SUPABASE_PROJECT_REF);
  const siteName = env.MINDDY_PUBLIC_SITE_NAME?.trim() || "minddy";
  const contactEmail = env.MINDDY_PUBLIC_CONTACT_EMAIL?.trim() || `contact@${new URL(appUrl).hostname}`;
  const capabilities = resolveCapabilities(env);
  // In development the console stands in for application email: the server
  // "sends" invitations and board codes to its log (lib/server/members.ts,
  // lib/server/feedback/otp.ts), so the interface offers them too.
  if (env.EMAIL_PROVIDER?.trim() === "console" && env.NODE_ENV !== "production") {
    capabilities.transactionalEmail = { ...capabilities.transactionalEmail, state: "external", configured: true };
  }

  return {
    public: {
      appUrl,
      edition: resolveDeploymentEdition(env),
      appEnv: resolveAppEnv(env),
      supabaseUrl,
      supabaseAnonKey,
      supabaseProjectRef,
      siteName,
      contactEmail,
      productFeedbackIntegrationEnabled: !!env.MINDDY_FEEDBACK_KEY?.trim(),
      documentationFeedbackIntegrationEnabled: !!env.MINDDY_DOCUMENTATION_FEEDBACK_KEY?.trim(),
      productFeedbackUrl: optionalUrl(
        env.MINDDY_PUBLIC_PRODUCT_FEEDBACK_URL,
        "MINDDY_PUBLIC_PRODUCT_FEEDBACK_URL",
      ),
      posthog: {
        key: env.MINDDY_PUBLIC_POSTHOG_KEY?.trim() || null,
        host: env.MINDDY_PUBLIC_POSTHOG_HOST?.trim() || null,
        allowLocalhost: env.MINDDY_PUBLIC_POSTHOG_ALLOW_LOCALHOST === "1",
        // Error tracking is an explicit opt-in (MIN-542): exceptions leave for
        // PostHog only when the operator sets `1`, in addition to the key pair.
        errorTracking: env.MINDDY_PUBLIC_ERROR_TRACKING === "1",
        cookieless: env.MINDDY_PUBLIC_POSTHOG_COOKIELESS === "1",
      },
      vapidPublicKey: webPushPublicKey(env),
      publicReachability: resolvePublicReachability(env),
      secondFactorWaived: resolveLocalOwnerAdmin(env) === "active",
      signupsClosed: resolveLocalOwnerAdmin(env) === "active",
      productEmailEnabled: resolveProductEmailEnabled(env, capabilities.transactionalEmail.configured),
      capabilities: Object.fromEntries(
        Object.entries(capabilities).map(([id, capability]) => [id, {
          state: capability.state,
          configured: capability.configured,
          ...(capability.roles ? { roles: capability.roles } : {}),
        }]),
      ),
    },
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return resolveRuntimeConfig(process.env);
}

/** Throws during instrumentation, before a request can observe a broken instance. */
export function assertRuntimeConfig(): void {
  getRuntimeConfig();
}
