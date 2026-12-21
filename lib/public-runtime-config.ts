import type { AiModelRole } from "@/lib/ai-surfaces";
import type { PublicReachability } from "@/lib/capabilities";
import type { AppEnv, DeploymentEdition } from "@/lib/env";

/** Public settings supplied by the running minddy instance to every browser. */
export interface PublicRuntimeConfig {
  appUrl: string;
  /**
   * minddy Cloud or a self-hosted instance (MIN-849): the auth screens name
   * the server they sign in to everywhere but on minddy Cloud.
   */
  edition: DeploymentEdition;
  /**
   * Production, preview or development, as the server resolved it at runtime
   * (MIN-1235): client code cannot read `MINDDY_APP_ENV`. Absent from an
   * older instance: the browser falls back to its build-time value.
   */
  appEnv?: AppEnv;
  supabaseUrl: string;
  supabaseAnonKey: string;
  /** Declared Supabase project ref for a custom API domain (MIN-960), or null. */
  supabaseProjectRef: string | null;
  siteName: string;
  contactEmail: string;
  productFeedbackIntegrationEnabled: boolean;
  documentationFeedbackIntegrationEnabled: boolean;
  productFeedbackUrl: string | null;
  posthog: {
    key: string | null;
    host: string | null;
    allowLocalhost: boolean;
    errorTracking: boolean;
    /** Enable only after the PostHog project accepts server-hashed events. */
    cookieless?: boolean;
  };
  vapidPublicKey: string | null;
  /**
   * Who can open `appUrl` (MIN-867). Absent from an instance older than this
   * field, which the interface reads as public.
   */
  publicReachability?: PublicReachability;
  /**
   * The desktop app's own local instance, where administrators need no second
   * factor (`lib/local-owner-admin.ts`). Two-factor authentication is not
   * offered there (MIN-1164). Absent from an older instance: not waived.
   */
  secondFactorWaived?: boolean;
  /**
   * Sign-ups are closed whatever Supabase Auth says: the desktop app's own
   * local instance has one account, its owner's, which the app created
   * (MIN-1163). Absent from an older instance: Auth decides.
   */
  signupsClosed?: boolean;
  /**
   * Whether the instance sends product email (MIN-1217): the onboarding email,
   * usage alerts and announcements. Absent from an older instance: it does not.
   */
  productEmailEnabled?: boolean;
  /** `roles`: the model roles the instance AI runs (MIN-1182), on `instanceAi` only. */
  capabilities: Record<string, { state: string; configured: boolean; roles?: readonly AiModelRole[] }>;
}
