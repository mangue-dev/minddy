"use client";

import { useQuery } from "@tanstack/react-query";
import type { CapabilityId, CapabilityStatus } from "@/lib/capabilities";
import { fetchSeeded } from "@/lib/server-seed";

/**
 * The instance capabilities, as the admin shell reads them to decide which
 * tabs and sections exist at all (MIN-416). Mirrors `/api/admin/capabilities`
 * — a pure env read, no probe, so it is cheap and safe to gate UI on.
 *
 * While loading every capability reports `configured: true`: a tab must not
 * flicker out during the first paint, and the server re-checks everything
 * that actually costs money or data anyway. Gating is a courtesy shown to
 * operators whose instance lacks the integration; it is not an access rule.
 */
export function useAdminCapabilities(options: { enabled?: boolean } = {}) {
  const { data } = useQuery({
    queryKey: ["admin-capabilities"],
    queryFn: async (): Promise<{
      capabilities: Partial<Record<CapabilityId, CapabilityStatus>>;
      cloud: boolean;
      instanceOverrides: string | null;
    }> => {
      const res = await fetchSeeded("/api/admin/capabilities");
      if (!res.ok) return { capabilities: {}, cloud: false, instanceOverrides: null };
      const body = (await res.json()) as {
        capabilities?: Record<CapabilityId, CapabilityStatus>;
        cloud?: boolean;
        instanceOverrides?: string;
      };
      return {
        capabilities: body.capabilities ?? {},
        cloud: body.cloud === true,
        instanceOverrides: body.instanceOverrides ?? null,
      };
    },
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });

  /** `null` = not known yet → treat as available (see above). */
  const configured = (id: CapabilityId): boolean | null => {
    const status = data?.capabilities[id];
    return status ? status.configured : null;
  };
  /**
   * Whether the admin dashboard may edit the instance variables (MIN-847).
   * Unlike the capabilities, unknown reads as `false`: the variables are
   * editable on few instances, and must not flash on all the others. minddy
   * Cloud may edit them too when its environment file turns it on (MIN-654).
   */
  const instanceOverrides = data?.instanceOverrides === "enabled";
  /** minddy Cloud: the instance runs no server an administrator operates. */
  const cloud = data?.cloud === true;
  /**
   * Whether the instance shares an AI with every account (MIN-860): Minddy
   * Cloud's included AI or the instance AI. The Costs tab reads it; `null`
   * while loading, like `configured`.
   */
  const sharedAiConfigured = (): boolean | null => {
    const plan = configured("managedAi");
    const instance = configured("instanceAi");
    if (plan === null && instance === null) return null;
    return plan === true || instance === true;
  };
  /** Every capability with its state and diagnostic; `null` while loading. */
  const statuses = data ? data.capabilities : null;
  return { configured, sharedAiConfigured, instanceOverrides, cloud, statuses };
}
