"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProviderLogo } from "@/components/model-logo";
import { toast } from "sonner";
import { SettingsRow } from "@/components/settings/settings-ui";
import { ModelCombobox } from "@/components/agent/model-combobox";
import { LlmModelPicker, type LlmChoice } from "@/components/settings/llm-model-picker";
import { providerConfigKey, type AiConfigField } from "@/lib/ai-model-config";
import { getAgentProvider } from "@/lib/agent-providers";
import type { InstanceAiProviderId } from "@/lib/instance-ai-providers";
import { isReasoningLevel, toReasoningLevel } from "@/lib/agent-reasoning";
import { decisionModelServed, toDecisionEngine } from "@/lib/decision-engine";
import { isImeComposing } from "@/lib/keyboard/ime";
import {
  patchConfig,
  roleDefaultModel,
  roleProviderState,
  useFieldLabel,
  useConfigSaveErrorToast,
  useModelUnserved,
  useRecommendedModels,
  type ConfigValues,
  type AdminKey,
  type OnSaved,
  type RoleProviderState,
} from "@/components/admin/admin-models-shared";

/** A standalone setting: its label and description come from the catalog. */
export function ConfigRow({
  field,
  values,
  providers,
  onSaved,
}: {
  field: AiConfigField;
  values: ConfigValues;
  /** The providers the instance shares (MIN-852). */
  providers: readonly InstanceAiProviderId[];
  onSaved: OnSaved;
}) {
  const value = values[field.key] ?? null;
  const t = useTranslations("Admin");
  const label = useFieldLabel()(field);
  // Optional description: a field whose label is sufficient does not have one.
  // Cast: the key is built at runtime and escapes the typed catalog.
  const descKey = `fields.${field.key}.desc` as AdminKey;
  const desc = field.adminLabel ? null : t.has(descKey) ? t(descKey) : null;

  switch (field.kind) {
    case "reasoning":
      // Set with the language model, in `LlmRow`.
      return null;
    case "provider":
      // Set with the role's model, in `LlmRow` and `ModelRow`.
      return null;
    case "modelId":
      return <ModelIdRow field={field} label={label} desc={desc} value={value} onSaved={onSaved} />;
    case "count":
      return <ModelIdRow field={field} label={label} desc={desc} value={value} onSaved={onSaved} numeric />;
    case "engine":
      return (
        <EngineRow field={field} label={label} desc={desc} value={value} providers={providers} onSaved={onSaved} />
      );
    case "model":
      return (
        <ModelRow
          field={field}
          label={label}
          desc={desc}
          values={values}
          providers={providers}
          onSaved={onSaved}
        />
      );
  }
}

function providerName(provider: InstanceAiProviderId): string {
  return getAgentProvider(provider)?.label ?? provider;
}

/**
 * Saves a role's model next to its provider (MIN-852): a role without a
 * provider row reads as OpenRouter, so the row is written first whenever the
 * picker lists another provider.
 */
async function saveRoleModel(
  field: AiConfigField,
  state: RoleProviderState,
  model: string,
  onSaved: OnSaved,
): Promise<void> {
  if (model && (state.stored ?? "openrouter") !== state.listed) {
    await patchConfig(providerConfigKey(field.key), state.listed);
    onSaved(providerConfigKey(field.key), state.listed);
  }
  await patchConfig(field.key, model);
  onSaved(field.key, model);
}

/**
 * The provider of a role (MIN-852), like an account's provider in its AI
 * settings: one for the three language-model tiers, one each for embeddings
 * and speech to text. It offers the instance's providers that serve the role;
 * moving to another one returns the role's models to that provider's
 * defaults, since a model id belongs to its provider.
 */
export function RoleProviderRow({
  modelFields,
  roleLabel,
  values,
  providers,
  onSaved,
}: {
  /** The model fields that run on this provider (the three tiers, or one role). */
  modelFields: readonly AiConfigField[];
  roleLabel: string;
  values: ConfigValues;
  providers: readonly InstanceAiProviderId[];
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const [busy, setBusy] = useState(false);
  const first = modelFields[0];
  if (!first) return null;
  const state = roleProviderState(first.key, values, providers);
  const label = t("aiProviders.roleProvider");
  if (state.serving.length === 0) return <SettingsRow label={label} hint={t("aiProviders.roleUnserved")} />;
  const options = state.unavailable ? [...state.serving, state.chosen] : state.serving;

  const change = async (provider: InstanceAiProviderId) => {
    if (busy || (provider === state.chosen && state.stored === provider)) return;
    setBusy(true);
    try {
      const key = providerConfigKey(first.key);
      await patchConfig(key, provider);
      onSaved(key, provider);
      for (const field of modelFields) {
        if (!values[field.key]?.trim()) continue;
        await patchConfig(field.key, "");
        onSaved(field.key, "");
      }
      toast.success(t("saved"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      label={label}
      hint={state.unavailable
        ? t("providerUnavailable", { provider: providerName(state.chosen), fallback: providerName(state.listed) })
        : undefined}
      control={
        <div className="flex items-center gap-2">
          <Select
            value={state.unavailable ? state.chosen : state.listed}
            onValueChange={(next) => void change(next as InstanceAiProviderId)}
            disabled={busy}
          >
            <SelectTrigger className="w-64 max-w-full" aria-label={t("providerSelectLabel", { role: roleLabel })}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((provider) => (
                <SelectItem key={provider} value={provider} disabled={!state.serving.includes(provider)}>
                  <span className="inline-flex items-center gap-2">
                    <ProviderLogo provider={provider} size={14} />
                    {providerName(provider)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {busy ? <Spinner className="shrink-0" /> : null}
        </div>
      }
    />
  );
}

/**
 * The instance's decision engine (MIN-980), as a switch: on, the language
 * model answers decisions; off, the decision model does. Accounts follow it
 * unless they chose their own. When no provider of the instance runs a
 * decision model (MIN-1183), the switch shows the language model it falls
 * back to, locked, and says why.
 */
function EngineRow({
  field,
  label,
  desc,
  value,
  providers,
  onSaved,
}: {
  field: AiConfigField;
  label: string;
  desc: string | null;
  value: string | null;
  providers: readonly InstanceAiProviderId[];
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const saved = toDecisionEngine(value ?? field.fallback);
  const modelServed = decisionModelServed(providers);
  const [busy, setBusy] = useState(false);

  const toggle = async (useLlm: boolean) => {
    const next = useLlm ? "llm" : "model";
    if (busy || next === saved) return;
    setBusy(true);
    try {
      await patchConfig(field.key, next);
      onSaved(field.key, next);
      toast.success(t("saved"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      label={label}
      hint={modelServed ? (desc ?? undefined) : t("decisionModelUnserved")}
      htmlFor={`cfg-${field.key}`}
      control={
        <>
          {busy ? <Spinner className="shrink-0" /> : null}
          <Switch
            id={`cfg-${field.key}`}
            checked={!modelServed || saved === "llm"}
            onCheckedChange={(checked) => void toggle(checked)}
            disabled={busy || !modelServed}
          />
        </>
      }
    />
  );
}

/**
 * The instance's language model and its reasoning level, in the account's
 * picker (`LlmModelPicker`) over the platform catalog: the model, a reset,
 * then the levels this model offers. Each value saves on its own; an
 * emptied one returns to its built-in default.
 */
export function LlmRow({
  modelField,
  reasoningField,
  values,
  providers,
  onSaved,
}: {
  modelField: AiConfigField;
  reasoningField: AiConfigField;
  values: ConfigValues;
  providers: readonly InstanceAiProviderId[];
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const showConfigSaveError = useConfigSaveErrorToast();
  const tAccount = useTranslations("Account");
  const label = useFieldLabel()(modelField);
  const descKey = `fields.${modelField.key}.desc` as AdminKey;
  const providerState = roleProviderState(modelField.key, values, providers);
  // A saved model OpenRouter dropped runs the default model meanwhile (MIN-1193).
  const unserved = useModelUnserved(modelField.key);
  const hint = unserved ? t("modelUnserved") : t.has(descKey) ? t(descKey) : undefined;
  // A role whose provider has no key runs its fallback's default model, and
  // an OpenRouter id is not a model of another provider (MIN-1180).
  const savedModel = providerState.savedModelApplies ? values[modelField.key]?.trim() || null : null;
  const roleDefault = roleDefaultModel(modelField, providerState.listed, values, useRecommendedModels());
  const storedLevel = values[reasoningField.key];
  const savedLevel = isReasoningLevel(storedLevel) ? storedLevel : null;
  const [busy, setBusy] = useState(false);

  const run = async (write: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      // Only a save the server accepted moves the picker.
      await write();
      toast.success(t("saved"));
    } catch (e) {
      showConfigSaveError(e);
    } finally {
      setBusy(false);
    }
  };

  const save = (next: LlmChoice) => {
    const modelChanged = next.model !== savedModel;
    const levelChanged = next.reasoningLevel !== savedLevel;
    if (!modelChanged && !levelChanged) return;
    void run(async () => {
      if (modelChanged) await saveRoleModel(modelField, providerState, next.model ?? "", onSaved);
      if (levelChanged) {
        await patchConfig(reasoningField.key, next.reasoningLevel ?? "");
        onSaved(reasoningField.key, next.reasoningLevel ?? "");
      }
    });
  };

  return (
    <SettingsRow
      label={label}
      hint={hint}
      control={
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-64 min-w-0">
            <LlmModelPicker
              scope="platform"
              provider={providerState.listed}
              value={{ model: savedModel, reasoningLevel: savedLevel }}
              applicationModel={roleDefault.model}
              defaultReasoning={toReasoningLevel(reasoningField.fallback)}
              onChange={(next) => void save(next)}
              disabled={busy}
              ariaLabel={label}
              labels={{
                default: roleDefault.recommended ? t("recommendedByMinddy") : t("fieldDefault"),
                reset: tAccount("numoModelReset"),
                model: label,
              }}
            />
          </div>
          {busy ? <Spinner className="shrink-0" /> : null}
        </div>
      }
    />
  );
}

/**
 * A template setting. The control is the app picker (`ModelCombobox`,
 * scope `platform`): we choose a BRAND and a NAME — the OpenRouter id does not
 * is not displayed anywhere, it is a transport detail.
 *
 * The catalog comes from the platform key, not from the BYOK of the admin who is viewing:
 * these models run on the platform, an Anthropic id written here would be
 * broken at runtime. Free entry remains available (a model just released
 * may be missing from the catalog), and “default model” clears the setting — it
 * then follows the built-in default instead of being pinned to its current value.
 *
 * No more “Save” button: a choice in a list is a unique act,
 * it registers on selection.
 */
function ModelRow({
  field,
  label,
  desc,
  values,
  providers,
  onSaved,
}: {
  field: AiConfigField;
  label: string;
  desc: string | null;
  values: ConfigValues;
  providers: readonly InstanceAiProviderId[];
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const showConfigSaveError = useConfigSaveErrorToast();
  // The picker labels live in the Agent namespace: it’s the SAME
  // component than that of the agent, all its points of use share them.
  const tAgent = useTranslations("Agent");
  // The decision model is validated against its catalog on save (MIN-694):
  // free entry would only ever offer a value the server refuses. It only
  // exists on OpenRouter, so it has no provider (MIN-852).
  const isDecision = field.catalogCapability === "decision";
  const providerState = roleProviderState(field.key, values, isDecision ? ["openrouter"] : providers);
  // A saved model OpenRouter dropped runs the default model meanwhile (MIN-1193).
  const unserved = useModelUnserved(field.key);
  const hint = unserved ? t("modelUnserved") : desc ?? undefined;
  const saved = providerState.savedModelApplies ? values[field.key] ?? "" : "";
  const roleDefault = roleDefaultModel(field, providerState.listed, values, useRecommendedModels());
  const [busy, setBusy] = useState(false);

  const run = async (write: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      // Only a save the server accepted moves the picker: a refused model is
      // never displayed as the one in use.
      await write();
      toast.success(t("saved"));
    } catch (e) {
      showConfigSaveError(e);
    } finally {
      setBusy(false);
    }
  };

  const select = (next: string) => {
    if (next === saved) return;
    void run(() => saveRoleModel(field, providerState, next, onSaved));
  };

  return (
    <SettingsRow
      label={label}
      hint={hint}
      control={
        <div className="flex min-w-0 items-center gap-2">
          <ModelCombobox
            scope="platform"
            capability={field.catalogCapability ?? "text"}
            providerChoice={isDecision ? undefined : providerState.listed}
            value={saved}
            onChange={select}
            disabled={busy}
            defaultLabel={roleDefault.recommended ? t("recommendedByMinddy") : t("fieldDefault")}
            defaultModelId={roleDefault.model}
            placeholder={tAgent("modelSearchPlaceholder")}
            emptyLabel={tAgent("modelSearchEmpty")}
            loadingLabel={tAgent("modelSearchLoading")}
            freeTextLabel={
              isDecision ? undefined : (query) => tAgent("modelUseCustom", { model: query })
            }
          />
          {busy ? <Spinner className="shrink-0" /> : null}
        </div>
      }
    />
  );
}

/**
 * A model id ENTERED, not chosen: the defaults of personal-key providers live
 * in the provider's own namespace (`claude-sonnet-5`, not
 * `anthropic/claude-sonnet-5`), so the platform picker, which lists OpenRouter
 * ids, would write values that break at runtime. The placeholder shows the
 * default (the one minddy Cloud recommends, else the built-in one, MIN-1184);
 * emptying the field returns to it.
 */
function ModelIdRow({
  field,
  label,
  desc,
  value,
  onSaved,
  numeric = false,
}: {
  field: AiConfigField;
  label: string;
  desc: string | null;
  value: string | null;
  onSaved: OnSaved;
  /** A `count`: a whole number, empty for the default. */
  numeric?: boolean;
}) {
  const t = useTranslations("Admin");
  const recommended = useRecommendedModels()[field.key];
  const saved = (value ?? "").trim();
  const [draft, setDraft] = useState(saved);
  useEffect(() => setDraft(saved), [saved]);
  const [busy, setBusy] = useState(false);

  const commit = async () => {
    const trimmed = draft.trim();
    // A count is stored without leading zeros: compare and reflect it the same way.
    const next = numeric && /^\d+$/.test(trimmed) ? String(Number(trimmed)) : trimmed;
    if (busy || next === saved) return;
    setBusy(true);
    try {
      await patchConfig(field.key, next);
      onSaved(field.key, next);
      setDraft(next);
      toast.success(t("saved"));
    } catch (e) {
      setDraft(saved);
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      htmlFor={`cfg-${field.key}`}
      label={label}
      hint={desc ?? undefined}
      control={
        <>
          <Input
            id={`cfg-${field.key}`}
            value={draft}
            placeholder={recommended || field.fallback}
            disabled={busy}
            spellCheck={false}
            inputMode={numeric ? "numeric" : undefined}
            className={numeric ? "w-24" : "w-64"}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void commit()}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !isImeComposing(e)) e.currentTarget.blur();
              if (e.key === "Escape") setDraft(saved);
            }}
          />
          {busy ? <Spinner className="shrink-0" /> : null}
        </>
      }
    />
  );
}

