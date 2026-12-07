"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { projectPath } from "@/lib/app-urls";
import {
  bindGitRepoApi,
  fetchGitCandidatesApi,
  startGitConnectApi,
} from "@/lib/git-integration-api";
import { ALL_PULL_REQUESTS_QUERY_KEY } from "@/lib/pull-request-list-cache";
import type { RepoProviderId } from "@/lib/repo-providers";
import type { CandidateRepo } from "@/lib/types";
import {
  GIT_LINKED_PROJECTS_KEY,
  projectGitLinkQueryKey,
} from "@/lib/use-project-git-link-query";

/**
 * Linking a repository to a project, from the project's Git settings or the
 * code review home (MIN-1091): connect a forge account, list the repositories
 * that connection can reach, bind one.
 *
 * A forge account that is already connected is reused in place. A first
 * connection leaves the app for the forge and comes back on the project's Git
 * settings, which resume at the repository choice with `pickFrom`.
 */
export function useGitRepoLinking(projectId: string | null, options: { onLinked?: () => void } = {}) {
  const { onLinked } = options;
  const t = useTranslations("Settings");
  const queryClient = useQueryClient();
  const [connecting, setConnecting] = useState<RepoProviderId | null>(null);
  const [connection, setConnection] = useState<{ projectId: string; id: string } | null>(null);
  const [candidates, setCandidates] = useState<CandidateRepo[] | null>(null);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [binding, setBinding] = useState(false);
  // A connection opened for one project never offers its repositories to another.
  const activeConnectionId = connection && connection.projectId === projectId ? connection.id : null;

  useEffect(() => {
    if (!projectId || !activeConnectionId) {
      setCandidates(null);
      return;
    }
    let cancelled = false;
    setCandidatesLoading(true);
    setCandidates(null);
    fetchGitCandidatesApi(projectId, activeConnectionId)
      .then((res) => {
        if (!cancelled) setCandidates(res.candidates);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error((err as Error).message);
          setConnection(null);
        }
      })
      .finally(() => {
        if (!cancelled) setCandidatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeConnectionId, projectId]);

  const connect = async (provider: RepoProviderId) => {
    if (!projectId) return;
    setConnecting(provider);
    try {
      const res = await startGitConnectApi(projectId, provider);
      if (res.mode === "reuse") {
        setConnection({ projectId, id: res.connectionId });
      } else if (res.mode === "claim") {
        // Relay-only instance: the official App is claimed through the relay.
        // The interstitial polls until the claim resolves; it gets the claim
        // URL from its own poll, never from the query string.
        const params = new URLSearchParams({
          code: res.code,
          return: `${projectPath(projectId)}/settings?tab=git`,
        });
        window.location.href = `/connect/github?${params.toString()}`;
      } else {
        window.location.href = res.url; // The forge's own page.
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setConnecting(null);
    }
  };

  const bind = async (externalRepoId: string) => {
    if (!projectId || !activeConnectionId) return;
    setBinding(true);
    try {
      await bindGitRepoApi(projectId, activeConnectionId, externalRepoId);
      toast.success(t("gitRepoLinkedToast"));
      setConnection(null);
      void queryClient.invalidateQueries({ queryKey: projectGitLinkQueryKey(projectId) });
      // The projects where the agent can work, and the pull requests the code
      // review page lists, both follow this link.
      void queryClient.invalidateQueries({ queryKey: GIT_LINKED_PROJECTS_KEY });
      void queryClient.invalidateQueries({ queryKey: ALL_PULL_REQUESTS_QUERY_KEY });
      onLinked?.();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBinding(false);
    }
  };

  /** Resumes at the repository choice, after the forge sent the user back. */
  const pickFrom = useCallback((connectionId: string) => {
    if (projectId) setConnection({ projectId, id: connectionId });
  }, [projectId]);
  const cancel = useCallback(() => setConnection(null), []);

  return {
    connecting,
    /** True from the forge account being known until a repository is bound. */
    picking: activeConnectionId !== null,
    candidates,
    candidatesLoading,
    binding,
    connect,
    bind,
    pickFrom,
    cancel,
  };
}
