"use client";

import type { CapabilityId } from "@/lib/capabilities";
import {
  combinedAvailability,
  type CapabilityAvailability,
} from "@/lib/capability-availability";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Whether this instance can serve a capability (MIN-863), or a feature that
 * any of several capabilities serves. An entry point that depends on one
 * renders only when this returns `available`.
 */
export function useCapability(id: CapabilityId | readonly CapabilityId[]): CapabilityAvailability {
  const ids = typeof id === "string" ? [id] : id;
  return combinedAvailability(useOptionalRuntimeConfig()?.capabilities, ids);
}

/**
 * Whether GitHub or GitLab can be connected on this instance. A repository
 * linked earlier keeps working through its own connection: gate on this only
 * the gestures that would make a new connection or link.
 */
export function useGitAvailable(): boolean {
  return useCapability(GIT_CAPABILITIES) === "available";
}

export const GIT_CAPABILITIES = ["github", "gitlab"] as const satisfies readonly CapabilityId[];
