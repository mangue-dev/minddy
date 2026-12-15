import "server-only";

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";

import { CAPABILITY_UNAVAILABLE } from "@/lib/capability-availability";

import {
  invitationsReachPeople,
  resolveCapabilities,
  resolvePublicReachability,
  type CapabilityId,
  type CapabilityStatus,
  type PublicReachability,
} from "@/lib/capabilities";

export function capabilities(): ReturnType<typeof resolveCapabilities> {
  return resolveCapabilities(process.env);
}

export function capability(id: CapabilityId): CapabilityStatus {
  return capabilities()[id];
}

/** Who can open this instance's public address (MIN-867). */
export function publicReachability(): PublicReachability {
  return resolvePublicReachability(process.env);
}

/**
 * Whether this instance can invite anyone (MIN-1166). Only this computer
 * opens a local instance: an invitation or an invite link would reach nobody.
 */
export function instanceCanInvite(): boolean {
  return invitationsReachPeople(publicReachability());
}

export class CapabilityUnavailableError extends Error {
  constructor(readonly capabilityStatus: CapabilityStatus) {
    super(capabilityStatus.diagnostic);
    this.name = "CapabilityUnavailableError";
  }
}

export function requireCapability(id: CapabilityId): CapabilityStatus {
  const current = capability(id);
  if (!current.configured) throw new CapabilityUnavailableError(current);
  return current;
}

export { CAPABILITY_UNAVAILABLE };

export function isCapabilityUnavailableError(error: unknown): error is CapabilityUnavailableError {
  return error instanceof CapabilityUnavailableError;
}

/**
 * The 503 a route answers when a capability it needs is absent: a sentence
 * for a person, no variable name (the Instance and Variables tabs of the admin
 * dashboard name those), the stable code and the capability.
 */
export async function capabilityUnavailableResponse(id: CapabilityId): Promise<NextResponse> {
  const t = await getTranslations("ApiErrors");
  return NextResponse.json(
    { error: t("capabilityUnavailable"), code: CAPABILITY_UNAVAILABLE, capability: id },
    { status: 503 },
  );
}

/**
 * What Numo or an MCP client reads when a tool needs a capability this
 * instance lacks: the stable code first, then what to tell the person. No
 * variable name, since the agent may quote it to a member.
 */
export function capabilityUnavailableToolText(id: CapabilityId): string {
  return `${CAPABILITY_UNAVAILABLE}: the "${id}" capability is not set up on this instance, so this cannot work here. Tell the user the instance administrator has to set it up; do not retry.`;
}
