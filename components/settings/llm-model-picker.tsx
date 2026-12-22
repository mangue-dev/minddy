"use client";

import { useTranslations } from "next-intl";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModelCombobox } from "@/components/agent/model-combobox";
import {
  MODEL_REASONING_CONTROL_CLASS, ModelReasoningControlContent, ModelReasoningPopover,
} from "@/components/agent/model-reasoning-popover";
import { ModelLogo, ProviderLogo } from "@/components/model-logo";
import {
  DEFAULT_REASONING_LEVEL,
  nearestReasoningLevel,
  reasoningLevelsFor,
  type ReasoningLevel,
} from "@/lib/agent-reasoning";
import type { AiProviderChoice } from "@/lib/ai-surfaces";
import { conversationReasoningLevels } from "@/lib/conversation-settings";
import { formatModelName } from "@/lib/model-display";
import { catalogModelReasoning } from "@/lib/model-reasoning-rules";
import { useAgentModelsQuery, useReasoningLevelsFor, type AgentModelsScope } from "@/lib/use-agent-models-query";
import { REASONING_LABEL_KEYS } from "@/lib/reasoning-labels";

export type LlmChoice = { model: string | null; reasoningLevel: ReasoningLevel | null };

/**
 * A language model and its reasoning level: the shared model popover
 * (`ModelReasoningPopover`: the model, a reset, then the reasoning slider), behind a
 * trigger shaped like the other selects of the row. `null` follows the
 * default model and the default reasoning level. A model change keeps the
 * chosen level, placed on the new model's nearest one.
 *
 * The account's settings list one provider's models for a personal key
 * (scope `assistant`); the instance administration lists the platform's
 * (scope `platform`), with its own labels and built-in level.
 */
export function LlmModelPicker({
  scope = "assistant",
  provider,
  value,
  applicationModel,
  onChange,
  disabled,
  ariaLabel,
  labels,
  defaultReasoning,
}: {
  scope?: Extract<AgentModelsScope, "assistant" | "platform">;
  /** The provider whose models are listed: a personal key's, or one the instance shares (MIN-852). */
  provider?: AiProviderChoice;
  value: LlmChoice;
  applicationModel: string | null;
  onChange: (next: LlmChoice) => void;
  disabled?: boolean;
  ariaLabel: string;
  /** Overrides the account's wording of the default, the reset and the model list. */
  labels?: { default?: string; reset?: string; model?: string };
  /** The level a `null` reasoning follows; the catalog's when omitted. */
  defaultReasoning?: ReasoningLevel;
}) {
  const t = useTranslations("Agent");
  const tAccount = useTranslations("Account");
  const defaultLabel = labels?.default ?? t("modelChoose");
  const resetLabel = labels?.reset ?? tAccount("numoModelReset");
  const modelLabel = labels?.model ?? tAccount("numoDefaultModel");
  const catalog = useAgentModelsQuery(scope, "text", provider);
  const resolvedModel = value.model || applicationModel;
  const reasoningLevels = conversationReasoningLevels(
    useReasoningLevelsFor(resolvedModel, scope, provider),
  );
  const displayedReasoning = nearestReasoningLevel(
    value.reasoningLevel ?? defaultReasoning ?? catalog.defaultReasoning ?? DEFAULT_REASONING_LEVEL,
    reasoningLevels,
  );

  const logoFor = (modelId: string) =>
    catalog.provider === "openrouter" ? <ModelLogo model={modelId} /> : <ProviderLogo provider={catalog.provider} />;

  const changeModel = (next: string) => {
    const model = next || null;
    const target = model ?? applicationModel;
    const entry = target ? catalog.models.find((candidate) => candidate.id === target) : undefined;
    const levels = conversationReasoningLevels(
      reasoningLevelsFor(catalogModelReasoning(catalog.provider, target, entry)),
    );
    onChange({
      model,
      reasoningLevel: value.reasoningLevel === null ? null : nearestReasoningLevel(value.reasoningLevel, levels),
    });
  };
  const changeReasoning = (level: ReasoningLevel) => {
    if (level !== value.reasoningLevel) onChange({ model: value.model, reasoningLevel: level });
  };
  const reset = () => onChange({ model: null, reasoningLevel: null });

  return (
    <ModelReasoningPopover
      mobileTitle={ariaLabel}
      reasoningAriaLabel={t("reasoning")}
      levels={reasoningLevels}
      level={displayedReasoning}
      levelLabel={(level) => t(REASONING_LABEL_KEYS[level])}
      onLevelChange={changeReasoning}
      reset={{ label: resetLabel, disabled: value.model === null && value.reasoningLevel === null, onReset: reset }}
      trigger={({ open, reasoning }) => (
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className="flex min-w-0 items-center gap-2">
            {resolvedModel ? logoFor(resolvedModel) : null}
            <span className="truncate">
              {resolvedModel ? formatModelName(resolvedModel) : defaultLabel}
            </span>{" "}
            <span className="shrink-0 text-muted-foreground">{reasoning}</span>
          </span>
          <ChevronDownIcon className="pointer-events-none ml-2 size-4 shrink-0 text-muted-foreground" />
        </Button>
      )}
      modelControl={(reasoning) => (
        <ModelCombobox
          value={value.model ?? ""}
          onChange={changeModel}
          defaultLabel={defaultLabel}
          allowDefault={labels?.default !== undefined}
          defaultModelId={applicationModel}
          placeholder={t("modelSearchPlaceholder")}
          emptyLabel={t("modelSearchEmpty")}
          loadingLabel={t("modelSearchLoading")}
          freeTextLabel={(query) => t("modelUseCustom", { model: query })}
          variant="compact"
          ariaLabel={modelLabel}
          triggerClassName={MODEL_REASONING_CONTROL_CLASS}
          triggerContent={(
            <ModelReasoningControlContent
              reasoning={reasoning}
              model={resolvedModel ? formatModelName(resolvedModel) : t("modelSearchLoading")}
            />
          )}
          scope={scope}
          capability="text"
          providerChoice={provider}
        />
      )}
    />
  );
}
