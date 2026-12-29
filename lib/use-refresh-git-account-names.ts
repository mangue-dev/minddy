"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { refreshGitAccountNamesApi } from "./git-integration-api";
import { gitConnectionsQueryKey } from "./use-git-connections-query";
import { gitIdentitiesQueryKey } from "./use-git-identities-query";

/**
 * Keeps the git account names a screen shows current (MIN-154). The lists show
 * at once with the stored names; the forges are asked behind them, and the
 * lists are read again only when an account was renamed (MIN-1414). The server
 * asks each forge at most once every ten minutes.
 */
export function useRefreshGitAccountNames(enabled = true) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    refreshGitAccountNamesApi().then(({ changed }) => {
      if (!changed) return;
      void queryClient.invalidateQueries({ queryKey: gitConnectionsQueryKey });
      void queryClient.invalidateQueries({ queryKey: gitIdentitiesQueryKey });
    }).catch(() => {
      // The stored names stay on screen.
    });
  }, [enabled, queryClient]);
}
