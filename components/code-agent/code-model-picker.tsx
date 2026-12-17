"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, CheckIcon } from "@hugeicons/core-free-icons";
import {
  MODEL_REASONING_CONTROL_CLASS, ModelReasoningControlContent, ModelReasoningPopover,
} from "@/components/agent/model-reasoning-popover";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { ProviderLogo } from "@/components/model-logo";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CODE_AGENT_CLI_LABELS, codePermissionModeOf, type CodeAgentCapabilities, type CodeAgentCli, type CodeAgentModel,
  type CodePermissionKind,
} from "@/lib/code-agent/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import { codeDefaultEffort, codeEffortFor, codeModelOf, groupCodeModels } from "@/lib/code-agent/model-options";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";

/** A pill under the composer: the project on the left, the agent on the right. */
export const CODE_COMPOSER_PILL_CLASS =
  "h-8 max-w-full shrink gap-1.5 rounded-full border border-transparent bg-transparent px-2 text-xs font-medium text-foreground/80 hover:bg-muted/50";

/** The name of each kind of permission mode: a mode is shown by its kind, never by the CLI's id. */
const PERMISSION_KIND_LABELS: Record<CodePermissionKind, MessageKey<"CodeAgent">> = {
  cli_default: "permissionModeCliDefault",
  ask: "permissionModeAsk",
  accept_edits: "permissionModeAcceptEdits",
  plan: "permissionModePlan",
  auto: "permissionModeAuto",
  read_only: "permissionModeReadOnly",
  workspace: "permissionModeWorkspace",
  dont_ask: "permissionModeDontAsk",
  full_access: "permissionModeFullAccess",
};

/**
 * The agent of a code conversation (MIN-1132), under its composer: the CLI,
 * its model and thinking level, and its permission mode. It opens the model
 * popover every picker of minddy shares; the CLI is a select under the
 * slider, fixed once the conversation started. The models are the CLI's
 * own: the one it uses by default is checked while nothing is chosen, and
 * choosing it keeps following the CLI's default. A model that declares a
 * provider (OpenCode) shows its logo and is grouped under it. The permission
 * mode is a select of the modes the CLI declares (MIN-1198); a mode it only
 * reports, or a CLI that declares none, shows as text.
 */
export function CodeModelPicker({
  cli,
  clis,
  onCliChange,
  capabilities,
  model,
  effort,
  onChange,
  permissionMode = null,
  onPermissionModeChange,
  disabled,
  readOnly = false,
}: {
  cli: CodeAgentCli;
  /** The CLIs installed on this computer; omitted once the conversation started. */
  clis?: readonly CodeAgentCli[];
  onCliChange?: (cli: CodeAgentCli) => void;
  capabilities: CodeAgentCapabilities | null;
  model: string | null;
  effort: string | null;
  onChange: (model: string | null, effort: string | null) => void;
  /** The session's mode, as chosen or as the CLI last reported it. */
  permissionMode?: string | null;
  /** Omitted where the mode cannot be chosen. */
  onPermissionModeChange?: (mode: string) => void;
  disabled?: boolean;
  /** Opens to read the settings; nothing can be changed. */
  readOnly?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const tAccount = useTranslations("Account");

  const current = codeModelOf(capabilities, model);
  const efforts = current?.efforts ?? [];
  const shownEffort = effort ?? codeDefaultEffort(current);
  const modelText = current?.label ?? model ?? t("modelDefault");
  const cliOptions = clis && clis.length > 0 ? clis : [cli];
  const permissionModes = capabilities?.permissionModes ?? [];
  const currentMode = codePermissionModeOf(capabilities, permissionMode);
  const modeText = currentMode ? t(PERMISSION_KIND_LABELS[currentMode.kind]) : permissionMode;
  const canPickMode = Boolean(onPermissionModeChange) && !readOnly && permissionModes.length > 0;

  const pickModel = (next: CodeAgentModel) => {
    // The CLI's own default is followed rather than pinned.
    const id = next.id === capabilities?.defaultModel ? null : next.id;
    onChange(id, codeEffortFor(next, effort));
  };

  return (
    <ModelReasoningPopover
      mobileTitle={t("modelPickerLabel")}
      reasoningAriaLabel={tAgent("reasoning")}
      levels={efforts}
      level={shownEffort && efforts.includes(shownEffort) ? shownEffort : null}
      levelLabel={(level) => codeEffortLabel(level, tAgent)}
      readOnly={readOnly}
      onLevelChange={(level) => {
        if (level !== effort) onChange(model, level);
      }}
      reset={{
        label: tAccount("numoModelReset"),
        disabled: model === null && effort === null,
        onReset: () => onChange(null, null),
      }}
      trigger={({ open, reasoning }) => (
        <Button
          type="button"
          variant="ghost"
          role="combobox"
          aria-expanded={open}
          aria-label={reasoning
            ? t("modelPickerAriaWithEffort", { model: modelText, effort: reasoning })
            : t("modelPickerAria", { model: modelText })}
          disabled={disabled}
          className={CODE_COMPOSER_PILL_CLASS}
        >
          <McpAgentLogo agent={cli} size={14} />
          <span className="min-w-0 truncate">{modelText}</span>
          {reasoning ? <span className="shrink-0 text-muted-foreground">{reasoning}</span> : null}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      )}
      modelControl={(reasoning) => (
        <CodeModelList
          cli={cli}
          capabilities={capabilities}
          checked={current?.id ?? null}
          onSelect={pickModel}
          disabled={readOnly}
          triggerContent={<ModelReasoningControlContent reasoning={reasoning} model={modelText} />}
        />
      )}
      footer={(
        <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
          <CodePickerRow label={t("cliPickerLabel")}>
            <Select
              value={cli}
              onValueChange={(next) => onCliChange?.(next as CodeAgentCli)}
              disabled={!onCliChange || readOnly || cliOptions.length < 2}
            >
              <SelectTrigger size="sm" aria-label={t("cliPickerLabel")} className="max-w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {cliOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    <McpAgentLogo agent={option} size={14} />
                    {CODE_AGENT_CLI_LABELS[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CodePickerRow>
          {canPickMode ? (
            <CodePickerRow label={t("permissionModeLabel")}>
              <Select
                value={currentMode?.id ?? permissionMode ?? undefined}
                onValueChange={(next) => {
                  if (next !== permissionMode) onPermissionModeChange?.(next);
                }}
              >
                <SelectTrigger size="sm" aria-label={t("permissionModeLabel")} className="max-w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {permissionMode && !currentMode ? (
                    // A mode the CLI reports but does not offer: shown, not chosen again.
                    <SelectItem value={permissionMode} disabled>{permissionMode}</SelectItem>
                  ) : null}
                  {permissionModes.map((mode) => (
                    <SelectItem key={mode.id} value={mode.id}>{t(PERMISSION_KIND_LABELS[mode.kind])}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CodePickerRow>
          ) : modeText ? (
            <CodePickerRow label={t("permissionModeLabel")}>
              <span className="min-w-0 truncate px-1 text-muted-foreground">{modeText}</span>
            </CodePickerRow>
          ) : null}
        </div>
      )}
    />
  );
}

function CodePickerRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 pl-1 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/**
 * The CLI's models, searchable, opened from the popover's center like the
 * model list of the other pickers.
 */
function CodeModelList({ cli, capabilities, checked, onSelect, triggerContent, disabled = false }: {
  cli: CodeAgentCli;
  capabilities: CodeAgentCapabilities | null;
  /** The model in effect: the chosen one, else the CLI's default. */
  checked: string | null;
  onSelect: (model: CodeAgentModel) => void;
  triggerContent: ReactNode;
  disabled?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const groups = useMemo(() => groupCodeModels(capabilities?.models ?? [], query), [capabilities, query]);

  const row = (candidate: CodeAgentModel) => (
    <CommandItem
      key={candidate.id}
      value={candidate.id}
      onSelect={() => {
        onSelect(candidate);
        setOpen(false);
        setQuery("");
      }}
    >
      {candidate.provider
        ? <ProviderLogo provider={candidate.provider.id} />
        : <McpAgentLogo agent={cli === "claude" ? "claude-desktop" : cli} size={14} />}
      <span className="flex-1 truncate">{candidate.label}</span>
      <HugeiconsIcon icon={CheckIcon} className={cn("size-4 shrink-0", checked === candidate.id ? "opacity-100" : "opacity-0")} />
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
          role="combobox"
          aria-label={t("modelPickerLabel")}
          aria-expanded={open}
          disabled={!capabilities || disabled}
          className={cn(
            "h-8 shrink gap-1.5 rounded-full border border-transparent bg-transparent px-1.5 text-xs font-medium text-foreground/80 hover:bg-muted/50",
            MODEL_REASONING_CONTROL_CLASS,
          )}
        >
          {triggerContent}
        </Button>
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent className="w-80 rounded-xl p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder={tAgent("modelSearchPlaceholder")} />
          <CommandList className="p-1">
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
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                {tAgent("modelSearchEmpty")}
              </div>
            ) : null}
          </CommandList>
        </Command>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
