"use client";

import { PageHeading } from "@/components/page-heading";
import { AdminHeaderActions } from "@/components/admin/admin-header-slot";
import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SettingsGroup } from "@/components/settings/settings-ui";
import { byokProviderFromConfigKey, type ByokCatalogProvider } from "@/lib/byok-model-catalog";
import { AI_TIER_REASONING_KEYS, tierOfModelKey } from "@/lib/ai-router";
import { AI_MODEL_CONFIG_FIELDS, AI_MODEL_CONFIG_GROUPS, type AiConfigField, type AiConfigGroup } from "@/lib/ai-model-config";
import { DECISION_ENGINE_CONFIG_KEY, effectiveDecisionEngine } from "@/lib/decision-engine";
import { ADMIN_SECTIONS, adminSectionAnchor, type AdminSectionId } from "@/lib/admin-sections";
import { ByokSection } from "@/components/admin/admin-models-byok";
import { ConfigRow, LlmRow, RoleProviderRow } from "@/components/admin/admin-models-rows";
import { AdminAiProviders } from "@/components/admin/admin-ai-providers";
import { ModelsFileActions } from "@/components/admin/admin-models-file-actions";
import {
  RecommendedModelsContext,
  UnservedModelsContext,
  RowSkeleton,
  roleProviderState,
  type ConfigValues,
  type AdminKey,
  type OnSaved,
} from "@/components/admin/admin-models-shared";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import type { InstanceAiProviderId } from "@/lib/instance-ai-providers";
import { modelRolesVisible } from "@/lib/admin-tabs";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";

/**
 * Admin-only AI tab (MIN-954, MIN-852). On a self-hosted instance it opens
 * on the providers the instance AI runs on, added here like an account adds
 * its own in Settings → AI. Then one card per model role — the LLM that Numo
 * and every text task run, embeddings, speech to text, and the decision
 * model — each with its provider first, as in an account's settings, then
 * its models from that provider's catalog. No task has a model of its own.
 * Without a provider those cards would offer nothing to choose: a self-hosted
 * instance shows them once the first one is added (MIN-1297).
 * BYOK defaults are folded at the bottom: they only matter to members who
 * use their own provider key. Access is enforced server-side by
 * `app/(app)/admin/layout.tsx` and the API — this is UI only.
 */
const APP_CONFIG_QUERY_KEY = ["admin", "app-config"] as const;

interface AppConfigData {
  values: ConfigValues;
  /** The providers the shared AI runs on (MIN-852). */
  providers: InstanceAiProviderId[];
  /** What minddy Cloud recommends for the roles left empty (MIN-1184). */
  recommended: Record<string, string>;
  /** The model keys whose saved model OpenRouter no longer lists (MIN-1193). */
  unserved: string[];
}

const NO_PROVIDERS: InstanceAiProviderId[] = [];
const NO_RECOMMENDATION: Record<string, string> = {};
const NO_UNSERVED: string[] = [];

export function AdminModelsDashboard() {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const selfHosted = useRuntimeConfig().edition !== "cloud";
  const configQuery = useQuery({
    queryKey: APP_CONFIG_QUERY_KEY,
    queryFn: async (): Promise<AppConfigData> => {
      const res = await fetch("/api/admin/app-config", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Partial<AppConfigData>;
      return {
        values: data.values ?? {},
        providers: data.providers ?? [],
        recommended: data.recommended ?? {},
        unserved: data.unserved ?? [],
      };
    },
    staleTime: 60 * 1000,
  });
  const values = configQuery.data?.values ?? null;
  const providers = configQuery.data?.providers ?? NO_PROVIDERS;
  const recommended = configQuery.data?.recommended ?? NO_RECOMMENDATION;
  const unserved = configQuery.data?.unserved ?? NO_UNSERVED;
  // The capabilities, which the dashboard already holds, answer until this
  // tab's own values arrive.
  const capabilities = useAdminCapabilities();
  const showRoles = modelRolesVisible({
    cloud: !selfHosted,
    sharedAi: configQuery.data ? providers.length > 0 : capabilities.sharedAiConfigured(),
  });
  const error = configQuery.data ? null : ((configQuery.error as Error | null)?.message ?? null);

  const fieldsByGroup = useMemo(() => {
    const map = Object.fromEntries(AI_MODEL_CONFIG_GROUPS.map((group) => [group, [] as AiConfigField[]])) as Record<
      AiConfigGroup,
      AiConfigField[]
    >;
    for (const f of AI_MODEL_CONFIG_FIELDS) map[f.group].push(f);
    return map;
  }, []);

  // One section per BYOK provider (MIN-416), so each vendor's namespace
  // reads as a unit. Fields of a provider without catalog support (generic)
  // stay in the leftover bucket and render as free-text rows.
  const byokByProvider = useMemo(() => {
    const map: Partial<Record<ByokCatalogProvider, AiConfigField[]>> = {};
    const other: AiConfigField[] = [];
    for (const f of fieldsByGroup.byok) {
      const provider = byokProviderFromConfigKey(f.key);
      if (provider) (map[provider] ??= []).push(f);
      else other.push(f);
    }
    return { map, other };
  }, [fieldsByGroup]);

  // Reflect a saved value back into local state so the row's dirty check
  // resets.
  const onSaved = useCallback<OnSaved>((key, value) => {
    queryClient.setQueryData<AppConfigData>(APP_CONFIG_QUERY_KEY, (prev) => prev && ({
      ...prev,
      values: { ...prev.values, [key]: value },
    }));
  }, [queryClient]);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: APP_CONFIG_QUERY_KEY });
  }, [queryClient]);
  // A provider added or removed changes what each role can run on, and
  // whether the instance shares AI at all (the Costs tab).
  const providersChanged = useCallback(async () => {
    await Promise.all([
      reload(),
      queryClient.invalidateQueries({ queryKey: ["admin-capabilities"] }),
    ]);
  }, [queryClient, reload]);

  return (
    /* Width and margins inherited from the shell (`admin-dashboard`). */
    <div className="space-y-8">
      <PageHeading as="h2" title={t("title")} description={t("subtitle")} />
      {/* Import and export drive the whole tab: they sit in the pane's header. */}
      <AdminHeaderActions>
        <ModelsFileActions values={values} onImported={reload} />
      </AdminHeaderActions>

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {t("loadError")}
        </div>
      ) : (
        /* It's literally a settings screen: one card per role, one row per
           setting. Same grammar as /settings (MIN-167). */
        <RecommendedModelsContext.Provider value={recommended}>
          <UnservedModelsContext.Provider value={unserved}>
            <div className="flex flex-col gap-6">
              {selfHosted ? <AdminAiProviders onChanged={providersChanged} /> : null}
              {showRoles && AI_MODEL_CONFIG_GROUPS.filter((group) => group !== "byok").map((group) => (
                <ModelGroupCard
                  key={group}
                  group={group}
                  fields={fieldsByGroup[group]}
                  values={values}
                  providers={providers}
                  chooseProvider={selfHosted}
                  onSaved={onSaved}
                />
              ))}

              <ByokSection byokByProvider={byokByProvider} values={values} onSaved={onSaved} />
            </div>
          </UnservedModelsContext.Provider>
        </RecommendedModelsContext.Provider>
      )}
    </div>
  );
}

/** The search destination of each card (lib/admin-sections.ts). */
const MODEL_GROUP_ANCHORS: Record<AiConfigGroup, AdminSectionId> = {
  assistant: ADMIN_SECTIONS.modelsAssistant,
  embeddings: ADMIN_SECTIONS.modelsEmbeddings,
  voice: ADMIN_SECTIONS.modelsVoice,
  decision: ADMIN_SECTIONS.modelsDecision,
  byok: ADMIN_SECTIONS.modelsByok,
};
/** One card per role: its model, and the settings that go with it. */
function ModelGroupCard({
  group,
  fields,
  values,
  providers,
  chooseProvider,
  onSaved,
}: {
  group: AiConfigGroup;
  fields: AiConfigField[];
  values: ConfigValues | null;
  providers: readonly InstanceAiProviderId[];
  /** A self-hosted instance picks the provider of each role (MIN-852). */
  chooseProvider: boolean;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const descKey = `groups.${group}.desc` as AdminKey;
  const title = t(`groups.${group}.title`);
  // The models that run on the role's provider; the decision model has none.
  const providerModels = fields.filter((field) => field.kind === "model" && field.catalogCapability !== "decision");
  const unserved = values !== null && providerModels[0] !== undefined && providers.length > 0 &&
    roleProviderState(providerModels[0].key, values, providers).serving.length === 0;

  return (
    <SettingsGroup
      id={adminSectionAnchor(MODEL_GROUP_ANCHORS[group])}
      title={title}
      help={t.has(descKey) ? t(descKey) : undefined}
    >
      {chooseProvider && values !== null && providerModels.length > 0 && providers.length > 0 ? (
        <RoleProviderRow
          modelFields={providerModels}
          roleLabel={title}
          values={values}
          providers={providers}
          onSaved={onSaved}
        />
      ) : null}
      {visibleFields(fields, values, providers).map((field) => {
        if (values === null) return <RowSkeleton key={field.key} />;
        // No provider offers these models: the provider row says what to add.
        if (unserved && providerModels.includes(field)) return null;
        // Each tier's reasoning level shares its model's picker (MIN-1097).
        const tier = tierOfModelKey(field.key);
        const reasoningField = tier
          ? fields.find((candidate) => candidate.key === AI_TIER_REASONING_KEYS[tier])
          : undefined;
        if (reasoningField) {
          return (
            <LlmRow
              key={field.key}
              modelField={field}
              reasoningField={reasoningField}
              values={values}
              providers={providers}
              onSaved={onSaved}
            />
          );
        }
        return (
          <ConfigRow
            key={field.key}
            field={field}
            values={values}
            providers={providers}
            onSaved={onSaved}
          />
        );
      })}
    </SettingsGroup>
  );
}

/**
 * The decision model only answers in decision-model mode (MIN-980): with the
 * language model as the engine, its picker would set a model nothing runs.
 * The same holds when no provider of the instance runs one (MIN-1183): the
 * engine row says so. The reasoning level and the provider are set in the
 * model's row.
 */
function visibleFields(
  fields: AiConfigField[],
  values: ConfigValues | null,
  providers: readonly InstanceAiProviderId[],
): AiConfigField[] {
  const llmEngine = effectiveDecisionEngine(values?.[DECISION_ENGINE_CONFIG_KEY], providers) === "llm";
  return fields.filter((field) =>
    field.kind !== "reasoning" && field.kind !== "provider" && !(llmEngine && field.catalogCapability === "decision"));
}
