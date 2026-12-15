"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { ProviderOptionLabel } from "@/components/ai-provider-label";
import { useSharedAi } from "@/lib/use-shared-ai";
import { ModelCombobox } from "@/components/agent/model-combobox";
import { ByokConnectPanel } from "@/components/settings/byok-connect-panel";
import { LlmModelPicker } from "@/components/settings/llm-model-picker";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { useNumoPreferencesQuery, useSaveNumoPreferences } from "@/lib/use-numo-preferences-query";
import { useAiRoutesQuery, useSetAiRoute } from "@/lib/use-ai-routes-query";
import { useAiDecisionsQuery, useSaveAiDecisions } from "@/lib/use-ai-decisions-query";
import { DECISION_ENGINES, type DecisionEngine } from "@/lib/decision-engine";
import { aiKeysQueryKey, useAiKeysQuery } from "@/lib/use-ai-keys-query";
import { updateAiKeyPreferencesApi, type AiKey } from "@/lib/agent-keys-api";
import {
  SHARED_AI_PROVIDER,
  ROLE_USAGE_KEYS,
  type AiModelRole,
  type AiProviderChoice,
  type ByokModelKey,
} from "@/lib/ai-surfaces";
import type { AiProviderOption } from "@/lib/ai-provider-options";
import { AI_TASK_TIERS, type AiTaskTier } from "@/lib/ai-router";
import type { MessageKey } from "@/lib/i18n-keys";
import { modelCatalogCapabilityForKey } from "@/lib/model-catalog-capability";

/**
 * Minddy's AI settings: the providers the account can use, then a provider
 * for each model ROLE (MIN-954) — the language model that Numo and every
 * text feature run, the embedding model, speech to text, and decisions
 * (MIN-980). No feature chooses a provider or a model of its own. Choices
 * apply at once and roll back if the server refuses them.
 *
 * An instance without shared AI where the account has no working key has no
 * provider to choose (MIN-862): the models give way to the empty state of the
 * connected providers, whose one action adds a key.
 */
export function AccountAiKeysSection() {
  const t = useTranslations("Account");
  const sharedAi = useSharedAi();
  const { keys, loading } = useAiKeysQuery();
  const noProvider = sharedAi === null && !loading && !keys.some((key) => key.validated_at);
  return (
    <section aria-labelledby="minddy-ai-title" className="space-y-5">
      <header className="space-y-1">
        <h2 id="minddy-ai-title" className="text-base font-semibold">{t("aiGeneralTitle")}</h2>
        <p className="text-sm text-muted-foreground">
          {t(sharedAi === "cloud_plan" ? "aiGeneralDescription"
            : sharedAi === "instance" ? "aiGeneralDescriptionInstance" : "aiGeneralDescriptionOwnKeys")}
        </p>
      </header>
      <SettingsGroup anchor={SETTINGS_SECTIONS.accountAiProvider}
        title={t("aiConnectedProviders")} variant="block">
        <ByokConnectPanel mode="settings" />
      </SettingsGroup>
      {!noProvider && (
        <SettingsGroup anchor={SETTINGS_SECTIONS.accountAiUsages} title={t("aiUsagesTitle")}>
          <LanguageModelRows />
          <RoleRow role="embedding" />
          <RoleRow role="transcription" />
          <DecisionRow />
        </SettingsGroup>
      )}
    </section>
  );
}

/**
 * Provider choice for a call type. Only listed providers are ever shown
 * (MIN-862): a route the list lacks reads as no choice yet, never as a
 * provider of its own. A single option already chosen is shown as plain text.
 */
function ProviderSelect({ value, options, onChange, ariaLabel, loading }: {
  value: AiProviderChoice | null;
  options: AiProviderOption[];
  onChange: (value: AiProviderChoice) => void;
  ariaLabel: string;
  loading?: boolean;
}) {
  const t = useTranslations("Account");
  if (loading) return <Skeleton className="h-9 w-full" />;
  const current = options.find((option) => option.id === value);
  if (options.length === 0) {
    return <span className="flex h-9 items-center text-sm text-muted-foreground sm:justify-end">{t("aiProviderNone")}</span>;
  }
  if (options.length === 1 && current) {
    return <span className="flex h-9 items-center text-sm sm:justify-end"><ProviderOptionLabel option={current} /></span>;
  }
  return (
    <Select value={current?.id ?? ""} onValueChange={(next) => onChange(next as AiProviderChoice)}>
      <SelectTrigger className="w-full" aria-label={ariaLabel}>
        <SelectValue placeholder={t("aiProviderChoose")}>
          {current ? <ProviderOptionLabel option={current} /> : null}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}><ProviderOptionLabel option={option} /></SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The row's controls: the provider, then the model when one can be chosen. */
function UsageControls({ provider, model }: { provider: ReactNode; model?: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2 sm:w-72">
      {provider}
      {model}
    </div>
  );
}

function useModelCopy() {
  const ta = useTranslations("Agent");
  return {
    placeholder: ta("modelSearchPlaceholder"),
    emptyLabel: ta("modelSearchEmpty"),
    loadingLabel: ta("modelSearchLoading"),
    freeTextLabel: (model: string) => ta("modelUseCustom", { model }),
  };
}

const TIER_LABEL_KEYS: Record<AiTaskTier, { label: MessageKey<"Account">; hint: MessageKey<"Account"> }> = {
  light: { label: "aiTier_light", hint: "aiTierHint_light" },
  standard: { label: "aiTier_standard", hint: "aiTierHint_standard" },
  complex: { label: "aiTier_complex", hint: "aiTierHint_complex" },
};

/**
 * The language model (MIN-954): its provider, which Numo and every text
 * feature run. On a personal key, one row per task tier of the Auto router
 * (MIN-1097) then sets that tier's model and the reasoning level it runs
 * at. The instance's provider runs the administrator's models and levels,
 * so only a personal key offers them.
 */
function LanguageModelRows() {
  const t = useTranslations("Account");
  const preferences = useNumoPreferencesQuery();
  const save = useSaveNumoPreferences(() => toast.error(t("numoModelSaveError")));
  const data = preferences.data;
  const provider = data?.provider ?? null;
  const label = t("aiRole_llm");
  return (
    <>
      <SettingsRow
        label={label}
        hint={t("aiRoleHint_llm")}
        control={
          <UsageControls
            provider={<ProviderSelect value={provider} options={data?.providers ?? []}
              ariaLabel={t("aiUsageProvider", { usage: label })} loading={preferences.isPending}
              onChange={(next) => save.mutate({ provider: next, default_model: null, reasoning_level: null })} />}
          />
        }
      >
        {/* A failed background refresh keeps the loaded preference usable, as
            every other read does; only a preference that never loaded is an error. */}
        {preferences.error && !data && <p role="alert" className="py-2 text-sm text-destructive">{t("numoModelLoadError")}</p>}
      </SettingsRow>
      {data && provider && !data.model_locked && AI_TASK_TIERS.map((tier) => {
        const tierLabel = t(TIER_LABEL_KEYS[tier].label);
        const choice = data.tiers[tier];
        return (
          <SettingsRow
            key={tier}
            label={tierLabel}
            hint={t(TIER_LABEL_KEYS[tier].hint)}
            control={
              <div className="w-full sm:w-72">
                {/* The reasoning level is the language model's alone: embeddings,
                    speech to text and decisions have none to choose. */}
                <LlmModelPicker provider={provider}
                  value={{ model: choice.model, reasoningLevel: choice.reasoning_level }}
                  applicationModel={choice.application_model}
                  defaultReasoning={choice.application_reasoning_level ?? undefined}
                  onChange={(next) => save.mutate({
                    provider, tier, default_model: next.model, reasoning_level: next.reasoningLevel,
                  })}
                  ariaLabel={tierLabel}
                  labels={{ model: tierLabel }} />
              </div>
            }
          />
        );
      })}
    </>
  );
}

/**
 * Embeddings or speech to text: a provider, and a key's model for it. An
 * instance AI whose providers do not run the role (Anthropic alone, MIN-1182)
 * is not offered for it: the row says so, and the account's own providers
 * that run it remain to choose.
 */
function RoleRow({ role }: { role: Exclude<AiModelRole, "llm"> }) {
  const usageKey = ROLE_USAGE_KEYS[role];
  const t = useTranslations("Account");
  const sharedAi = useSharedAi();
  const routes = useAiRoutesQuery();
  const { keys, sharedAi: servesAccount, sharedAiRoles } = useAiKeysQuery();
  const setRoute = useSetAiRoute(() => toast.error(t("aiUsageSaveError")));
  const provider = routes.data?.routes[usageKey] ?? null;
  const key = !provider || provider === SHARED_AI_PROVIDER
    ? undefined
    : keys.find((entry) => entry.provider === provider);
  const label = t(`aiRole_${role}`);
  const notOnInstance = sharedAi === "instance" && servesAccount !== false &&
    sharedAiRoles !== undefined && !sharedAiRoles.includes(role);
  return (
    <SettingsRow
      label={label}
      hint={t(`aiRoleHint_${role}`)}
      control={
        <UsageControls
          provider={<ProviderSelect value={provider} options={routes.data?.options[usageKey] ?? []}
            ariaLabel={t("aiUsageProvider", { usage: label })} loading={routes.isPending}
            onChange={(next) => setRoute.mutate({ usage: usageKey, provider: next })} />}
          model={key ? <KeyModel aiKey={key} usageKey={usageKey} label={label} /> : undefined}
        />
      }
    >
      {notOnInstance && !provider && !routes.isPending && (
        <p className="text-sm text-muted-foreground">{t("aiRoleNotOnInstance")}</p>
      )}
    </SettingsRow>
  );
}

/** The model a key runs for one call type, saved optimistically. */
function KeyModel({ aiKey, usageKey, label }: { aiKey: AiKey; usageKey: ByokModelKey; label: string }) {
  const t = useTranslations("Account");
  const modelCopy = useModelCopy();
  const queryClient = useQueryClient();
  const saveModel = async (model: string) => {
    const previous = queryClient.getQueryData<{ keys: AiKey[] }>(aiKeysQueryKey);
    const featureModels = { ...aiKey.feature_models, [usageKey]: model };
    queryClient.setQueryData<{ keys: AiKey[] }>(aiKeysQueryKey, (data) => data && {
      ...data,
      keys: data.keys.map((entry) => entry.id === aiKey.id ? { ...entry, feature_models: featureModels } : entry),
    });
    try {
      await updateAiKeyPreferencesApi({ key_id: aiKey.id, feature_models: featureModels });
    } catch {
      if (previous) queryClient.setQueryData(aiKeysQueryKey, previous);
      toast.error(t("aiUsageSaveError"));
    } finally {
      void queryClient.invalidateQueries({ queryKey: aiKeysQueryKey });
    }
  };
  return (
    <ModelCombobox scope="byok" providerChoice={aiKey.provider}
      capability={modelCatalogCapabilityForKey(usageKey)}
      value={aiKey.feature_models[usageKey] ?? ""}
      onChange={(value) => void saveModel(value)}
      defaultLabel={t("byokModelDefault")}
      defaultModelId={aiKey.resolved_feature_models?.[usageKey] ?? null}
      {...modelCopy} ariaLabel={t("aiUsageModel", { usage: label })} />
  );
}

const ENGINE_LABEL_KEYS: Record<DecisionEngine, "aiDecisionEngine_model" | "aiDecisionEngine_llm"> = {
  model: "aiDecisionEngine_model",
  llm: "aiDecisionEngine_llm",
};

/**
 * Decisions (MIN-980), as plain choices top to bottom: the kind of model,
 * the provider, then a personal key's model. The instance's kind is marked
 * as the default, and choosing it follows the administrator again. Decision
 * models exist only on OpenRouter, so a decision model lists only an
 * OpenRouter key; a language model lists every key that serves text. Until
 * the account chooses, the server shows the provider decisions run on.
 */
function DecisionRow() {
  const t = useTranslations("Account");
  const sharedAi = useSharedAi();
  const modelCopy = useModelCopy();
  const query = useAiDecisionsQuery();
  const save = useSaveAiDecisions(() => toast.error(t("aiUsageSaveError")));
  const data = query.data;
  const instanceEngine = data?.instance_engine ?? "model";
  // What decisions run on now, and only the engines something the account
  // can use answers (MIN-1183): no decision model without OpenRouter.
  const engine = data?.current_engine ?? data?.engine ?? instanceEngine;
  const engines: readonly DecisionEngine[] = data?.engines?.length ? data.engines : DECISION_ENGINES;
  const noSharedDecisionModel = sharedAi === "instance" && data?.shared_engines !== undefined &&
    !data.shared_engines.includes("model");
  const provider = data?.provider ?? null;
  const ownKey = provider && provider !== SHARED_AI_PROVIDER ? provider : null;
  const label = t("aiRole_decision");
  const options = data?.providers ?? [];
  const engineLabel = (value: DecisionEngine) => value === instanceEngine
    ? t("aiDecisionEngineDefault", { engine: t(ENGINE_LABEL_KEYS[value]) })
    : t(ENGINE_LABEL_KEYS[value]);
  return (
    <SettingsRow
      label={label}
      hint={t("aiRoleHint_decision")}
      help={t(sharedAi === "cloud_plan" ? "aiDecisionHelp"
        : noSharedDecisionModel ? "aiDecisionHelpInstanceNoModel"
          : sharedAi === "instance" ? "aiDecisionHelpInstance" : "aiDecisionHelpOwnKeys")}
      control={
        <UsageControls
          provider={
            <>
              {engines.length === 1 && engines[0] === engine ? (
                <span className="flex h-9 items-center text-sm sm:justify-end">{engineLabel(engine)}</span>
              ) : (
                <Select value={engine} disabled={!data}
                  // The instance's kind follows the administrator rather than pinning it.
                  onValueChange={(next) => save.mutate({ engine: next === instanceEngine ? null : next as DecisionEngine })}>
                  <SelectTrigger className="w-full" aria-label={t("aiDecisionEngineLabel")}>
                    <SelectValue>{engineLabel(engine)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {engines.map((value) => (
                      <SelectItem key={value} value={value}>{engineLabel(value)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <ProviderSelect value={provider} options={options}
                ariaLabel={t("aiUsageProvider", { usage: label })} loading={query.isPending}
                onChange={(next) => save.mutate({ provider: next })} />
            </>
          }
          model={ownKey ? (
            <ModelCombobox scope="byok" providerChoice={ownKey}
              capability={engine === "model" ? "decision" : "text"}
              value={data?.model ?? ""}
              onChange={(value) => save.mutate({ model: value || null })}
              defaultLabel={t("byokModelDefault")}
              defaultModelId={data?.default_model ?? null}
              {...modelCopy}
              // A decision model must be one the key's catalog lists.
              freeTextLabel={engine === "model" ? undefined : modelCopy.freeTextLabel}
              ariaLabel={t("aiUsageModel", { usage: label })} />
          ) : undefined}
        />
      }
    >
      {query.error && !data && <p role="alert" className="py-2 text-sm text-destructive">{t("aiDecisionLoadError")}</p>}
    </SettingsRow>
  );
}
