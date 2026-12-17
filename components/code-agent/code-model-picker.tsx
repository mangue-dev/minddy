"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, CheckIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { Slider } from "@/components/ui/slider";
import { REASONING_LABEL_KEYS } from "@/components/settings/llm-model-picker";
import { isReasoningLevel } from "@/lib/agent-reasoning";
import { codeModelLabel, type CodeAgentCapabilities, type CodeAgentModel } from "@/lib/code-agent/capabilities";
import { codeEffortFor, codeModelOf, groupCodeModels } from "@/lib/code-agent/model-options";
import { cn } from "@/lib/utils";

type AgentTranslate = ReturnType<typeof useTranslations<"Agent">>;

/** A thinking level in the interface's words when it is a known one, else as the CLI names it. */
export function codeEffortLabel(effort: string, t: AgentTranslate): string {
  return isReasoningLevel(effort) ? t(REASONING_LABEL_KEYS[effort]) : effort;
}

/**
 * The model and thinking level of a code agent session (MIN-1132), from the
 * lists the CLI declared: the reasoning slider of Numo's model picker over a
 * searchable model list. Models that declare a provider (OpenCode) are
 * grouped under it, and the search reads the provider and the model. The
 * thinking level follows the model: a level the new model lacks falls back to
 * its default.
 */
export function CodeModelPicker({
  capabilities,
  model,
  effort,
  onChange,
  disabled,
}: {
  capabilities: CodeAgentCapabilities | null;
  model: string | null;
  effort: string | null;
  onChange: (model: string | null, effort: string | null) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const current = codeModelOf(capabilities, model);
  const groups = useMemo(() => groupCodeModels(capabilities?.models ?? [], query), [capabilities, query]);
  const efforts = current?.efforts ?? [];
  const shownEffort = effort ?? current?.defaultEffort ?? null;
  const effortIndex = dragIndex ?? Math.max(0, shownEffort ? efforts.indexOf(shownEffort) : 0);
  const sliderEffort = efforts[effortIndex] ?? shownEffort;

  const modelText = model
    ? codeModelLabel(capabilities, model) ?? model
    : current?.label ?? t("modelDefault");
  const effortText = shownEffort ? codeEffortLabel(shownEffort, tAgent) : null;

  const pickModel = (next: CodeAgentModel | null) => {
    onChange(next?.id ?? null, codeEffortFor(next ?? codeModelOf(capabilities, null), effort));
    setOpen(false);
    setQuery("");
  };

  const row = (candidate: CodeAgentModel) => (
    <CommandItem key={candidate.id} value={candidate.id} onSelect={() => pickModel(candidate)}>
      <span className="min-w-0 flex-1 truncate">{candidate.label}</span>
      <HugeiconsIcon
        icon={CheckIcon}
        className={cn("size-4 shrink-0", current?.id === candidate.id && model ? "opacity-100" : "opacity-0")}
      />
    </CommandItem>
  );

  return (
    <ResponsivePopover open={open} onOpenChange={(next) => {
      setOpen(next);
      if (!next) setQuery("");
    }}>
      <ResponsivePopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          role="combobox"
          aria-expanded={open}
          aria-label={effortText
            ? t("modelPickerAriaWithEffort", { model: modelText, effort: effortText })
            : t("modelPickerAria", { model: modelText })}
          disabled={disabled || !capabilities}
          className="h-8 max-w-full gap-1.5 rounded-full px-2.5 font-normal"
        >
          <span className="min-w-0 truncate">{modelText}</span>
          {effortText ? <span className="shrink-0 text-muted-foreground">{effortText}</span> : null}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent
        mobileTitle={t("modelPickerLabel")}
        align="start"
        sideOffset={6}
        className="flex w-80 flex-col gap-0 rounded-xl p-0"
      >
        {efforts.length > 1 ? (
          <div className="border-b border-border px-4 pt-3 pb-4">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{tAgent("reasoning")}</span>
              <span className="font-medium text-primary">{sliderEffort ? codeEffortLabel(sliderEffort, tAgent) : null}</span>
            </div>
            <Slider
              value={[effortIndex]}
              min={0}
              max={efforts.length - 1}
              step={1}
              aria-label={tAgent("reasoning")}
              onValueChange={(values) => setDragIndex(values[0] ?? 0)}
              onValueCommit={(values) => {
                setDragIndex(null);
                const next = efforts[values[0] ?? 0] ?? null;
                if (next !== effort) onChange(model, next);
              }}
            />
          </div>
        ) : null}
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder={tAgent("modelSearchPlaceholder")} />
          <CommandList className="max-h-72 p-1">
            {!query.trim() ? (
              <CommandItem value="__default__" onSelect={() => pickModel(null)}>
                <span className="min-w-0 flex-1 truncate">
                  {capabilities?.defaultModel
                    ? t("modelDefaultNamed", { model: codeModelLabel(capabilities, capabilities.defaultModel) ?? capabilities.defaultModel })
                    : t("modelDefault")}
                </span>
                <HugeiconsIcon icon={CheckIcon} className={cn("size-4 shrink-0", model ? "opacity-0" : "opacity-100")} />
              </CommandItem>
            ) : null}
            {groups.map((group) =>
              group.provider ? (
                <CommandGroup key={group.provider.id} heading={group.provider.label} className="p-0">
                  {group.models.map(row)}
                </CommandGroup>
              ) : (
                group.models.map(row)
              ),
            )}
            {groups.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">{tAgent("modelSearchEmpty")}</div>
            ) : null}
          </CommandList>
        </Command>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
