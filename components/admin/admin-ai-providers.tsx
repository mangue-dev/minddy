"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { SettingsGroup } from "@/components/settings/settings-ui";
import {
  ProviderCredentialsPanel,
  type ProviderCredential,
  type ProviderCredentialInput,
} from "@/components/settings/provider-credentials-panel";
import { ReauthDialog, SaveError, useGuardedWrite } from "@/components/admin/admin-guarded-write";
import { getAgentProvider } from "@/lib/agent-providers";
import { agentModelsQueryKey } from "@/lib/use-agent-models-query";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";

/**
 * The providers of the instance AI (MIN-852), in Administration → AI: the
 * same list and form as an account's AI settings, over the instance's own
 * store (`/api/admin/ai-providers`). A write asks for a recent second factor,
 * like the Variables tab's secrets.
 */

export const AI_PROVIDERS_QUERY_KEY = ["admin", "ai-providers"] as const;

interface ProviderView {
  provider: string;
  key_prefix: string | null;
  base_url: string | null;
  validated_at: string | null;
  source: "app" | "file";
}

interface ProviderSummary {
  provider: string;
  models: Record<"text" | "embedding" | "transcription", { count: number }>;
}

async function request(input: RequestInfo, init?: RequestInit): Promise<unknown> {
  const res = await fetch(input, { cache: "no-store", ...init });
  const data = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
  if (!res.ok) throw new SaveError(data?.code ?? null, data?.error ?? `HTTP ${res.status}`);
  return data;
}

function providerLabel(provider: string, generic: string): string {
  if (provider === "generic") return generic;
  return getAgentProvider(provider)?.label ?? provider;
}

export function AdminAiProviders({ onChanged }: { onChanged: () => Promise<void> | void }) {
  const t = useTranslations("Admin");
  const tAccount = useTranslations("Account");
  const queryClient = useQueryClient();
  const { run, reauth, closeReauth } = useGuardedWrite();
  const summary = useRef<ProviderSummary | null>(null);
  const query = useQuery({
    queryKey: AI_PROVIDERS_QUERY_KEY,
    queryFn: async () => ((await request("/api/admin/ai-providers")) as { providers: ProviderView[] }).providers,
    staleTime: 60 * 1000,
  });
  const credentials: ProviderCredential[] = (query.data ?? []).map((view) => ({
    id: view.provider,
    provider: view.provider,
    base_url: view.base_url,
    key_prefix: view.key_prefix,
    validated_at: view.validated_at,
    ...(view.source === "file" ? { lockedSource: t("aiProviders.fileSource") } : {}),
  }));
  const label = (provider: string) => providerLabel(provider, tAccount("aiProviderGeneric"));

  // The roles, their catalogs and the capabilities follow the providers.
  const refresh = async (providers: ProviderView[]) => {
    queryClient.setQueryData(AI_PROVIDERS_QUERY_KEY, providers);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: agentModelsQueryKey }),
      onChanged(),
    ]);
  };

  const save = (input: ProviderCredentialInput) => run(async () => {
    const data = (await request("/api/admin/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: input.provider, key: input.key, base_url: input.baseUrl }),
    })) as { providers: ProviderView[]; summary?: ProviderSummary };
    summary.current = data.summary ?? null;
    await refresh(data.providers);
  }, () => {
    const models = summary.current?.models;
    return {
      title: t("aiProviders.added", {
        provider: label(input.provider),
        text: models?.text.count ?? 0,
        embedding: models?.embedding.count ?? 0,
        transcription: models?.transcription.count ?? 0,
      }),
    };
  });

  const remove = (credential: ProviderCredential) => run(async () => {
    const data = (await request(`/api/admin/ai-providers?provider=${encodeURIComponent(credential.provider)}`, {
      method: "DELETE",
    })) as { providers: ProviderView[] };
    await refresh(data.providers);
  }, t("aiProviders.removed", { provider: label(credential.provider) }));

  return (
    <SettingsGroup
      id={adminSectionAnchor(ADMIN_SECTIONS.aiProviders)}
      title={t("aiProviders.title")}
      help={t("aiProviders.desc")}
    >
      {query.error ? (
        <p role="alert" className="py-3 text-sm text-destructive">{t("loadError")}</p>
      ) : (
        <ProviderCredentialsPanel
          className="max-w-none py-3"
          mode="settings"
          credentials={credentials}
          loading={query.isPending}
          save={save}
          remove={remove}
          emptyNote={t("aiProviders.empty")}
          unconfirmedNote={t("aiProviders.unconfirmed")}
          footerNote={t("aiProviders.footer")}
          removeDescription={(provider) => t("aiProviders.removeDescription", { provider })}
        />
      )}
      <ReauthDialog request={reauth} onClose={closeReauth} description={t("aiProviders.reauthDescription")} />
    </SettingsGroup>
  );
}
