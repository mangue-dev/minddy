"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AppWindowIcon as AppWindow, GlobeIcon, Unlink04Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { toast } from "sonner";
import { revokeOAuthGrantApi, type OAuthGrant } from "@/lib/oauth-grants-api";
import { oauthGrantsQueryKey, useOAuthGrantsQuery } from "@/lib/use-oauth-grants-query";
import { isMcpAgentId } from "@/lib/mcp-agents";
import {
  SettingsGroup,
  SettingsListRow,
} from "@/components/settings/settings-ui";
import { EmptyScene } from "@/components/empty-scene";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { MetaList } from "@/components/ui/meta-list";

/** “Connected applications”: active OAuth grants (agents connected
 via browser consent, without a key). Revoke cuts access
 immediately — access token, refresh token and future allocation. */
export function AccountConnectedAppsSection() {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();

  const { grants, loading } = useOAuthGrantsQuery();
  const [toRevoke, setToRevoke] = useState<OAuthGrant | null>(null);

  const handleRevoke = async () => {
    if (!toRevoke) return;
    try {
      await revokeOAuthGrantApi(toRevoke.id);
      toast.success(t("connectedAppRevokedToast", { name: toRevoke.client_name }));
      void queryClient.invalidateQueries({ queryKey: oauthGrantsQueryKey });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const lastUsed = (grant: OAuthGrant) =>
    grant.last_used_at
      ? t("apiKeyLastUsed", {
          date: format.dateTime(new Date(grant.last_used_at), {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        })
      : t("apiKeyNeverUsed");

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountConnectedApps}
        title={t("connectedAppsTitle")}
      >
        {loading ? (
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : grants.length === 0 ? (
          <EmptyScene
            size="compact"
            icon={AppWindow}
            title={t("connectedAppsEmpty")}
          />
        ) : (
          grants.map((grant) => (
            <SettingsListRow
              key={grant.id}
              avatar={
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {isMcpAgentId(grant.agent) ? (
                    <McpAgentLogo agent={grant.agent} className="size-4" />
                  ) : (
                    <HugeiconsIcon icon={GlobeIcon} className="size-4" />
                  )}
                </span>
              }
              title={grant.client_name}
              subtitle={
                <MetaList
                  items={[
                    format.dateTime(new Date(grant.created_at), { dateStyle: "medium" }),
                    lastUsed(grant),
                  ]}
                />
              }
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setToRevoke(grant)}
                >
                  {t("apiKeyRevoke")}
                </Button>
              }
            />
          ))
        )}
      </SettingsGroup>

      <ConfirmDeleteDialog icon={Unlink04Icon}
        open={!!toRevoke}
        onOpenChange={(open) => !open && setToRevoke(null)}
        title={t("connectedAppRevokeTitle", { name: toRevoke?.client_name ?? "" })}
        description={t("connectedAppRevokeDescription")}
        confirmLabel={t("apiKeyRevoke")}
        cancelLabel={tc("cancel")}
        onConfirm={handleRevoke}
      />
    </>
  );
}
