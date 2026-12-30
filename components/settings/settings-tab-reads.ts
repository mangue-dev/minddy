import type { FetchQueryOptions } from "@tanstack/react-query";
import { feedbackSettingsQueryOptions } from "@/components/feedback/feedback-settings-shared";
import { aiInstructionsQueryOptions } from "@/lib/ai-instructions-api";
import { fetchCodeDevices } from "@/lib/code-sessions-api";
import { deletionPreviewQueryOptions } from "@/lib/deletion-preview";
import { recurrencesQueryOptions } from "@/lib/issues-api";
import { fetchNumoMemoriesApi, numoMemoriesQueryKey } from "@/lib/numo-memory-api";
import { fetchNumoWatchesApi, numoWatchesQueryKey } from "@/lib/numo-watches-api";
import { projectSecretsQueryOptions } from "@/lib/project-secrets-api";
import { projectSharesQueryOptions } from "@/lib/project-shares";
import { CODE_DEVICES_KEY, statsKey } from "@/lib/query-keys";
import { fetchStatsApi } from "@/lib/stats-api";
import { accountAccessQueryOptions } from "@/lib/use-account-access";
import { aiDecisionsQueryOptions } from "@/lib/use-ai-decisions-query";
import { aiKeysQueryOptions } from "@/lib/use-ai-keys-query";
import { aiRoutesQueryOptions } from "@/lib/use-ai-routes-query";
import { authSessionsQueryOptions } from "@/lib/use-auth-sessions-query";
import { collaboratorsQueryOptions } from "@/lib/use-collaborators-query";
import { gitConnectionsQueryOptions } from "@/lib/use-git-connections-query";
import { gitIdentitiesQueryOptions } from "@/lib/use-git-identities-query";
import { integrationsQueryOptions } from "@/lib/use-integrations-query";
import { inviteLinkWarmupOptions } from "@/lib/use-invite-link-query";
import { mcpConnectionsQueryOptions } from "@/lib/use-mcp-connections";
import { membersQueryOptions } from "@/lib/use-members-query";
import { mfaStatusQueryOptions } from "@/lib/use-mfa-status";
import { numoPreferencesQueryOptions } from "@/lib/use-numo-preferences-query";
import { oauthGrantsQueryOptions } from "@/lib/use-oauth-grants-query";
import { projectGitLinkQueryOptions } from "@/lib/use-project-git-link-query";
import { pushDevicesQueryOptions } from "@/lib/use-push-devices-query";
import { statsTimeZone } from "@/lib/use-stats-query";

/**
 * What each settings tab reads before it can show its cards (MIN-1414). The
 * shell runs them all behind the open tab, and a tab's own at once when the
 * pointer or the focus reaches its row, so the click finds them done. The
 * sections keep their own queries: a read missing here only starts later.
 * None may write, nor wait for an outside service such as a forge.
 */
type TabReads = FetchQueryOptions<unknown>[];

export function accountSettingsTabReads(tab: string, userId: string): TabReads {
  switch (tab) {
    case "profile": {
      const timeZone = statsTimeZone();
      return [{ queryKey: statsKey(timeZone), queryFn: () => fetchStatsApi(timeZone) }];
    }
    case "security":
      return [mfaStatusQueryOptions, authSessionsQueryOptions, accountAccessQueryOptions];
    case "inbox":
      return [pushDevicesQueryOptions];
    case "numo":
      return [
        { queryKey: numoMemoriesQueryKey, queryFn: fetchNumoMemoriesApi },
        { queryKey: numoWatchesQueryKey, queryFn: fetchNumoWatchesApi },
      ];
    case "code":
      return [{ queryKey: CODE_DEVICES_KEY, queryFn: fetchCodeDevices }];
    case "ai":
      return [aiKeysQueryOptions, numoPreferencesQueryOptions, aiRoutesQueryOptions, aiDecisionsQueryOptions];
    case "mcp":
      return [oauthGrantsQueryOptions, mcpConnectionsQueryOptions(userId)];
    case "git":
      return [gitConnectionsQueryOptions, gitIdentitiesQueryOptions];
    case "data":
      return [deletionPreviewQueryOptions];
    default:
      return [];
  }
}

export function projectSettingsTabReads(tab: string, projectId: string): TabReads {
  switch (tab) {
    case "members":
      return [membersQueryOptions(projectId), inviteLinkWarmupOptions(projectId), collaboratorsQueryOptions];
    case "recurrences":
      return [recurrencesQueryOptions(projectId), membersQueryOptions(projectId)];
    case "smart-fill":
      return [membersQueryOptions(projectId), aiInstructionsQueryOptions(projectId)];
    case "feedback":
      return [feedbackSettingsQueryOptions(projectId)];
    case "git":
      return [projectGitLinkQueryOptions(projectId)];
    case "code":
      return [{ queryKey: CODE_DEVICES_KEY, queryFn: fetchCodeDevices }];
    case "secrets":
      return [projectSecretsQueryOptions(projectId), membersQueryOptions(projectId)];
    case "integrations":
      return [integrationsQueryOptions(projectId)];
    case "shares":
      return [projectSharesQueryOptions(projectId)];
    default:
      return [];
  }
}
