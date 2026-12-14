"use client";

import { useQuery } from "@tanstack/react-query";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

export interface MfaStatus {
  enabled: boolean;
  /** TOTP factors checked — 1 in practice. */
  verifiedFactors: number;
  /** Recovery codes still consumable. */
  unusedRecoveryCodes: number;
}

export const mfaStatusQueryKey = ["mfa-status"] as const;

/** Shared by the hook and the settings tab preparation so both fill one entry. */
export const mfaStatusQueryOptions = {
  queryKey: mfaStatusQueryKey,
  queryFn: async (): Promise<MfaStatus> => {
    const response = await fetch("/api/account/mfa");
    if (!response.ok) throw new Error("Failed to load MFA status");
    return (await response.json()) as MfaStatus;
  },
};

/**
 * State of the second factor of the account (MIN-132).
 *
 * In a shared hook rather than in the local state of the section, because TWO
 * places depend on it: the section itself, and the settings page which sets
 * an attention badge on the “tab Security” as long as 2FA is
 * inactive. Without that, the recommendation would only be visible from the tab
 * which we don't think to open.
 */
export function useMfaStatusQuery() {
  const { data, isPending } = useQuery(mfaStatusQueryOptions);
  return { status: data ?? null, loading: isPending };
}

/**
 * Whether this is the desktop app's own local instance, where administrators
 * need no second factor and two-factor authentication is not offered
 * (MIN-1164). The server refuses its activation there too.
 */
export function useSecondFactorWaived(): boolean {
  return useOptionalRuntimeConfig()?.secondFactorWaived === true;
}
