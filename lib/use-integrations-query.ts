"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchIntegrationsApi } from "./integrations-api";
import { integrationsKey } from "./query-keys";

export const integrationsQueryOptions = (projectId: string) => ({
  queryKey: integrationsKey(projectId),
  queryFn: () => fetchIntegrationsApi(projectId),
});

/** Project integrations (names, key prefixes, webhook state) — member-readable.
    Shared cache with the settings tab; revoked rows are included so issue
    attribution keeps resolving names forever. */
export function useIntegrationsQuery(projectId: string | null) {
  const enabled = !!projectId;
  const { data, isPending } = useQuery({
    ...integrationsQueryOptions(projectId ?? ""),
    enabled,
  });
  return {
    integrations: data?.integrations ?? [],
    isOwner: !!data?.isOwner,
    loading: enabled && isPending,
  };
}
