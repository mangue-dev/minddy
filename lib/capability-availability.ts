import type { CapabilityId } from "@/lib/capabilities";

/**
 * The stable code of a refusal because this instance lacks a capability
 * (MIN-863). API routes return it in `code`, and Numo and MCP tools in their
 * error, so a client or an agent can say "not available on this instance"
 * rather than retry or report a failure.
 *
 * It lives in this dependency-free module so code that builds a refusal
 * when it loads still gets it where a test mocks `lib/server/capabilities`.
 */
export const CAPABILITY_UNAVAILABLE = "capability_unavailable";

/**
 * Whether a feature that depends on an instance capability can be offered
 * (MIN-863), read from the browser-safe projection of `lib/capabilities.ts`:
 * - `available`: configured, or managed outside minddy;
 * - `missing`: turned off, or never set up;
 * - `misconfigured`: switched on, but a required value is absent.
 *
 * Every entry point checks its own capability: offered when `available`,
 * gone otherwise. A single `CapabilityNotice`, where people look for the
 * feature, explains the absence.
 */
export type CapabilityAvailability = "available" | "missing" | "misconfigured";

/** The shape `PublicRuntimeConfig.capabilities` carries for each capability. */
export interface PublicCapability {
  state: string;
  configured: boolean;
}

/**
 * An unknown capability reads as available: an instance older than the
 * capability, or an isolated test tree, keeps its features. The server
 * re-checks every call that depends on one anyway.
 */
export function capabilityAvailability(
  capability: PublicCapability | null | undefined,
): CapabilityAvailability {
  if (!capability || capability.configured) return "available";
  return capability.state === "incomplete" ? "misconfigured" : "missing";
}

/**
 * The availability of a feature that any of several capabilities serves
 * (GitHub or GitLab): available when one is, misconfigured when one of the
 * others was switched on without its values, missing otherwise.
 */
export function combinedAvailability(
  capabilities: Record<string, PublicCapability> | null | undefined,
  ids: readonly CapabilityId[],
): CapabilityAvailability {
  const each = ids.map((id) => capabilityAvailability(capabilities?.[id]));
  if (each.includes("available")) return "available";
  return each.includes("misconfigured") ? "misconfigured" : "missing";
}

/** Whether any of several capabilities serves the feature. */
export function anyCapabilityAvailable(
  capabilities: Record<string, PublicCapability> | null | undefined,
  ids: readonly CapabilityId[],
): boolean {
  return combinedAvailability(capabilities, ids) === "available";
}

/**
 * The manual section that says how to turn each capability on, for an
 * administrator (`instance-configuration` unless a dedicated article
 * covers it). Members never see these links.
 */
export const CAPABILITY_DOCUMENTATION: Record<CapabilityId, { id: string; section?: string }> = {
  supabase: { id: "instance-configuration", section: "instance-configuration" },
  storage: { id: "storage-and-attachments" },
  managedBilling: { id: "instance-configuration", section: "optional-providers" },
  managedAi: { id: "instance-configuration", section: "optional-providers" },
  instanceAi: { id: "instance-configuration", section: "instance-ai" },
  scheduler: { id: "instance-configuration", section: "schedules" },
  analytics: { id: "instance-configuration", section: "configure" },
  transactionalEmail: { id: "instance-configuration", section: "configure" },
  authEmail: { id: "authentication-and-email" },
  webPush: { id: "instance-configuration", section: "configure" },
  apns: { id: "instance-configuration", section: "configure" },
  wns: { id: "instance-configuration", section: "configure" },
  github: { id: "instance-configuration", section: "git-and-code" },
  gitlab: { id: "instance-configuration", section: "git-and-code" },
};
