/**
 * Which deployment environment the app is running in, and the accent colors
 * used to make each one visually distinct (favicon + env badge).
 *
 * A server outside Vercel declares it at runtime with `MINDDY_APP_ENV`
 * (MIN-1235): one image serves preview and production, so the value cannot be
 * baked in at build. The server reads it on each call, and the browser
 * receives it through the runtime configuration (`setBrowserAppEnv`).
 *
 * Without it, `VERCEL_ENV` decides on Vercel: it is a server-only system var,
 * so `next.config.mjs` bridges it into the public `NEXT_PUBLIC_VERCEL_ENV` for
 * client code. Neither is set during local `next dev`, so that case resolves
 * to "development", and any other Node production server to "production".
 *
 *   production  → neutral (no badge)   www.minddy.app
 *   preview     → blue                 preview.minddy.app
 *   development → pink                 localhost
 */
export type AppEnv = "production" | "preview" | "development";

const APP_ENVS: readonly AppEnv[] = ["production", "preview", "development"];

export interface AppEnvironment {
  MINDDY_APP_ENV?: string;
  NEXT_PUBLIC_VERCEL_ENV?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
}

/** The product edition selected by Cloud Ops or a self-hosted operator. */
export type DeploymentEdition = "cloud" | "self-hosted";

export interface DeploymentEditionEnvironment {
  MINDDY_EDITION?: string;
}

export interface LegacyCloudDiagnosticEnvironment extends DeploymentEditionEnvironment {
  MINDDY_PUBLIC_APP_URL?: string;
  VERCEL?: string;
}

/**
 * Resolves the edition without consulting a hostname, Vercel metadata, or
 * another hosting characteristic. Omitting the variable is intentionally the
 * conservative self-hosted configuration.
 */
export function resolveDeploymentEdition(
  env: DeploymentEditionEnvironment,
): DeploymentEdition {
  const value = env.MINDDY_EDITION?.trim();
  if (!value || value === "self-hosted") return "self-hosted";
  if (value === "cloud") return "cloud";
  throw new Error(
    `Invalid MINDDY_EDITION=${JSON.stringify(value)}; expected cloud or self-hosted.`,
  );
}

/** Server-side edition of the running instance. */
export function getDeploymentEdition(): DeploymentEdition {
  return resolveDeploymentEdition({ MINDDY_EDITION: process.env.MINDDY_EDITION });
}

/**
 * Temporary migration diagnostic for the former Cloud deployment shape. It
 * never changes the edition or enables a capability; it only tells Cloud Ops
 * to set the explicit replacement before a deployment loses its legacy defaults.
 */
export function legacyCloudProfileDiagnostic(
  env: LegacyCloudDiagnosticEnvironment,
): string | null {
  if (env.MINDDY_EDITION?.trim() || env.VERCEL?.trim() !== "1") return null;
  try {
    const host = new URL(env.MINDDY_PUBLIC_APP_URL ?? "").hostname.toLowerCase();
    if (host === "minddy.app" || host.endsWith(".minddy.app")) {
      return "MINDDY_EDITION is unset on a legacy Minddy Cloud-shaped deployment; set MINDDY_EDITION=cloud explicitly.";
    }
  } catch {
    // An absent or invalid public URL is handled by the public-site validation.
  }
  return null;
}

/**
 * Pure resolution: an explicit `MINDDY_APP_ENV` wins, then Vercel refines
 * production/preview, and Node covers any other host. An unknown explicit
 * value throws, as `MINDDY_EDITION` does: the runtime configuration resolves
 * it at startup, so a typo stops the instance before it serves anything.
 */
export function resolveAppEnv(env: AppEnvironment): AppEnv {
  const explicit = env.MINDDY_APP_ENV?.trim();
  if (explicit) {
    if ((APP_ENVS as readonly string[]).includes(explicit)) return explicit as AppEnv;
    throw new Error(
      `Invalid MINDDY_APP_ENV=${JSON.stringify(explicit)}; expected production, preview or development.`,
    );
  }
  const v = env.NEXT_PUBLIC_VERCEL_ENV ?? env.VERCEL_ENV;
  if (v === "production") return "production";
  if (v === "preview") return "preview";
  if (env.NODE_ENV === "production") return "production";
  return "development";
}

/**
 * The environment the browser received from the server's runtime
 * configuration. Client bundles cannot read `MINDDY_APP_ENV`, which is not a
 * build-time variable; `RuntimeConfigProvider` stores it here before any
 * descendant renders, so hydration reads the value the server rendered with.
 */
let browserAppEnv: AppEnv | null = null;

export function setBrowserAppEnv(appEnv: AppEnv | undefined): void {
  if (appEnv && (APP_ENVS as readonly string[]).includes(appEnv)) browserAppEnv = appEnv;
}

export function getAppEnv(): AppEnv {
  if (typeof window !== "undefined" && browserAppEnv) return browserAppEnv;
  return resolveAppEnv({
    MINDDY_APP_ENV: process.env.MINDDY_APP_ENV,
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    NODE_ENV: process.env.NODE_ENV,
  });
}

/**
 * The public production site. Preview pages link here with an absolute URL:
 * a relative link would stay on the preview deployment.
 */
export const PRODUCTION_SITE_ORIGIN = "https://www.minddy.app";

/**
 * Preview (preview.minddy.app) is a team-only test environment with its own
 * database and closed sign-ups (MIN-766). The interface says so; Auth's
 * `DISABLE_SIGNUP` remains the actual closure.
 */
export function isPreviewEnv(): boolean {
  return getAppEnv() === "preview";
}

/** Pure resolution of a sign-up link: preview sends it to the production site. */
export function resolveSignupHref(appEnv: AppEnv, path = "/signup"): string {
  return appEnv === "preview" ? `${PRODUCTION_SITE_ORIGIN}${path}` : path;
}

/** Destination of a sign-up call to action in the running environment. */
export function signupHref(path = "/signup"): string {
  return resolveSignupHref(getAppEnv(), path);
}

/**
 * Favicon mark colors per environment, one value for light browser chrome and
 * one for dark (the generated icon embeds a `prefers-color-scheme` rule). Used
 * by app/icon.tsx. Production keeps the neutral near-black / near-white mark.
 */
export const FAVICON_COLORS: Record<AppEnv, { light: string; dark: string }> = {
  production: { light: "#0a0a0a", dark: "#fafafa" },
  preview: { light: "#2563eb", dark: "#60a5fa" }, // blue-600 / blue-400
  development: { light: "#db2777", dark: "#f472b6" }, // pink-600 / pink-400
};

/**
 * Tailwind text-color classes that tint the brand logo mark to match the
 * current environment (the mark is `fill="currentColor"`). Empty in production
 * so the logo keeps its inherited color; blue in preview, pink locally — same
 * hues as FAVICON_COLORS, with the lighter shade for dark mode.
 */
export const ENV_LOGO_TINT: Record<AppEnv, string> = {
  production: "",
  preview: "text-blue-600 dark:text-blue-400",
  development: "text-pink-600 dark:text-pink-400",
};
