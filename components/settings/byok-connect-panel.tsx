"use client";

import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { numoPreferencesQueryKey } from "@/lib/use-numo-preferences-query";
import { addAiKeyApi, deleteAiKeyApi } from "@/lib/agent-keys-api";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { aiKeysQueryKey, useAiKeysQuery } from "@/lib/use-ai-keys-query";
import { agentModelsQueryKey } from "@/lib/use-agent-models-query";
import { aiRoutesQueryKey } from "@/lib/use-ai-routes-query";
import { sharedAiFromCapabilities } from "@/lib/shared-ai";
import { accountSharedAi } from "@/lib/ai-surface-availability";
import { MinddyLogo } from "@/components/minddy-logo";

import { ProviderCredentialsPanel } from "./provider-credentials-panel";

/** Multi-provider BYOK credential list shared by account settings and onboarding. */
export function ByokConnectPanel({
  className,
  onConnected,
  mode = "onboarding",
}: {
  className?: string;
  onConnected?: () => void;
  mode?: "onboarding" | "settings";
}) {
  const t = useTranslations("Account");
  const queryClient = useQueryClient();
  const { keys, sharedAi: sharedAiServesAccount, loading } = useAiKeysQuery();
  // A usage plan without instance AI (MIN-864) leaves the account its own keys only.
  const sharedAi = accountSharedAi(sharedAiFromCapabilities(useRuntimeConfig().capabilities), sharedAiServesAccount);
  const managedAiAvailable = sharedAi !== null;
  const instanceAi = sharedAi === "instance";

  const refresh = async () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: aiKeysQueryKey }),
      queryClient.invalidateQueries({ queryKey: agentModelsQueryKey }),
      queryClient.invalidateQueries({ queryKey: numoPreferencesQueryKey }),
      queryClient.invalidateQueries({ queryKey: aiRoutesQueryKey }),
    ]);

  return (
    <ProviderCredentialsPanel
      className={className}
      mode={mode}
      credentials={keys}
      loading={loading}
      onConnected={onConnected}
      save={async (input) => {
        try {
          await addAiKeyApi(input);
          await refresh();
          toast.success(t("aiKeyAddedToast"));
          return true;
        } catch (error) {
          toast.error((error as Error).message);
          return false;
        }
      }}
      remove={async (credential) => {
        try {
          await deleteAiKeyApi(credential.id);
          await refresh();
          toast.success(t("aiKeyRemovedToast"));
          return true;
        } catch (error) {
          toast.error((error as Error).message);
          return false;
        }
      }}
      leading={mode === "settings" && managedAiAvailable ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
          <MinddyLogo className="size-5 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{t(instanceAi ? "aiProviderInstance" : "aiProviderMinddy")}</span>
            <span className="text-xs text-muted-foreground">
              {t(instanceAi ? "aiProviderInstanceIncluded" : "aiProviderMinddyIncluded")}
            </span>
          </div>
        </div>
      ) : null}
      sharedChoice={managedAiAvailable && mode === "onboarding" ? {
        label: t(instanceAi ? "aiProviderInstance" : "aiProviderMinddy"),
        hint: t(instanceAi ? "aiProviderInstanceHint" : "aiProviderMinddyHint"),
      } : null}
      // Without shared AI or a key nothing can run (MIN-862): say so above
      // the one action that fixes it.
      emptyNote={managedAiAvailable ? null : t("aiNoProviderEmpty")}
      unconfirmedNote={t(sharedAi === "cloud_plan" ? "aiKeyUnconfirmed"
        : instanceAi ? "aiKeyUnconfirmedInstance" : "aiKeyUnconfirmedOwnKeys")}
      footerNote={t("aiKeyVmNote")}
      removeDescription={(provider) => t("aiKeyRemoveConfirmDescription", { provider })}
    />
  );
}
