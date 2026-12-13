"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { HelpHint } from "@/components/settings/help-hint";
import { ByokModelCombobox } from "@/components/admin/byok-model-combobox";
import { REASONING_LABEL_KEYS } from "@/components/settings/llm-model-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { conversationReasoningLevels } from "@/lib/conversation-settings";
import { catalogModelReasoning } from "@/lib/model-reasoning-rules";
import { formatModelName } from "@/lib/model-display";
import { getAgentProvider } from "@/lib/agent-providers";
import { modelKeyFromByokConfigKey, type ByokCatalogProvider } from "@/lib/byok-model-catalog";
import { isModelCatalogCapability } from "@/lib/model-catalog-capability";
import { AI_TIER_MODEL_KEYS, AI_TIER_REASONING_KEYS, byokTierReasoningKey, tierOfByokConfigKey } from "@/lib/ai-router";
import type { AiConfigField } from "@/lib/ai-model-config";
import { isReasoningLevel, nearestReasoningLevel, reasoningLevelsFor, type ReasoningLevel } from "@/lib/agent-reasoning";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import { patchConfig, RowSkeleton, type ConfigValues, type AdminKey, type OnSaved } from "@/components/admin/admin-models-shared";
import { ConfigRow } from "@/components/admin/admin-models-rows";

/** Personal-key provider defaults, folded: they only concern BYOK members. */
export function ByokSection({
  byokByProvider,
  values,
  onSaved,
}: {
  byokByProvider: {
    map: Partial<Record<ByokCatalogProvider, AiConfigField[]>>;
    other: AiConfigField[];
  };
  values: ConfigValues | null;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const [open, setOpen] = useState(false);
  return (
    <section
      id={adminSectionAnchor(ADMIN_SECTIONS.modelsByok)}
      className="scroll-mt-20 rounded-xl"
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex items-center gap-1.5 px-0.5">
          <CollapsibleTrigger className="flex min-w-0 items-center gap-1.5 rounded-md text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {t("groups.byok.title")}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
            />
          </CollapsibleTrigger>
          <HelpHint>{t("groups.byok.desc")}</HelpHint>
        </div>
        <CollapsibleContent>
          <div className="mt-3 flex flex-col gap-4">
            {(Object.keys(byokByProvider.map) as ByokCatalogProvider[]).map((provider) => (
              <ByokProviderSection
                key={provider}
                provider={provider}
                fields={byokByProvider.map[provider] ?? []}
                values={values}
                loading={values === null}
                onSaved={onSaved}
              />
            ))}
            {byokByProvider.other.length > 0 ? (
              <SettingsGroup title={t("groups.byokOther")}>
                {byokByProvider.other.map((field) =>
                  values === null ? (
                    <RowSkeleton key={field.key} />
                  ) : (
                    <ConfigRow
                      key={field.key}
                      field={field}
                      values={values}
                      providers={[]}
                      onSaved={onSaved}
                    />
                  ),
                )}
              </SettingsGroup>
            ) : null}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}

/**
 * One BYOK provider, as one card with one row per call type (the language
 * model rows are its task tiers). Every control is the provider-aware picker
 * (`ByokModelCombobox`) — it lists this provider's native models with no API
 * key required, and keeps free entry for what the index does not mirror.
 */
function ByokProviderSection({
  provider,
  fields,
  values,
  loading,
  onSaved,
}: {
  provider: ByokCatalogProvider;
  fields: AiConfigField[];
  values: ConfigValues | null;
  loading: boolean;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const tAgent = useTranslations("Agent");
  // A tier's reasoning level is set in its model's row (MIN-1097).
  const ordered = useMemo(() => fields.filter((field) => field.kind !== "reasoning"), [fields]);

  return (
    <SettingsGroup
      title={getAgentProvider(provider)?.label ?? provider}
    >
      {ordered.map((field) => {
        // Feature rows speak the label of THEIR call type ("Assistant",
        // "Voice dictation"…); inside a provider-titled section that reads
        // better than the generated "Provider (key)" label of the flat list.
        // A language model row is one task tier's (MIN-1097).
        const tier = tierOfByokConfigKey(field.key);
        const modelKey = tier ? AI_TIER_MODEL_KEYS[tier] : modelKeyFromByokConfigKey(field.key);
        const label = modelKey
          ? t(`fields.${modelKey}.label` as AdminKey)
          : (field.adminLabel ?? t(`fields.${field.key}.label` as AdminKey));
        const reasoningKey = tier ? byokTierReasoningKey(provider, tier) : null;
        const reasoningField = reasoningKey ? fields.find((candidate) => candidate.key === reasoningKey) : undefined;
        return (
          <ByokModelRow
            key={field.key}
            field={field}
            reasoning={reasoningField && tier ? {
              field: reasoningField,
              value: values?.[reasoningField.key] ?? null,
              label: t(`fields.${AI_TIER_REASONING_KEYS[tier]}.label` as AdminKey),
            } : undefined}
            provider={provider}
            label={label}
            value={values?.[field.key] ?? null}
            loading={loading}
            onSaved={onSaved}
            defaultLabel={`${t("fieldDefault")} (${formatModelName(field.fallback) || field.fallback})`}
            placeholder={tAgent("modelSearchPlaceholder")}
            useCustomLabel={(query) => tAgent("modelUseCustom", { model: query })}
            loadingLabel={tAgent("modelSearchLoading")}
          />
        );
      })}
    </SettingsGroup>
  );
}

/**
 * A BYOK default row. The control depends on whether this provider has a
 * catalog-backed picker (OpenAI / Anthropic / Google, MIN-416): a real
 * searchable select fed server-side — or, for any other provider id, the old
 * free-text input, because their namespace cannot be derived from OpenRouter.
 */
function ByokModelRow({
  field,
  reasoning,
  provider,
  label,
  value,
  loading,
  onSaved,
  defaultLabel,
  placeholder,
  useCustomLabel,
  loadingLabel,
}: {
  field: AiConfigField;
  /** A language model tier's reasoning level, set beside its model. */
  reasoning?: { field: AiConfigField; value: string | null; label: string };
  provider: ByokCatalogProvider;
  label: string;
  value: string | null;
  loading: boolean;
  onSaved: OnSaved;
  defaultLabel: string;
  placeholder: string;
  useCustomLabel: (query: string) => string;
  loadingLabel: string;
}) {
  const t = useTranslations("Admin");
  const saved = (value ?? "").trim();
  const [busy, setBusy] = useState(false);

  const select = async (next: string) => {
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

  if (loading) {
    return (
      <div className="flex flex-col gap-2 py-3.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-full max-w-md" />
      </div>
    );
  }

  return (
    <SettingsRow
      label={label}
      hint={
        saved ? undefined : `${t("fieldDefault")} (${formatModelName(field.fallback) || field.fallback})`
      }
      control={
        <div className={cn("flex min-w-0 items-center gap-2", reasoning ? "sm:w-108" : "sm:w-72")}>
          <div className="min-w-0 flex-1">
            <ByokModelCombobox
              provider={provider}
              // BYOK rows only carry account capabilities; `decision` is platform-only.
              capability={isModelCatalogCapability(field.catalogCapability) ? field.catalogCapability : "text"}
              value={saved}
              defaultLabel={defaultLabel}
              onChange={(next) => void select(next)}
              disabled={busy}
              placeholder={placeholder}
              useCustomLabel={useCustomLabel}
              loadingLabel={loadingLabel}
            />
          </div>
          {reasoning ? (
            <ByokReasoningSelect
              provider={provider}
              model={saved || field.fallback}
              field={reasoning.field}
              value={reasoning.value}
              label={reasoning.label}
              onSaved={onSaved}
            />
          ) : null}
          {busy ? <Spinner className="shrink-0" /> : null}
        </div>
      }
    />
  );
}

const INSTANCE_REASONING = "instance";

/**
 * A personal-key tier's default reasoning level (MIN-1097): the levels the
 * provider's model offers, or the instance's level for the tier. A member's
 * own level still wins.
 */
function ByokReasoningSelect({
  provider,
  model,
  field,
  value,
  label,
  onSaved,
}: {
  provider: ByokCatalogProvider;
  model: string;
  field: AiConfigField;
  value: string | null;
  label: string;
  onSaved: OnSaved;
}) {
  const t = useTranslations("Admin");
  const tAgent = useTranslations("Agent");
  const levels = conversationReasoningLevels(reasoningLevelsFor(catalogModelReasoning(provider, model)));
  const saved = isReasoningLevel(value) ? nearestReasoningLevel(value, levels) : null;
  const [busy, setBusy] = useState(false);

  const select = async (next: string) => {
    const level = next === INSTANCE_REASONING ? "" : next;
    if (busy || level === (saved ?? "")) return;
    setBusy(true);
    try {
      await patchConfig(field.key, level);
      onSaved(field.key, level);
      toast.success(t("saved"));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Select value={saved ?? INSTANCE_REASONING} onValueChange={(next) => void select(next)} disabled={busy}>
      <SelectTrigger size="sm" className="w-36 shrink-0" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={INSTANCE_REASONING}>{t("byokReasoningInstance")}</SelectItem>
        {levels.map((level: ReasoningLevel) => (
          <SelectItem key={level} value={level}>{tAgent(REASONING_LABEL_KEYS[level])}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
