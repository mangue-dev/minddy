"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { SettingsRow } from "@/components/settings/settings-ui";
import { ModelCombobox } from "@/components/agent/model-combobox";
import { LlmModelPicker, type LlmChoice } from "@/components/settings/llm-model-picker";
import type { AiConfigField } from "@/lib/ai-model-config";
import { isReasoningLevel, toReasoningLevel } from "@/lib/agent-reasoning";
import { toDecisionEngine } from "@/lib/decision-engine";
import { isImeComposing } from "@/lib/keyboard/ime";
import { ConfigSaveError, patchConfig, DECISION_MODEL_ERROR_KEYS, useFieldLabel, type ConfigValues, type AdminKey, type OnSaved } from "@/components/admin/admin-models-shared";

/** A standalone setting: its label and description come from the catalog. */
export function ConfigRow({
  field,
  value,
  onSaved,
}: {
  field: AiConfigField;
  value: string | null;
  onSaved: OnSaved;
}) {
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
    case "modelId":
      return <ModelIdRow field={field} label={label} desc={desc} value={value} onSaved={onSaved} />;
    case "count":
      return <ModelIdRow field={field} label={label} desc={desc} value={value} onSaved={onSaved} numeric />;
    case "engine":
      return <EngineRow field={field} label={label} desc={desc} value={value} onSaved={onSaved} />;
    case "model":
      return (
        <ModelRow
          field={field}
          label={label}
          desc={desc}
          value={value}
          onSaved={onSaved}
        />
      );
  }
}

/**
 * The instance's decision engine (MIN-980), as a switch: on, the language
 * model answers decisions; off, the decision model does. Accounts follow it
 * unless they chose their own.
 */
function EngineRow({
  field,
  label,
  desc,
  value,
  onSaved,
}: {
  field: AiConfigField;
  label: string;
  desc: string | null;
  value: string | null;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const saved = toDecisionEngine(value ?? field.fallback);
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
      hint={desc ?? undefined}
      htmlFor={`cfg-${field.key}`}
      control={
        <>
          {busy ? <Spinner className="shrink-0" /> : null}
          <Switch
            id={`cfg-${field.key}`}
            checked={saved === "llm"}
            onCheckedChange={(checked) => void toggle(checked)}
            disabled={busy}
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
  onSaved,
}: {
  modelField: AiConfigField;
  reasoningField: AiConfigField;
  values: ConfigValues;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const tAccount = useTranslations("Account");
  const label = useFieldLabel()(modelField);
  const descKey = `fields.${modelField.key}.desc` as AdminKey;
  const hint = t.has(descKey) ? t(descKey) : "";
  const savedModel = values[modelField.key]?.trim() || null;
  const storedLevel = values[reasoningField.key];
  const savedLevel = isReasoningLevel(storedLevel) ? storedLevel : null;
  const [busy, setBusy] = useState(false);

  const save = async (next: LlmChoice) => {
    if (busy) return;
    const changes: [string, string][] = [];
    if (next.model !== savedModel) changes.push([modelField.key, next.model ?? ""]);
    if (next.reasoningLevel !== savedLevel) changes.push([reasoningField.key, next.reasoningLevel ?? ""]);
    if (changes.length === 0) return;
    setBusy(true);
    try {
      for (const [key, value] of changes) {
        await patchConfig(key, value);
        // Only a save the server accepted moves the picker.
        onSaved(key, value);
      }
      toast.success(t("saved"));
    } catch (e) {
      const code = e instanceof ConfigSaveError ? e.code : null;
      const key = code ? DECISION_MODEL_ERROR_KEYS[code] : undefined;
      toast.error(key ? t(key) : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      label={label}
      hint={hint || undefined}
      control={
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-64 min-w-0">
            <LlmModelPicker
              scope="platform"
              value={{ model: savedModel, reasoningLevel: savedLevel }}
              applicationModel={modelField.fallback}
              defaultReasoning={toReasoningLevel(reasoningField.fallback)}
              onChange={(next) => void save(next)}
              disabled={busy}
              ariaLabel={label}
              labels={{ default: t("fieldDefault"), reset: tAccount("numoModelReset"), model: label }}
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
  value,
  onSaved,
}: {
  field: AiConfigField;
  label: string;
  desc: string | null;
  value: string | null;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  // The picker labels live in the Agent namespace: it’s the SAME
  // component than that of the agent, all its points of use share them.
  const tAgent = useTranslations("Agent");
  const saved = value ?? "";
  const [busy, setBusy] = useState(false);
  // The decision model is validated against its catalog on save (MIN-694):
  // free entry would only ever offer a value the server refuses.
  const isDecision = field.catalogCapability === "decision";

  const select = async (next: string) => {
    if (busy || next === saved) return;
    setBusy(true);
    try {
      await patchConfig(field.key, next);
      // Only a save the server accepted moves the picker: a refused model is
      // never displayed as the one in use.
      onSaved(field.key, next);
      toast.success(t("saved"));
    } catch (e) {
      const code = e instanceof ConfigSaveError ? e.code : null;
      const key = code ? DECISION_MODEL_ERROR_KEYS[code] : undefined;
      toast.error(key ? t(key) : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      label={label}
      hint={desc ?? undefined}
      control={
        <div className="flex min-w-0 items-center gap-2">
          <ModelCombobox
            scope="platform"
            capability={field.catalogCapability ?? "text"}
            value={saved}
            onChange={(next) => void select(next)}
            disabled={busy}
            defaultLabel={t("fieldDefault")}
            defaultModelId={field.fallback}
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
 * built-in default; emptying the field returns to it.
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
            placeholder={field.fallback}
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

