"use client";

import { invitationsReachPeople, type PublicReachability } from "@/lib/capabilities";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Who can open this instance's address (MIN-867). Public outside a runtime
 * configuration (an isolated test tree) and on an instance too old to say.
 */
export function usePublicReachability(): PublicReachability {
  return useOptionalRuntimeConfig()?.publicReachability ?? "public";
}

/**
 * Whether this instance can invite anyone or let anyone join (MIN-1166):
 * false on a local instance, which only this computer opens. Every invite
 * and join entry point hides on it rather than offering what cannot work.
 */
export function useCanInvite(): boolean {
  return invitationsReachPeople(usePublicReachability());
}
