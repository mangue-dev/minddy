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
import { DECISION_ENGINE_CONFIG_KEY, toDecisionEngine } from "@/lib/decision-engine";
import { ADMIN_SECTIONS, adminSectionAnchor, type AdminSectionId } from "@/lib/admin-sections";
import { ByokSection } from "@/components/admin/admin-models-byok";
import { ConfigRow, LlmRow } from "@/components/admin/admin-models-rows";
import { ModelsFileActions } from "@/components/admin/admin-models-file-actions";
import { RowSkeleton, type ConfigValues, type AdminKey, type OnSaved } from "@/components/admin/admin-models-shared";

/**
 * Admin-only screen to choose the AI models minddy runs (MIN-954): one card
 * per model role — the LLM that Numo and every text task run, embeddings,
 * speech to text, and the decision model. No task has a model of its own.
 * BYOK defaults are folded at the bottom:
 * they only matter to members who use their own provider key. Access is
 * enforced server-side by `app/(app)/admin/layout.tsx` and the API — this is
 * UI only.
 */
const APP_CONFIG_QUERY_KEY = ["admin", "app-config"] as const;

export function AdminModelsDashboard() {
  const t = useTranslations("Admin");
  const queryClient = useQueryClient();
  const configQuery = useQuery({
    queryKey: APP_CONFIG_QUERY_KEY,
    queryFn: async (): Promise<ConfigValues> => {
      const res = await fetch("/api/admin/app-config", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { values: ConfigValues };
      return data.values ?? {};
    },
    staleTime: 60 * 1000,
  });
  const values = configQuery.data ?? null;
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
    queryClient.setQueryData<ConfigValues>(APP_CONFIG_QUERY_KEY, (prev) => ({
      ...prev,
      [key]: value,
    }));
  }, [queryClient]);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: APP_CONFIG_QUERY_KEY });
  }, [queryClient]);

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
        <div className="flex flex-col gap-6">
          {AI_MODEL_CONFIG_GROUPS.filter((group) => group !== "byok").map((group) => (
            <ModelGroupCard
              key={group}
              group={group}
              fields={fieldsByGroup[group]}
              values={values}
              onSaved={onSaved}
            />
          ))}

          <ByokSection byokByProvider={byokByProvider} values={values} onSaved={onSaved} />
        </div>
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
  onSaved,
}: {
  group: AiConfigGroup;
  fields: AiConfigField[];
  values: ConfigValues | null;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const descKey = `groups.${group}.desc` as AdminKey;

  return (
    <SettingsGroup
      id={adminSectionAnchor(MODEL_GROUP_ANCHORS[group])}
      title={t(`groups.${group}.title`)}
      help={t.has(descKey) ? t(descKey) : undefined}
    >
      {visibleFields(fields, values).map((field) => {
        if (values === null) return <RowSkeleton key={field.key} />;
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
              onSaved={onSaved}
            />
          );
        }
        return (
          <ConfigRow
            key={field.key}
            field={field}
            value={values[field.key] ?? null}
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
 * The reasoning level is set in the language model's row.
 */
function visibleFields(fields: AiConfigField[], values: ConfigValues | null): AiConfigField[] {
  const llmEngine = toDecisionEngine(values?.[DECISION_ENGINE_CONFIG_KEY]) === "llm";
  return fields.filter((field) =>
    field.kind !== "reasoning" && !(llmEngine && field.catalogCapability === "decision"));
}
