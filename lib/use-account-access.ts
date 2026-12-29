"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { AccountAccess } from "./account-access";

export const accountAccessQueryKey = ["account-access"] as const;

async function fetchAccountAccess(): Promise<AccountAccess> {
  const response = await fetch("/api/account/access");
  if (!response.ok) throw new Error(`access_${response.status}`);
  return ((await response.json()) as { access: AccountAccess }).access;
}

export const accountAccessQueryOptions = { queryKey: accountAccessQueryKey, queryFn: fetchAccountAccess };

/**
 * What reaches the account without a browser session, counted again each time
 * the settings open: it changes from other tabs. `access` is null until it is
 * known, or when it could not be counted.
 */
export function useAccountAccessQuery(): { access: AccountAccess | null } {
  const { data, isError } = useQuery({
    ...accountAccessQueryOptions,
    refetchOnMount: "always",
  });
  return { access: isError ? null : data ?? null };
}

/** Says what is connected: “1 computer and 3 connected apps”. Empty when nothing is. */
export function useAccountAccessList(): (access: AccountAccess) => string {
  const t = useTranslations("Auth");
  const format = useFormatter();
  return ({ computers, apps, apiKeys }) => format.list([
    computers > 0 && t("resetAccessComputers", { count: computers }),
    apps > 0 && t("resetAccessApps", { count: apps }),
    apiKeys > 0 && t("resetAccessApiKeys", { count: apiKeys }),
  ].filter((item) => item !== false), { type: "conjunction" });
}

/**
 * Disconnects every computer, connected app and project API key, and says how
 * it went. False after a failure: calling again finishes what is left.
 */
export function useDisconnectAccountAccess(): () => Promise<boolean> {
  const t = useTranslations("Auth");
  return async () => {
    const response = await fetch("/api/account/access", { method: "DELETE" }).catch(() => null);
    if (response?.ok) toast.success(t("resetAccessDone"));
    else toast.error(t("resetAccessFailed"));
    return response?.ok === true;
  };
}
