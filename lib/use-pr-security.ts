"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { changePrSecurityApi, fetchPrSecurityApi } from "./agent-api";
import { useAppTabActive } from "./app-tab-route-context";
import { refetchOnRevealWhenStale } from "./reveal-freshness";

/** The live topic announces the end of a scan; this covers a message that was lost. */
const RUNNING_POLL_MS = 5_000;

/** The security scan of a pull request, and what the reader does with it (MIN-1329). */
export function usePrSecurity(prId: string) {
  const t = useTranslations("PullRequests");
  const active = useAppTabActive();
  const client = useQueryClient();
  const queryKey = ["pr-security", prId];
  const { data, isPending } = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchPrSecurityApi(prId, signal),
    enabled: active,
    refetchOnMount: refetchOnRevealWhenStale,
    refetchInterval: (query) => query.state.data?.security.status === "running" ? RUNNING_POLL_MS : false,
  });
  const change = useMutation({
    mutationFn: (next: Parameters<typeof changePrSecurityApi>[1]) => changePrSecurityApi(prId, next),
    onSuccess: (next) => client.setQueryData(queryKey, next),
    onError: () => toast.error(t("securityActionFailed")),
  });
  return {
    /** Null while it loads, and when it could not be read. */
    security: data?.security ?? null,
    loading: active && isPending,
    pending: change.isPending,
    scan: () => change.mutate({ action: "scan" }),
    setDismissed: (path: string, dismissed: boolean) => change.mutate({ action: dismissed ? "dismiss" : "restore", path }),
  };
}
