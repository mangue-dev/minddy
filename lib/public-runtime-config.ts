import type { PublicReachability } from "@/lib/capabilities";

/** Public settings supplied by the running minddy instance to every browser. */
export interface PublicRuntimeConfig {
  appUrl: string;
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
  capabilities: Record<string, { state: string; configured: boolean }>;
}
