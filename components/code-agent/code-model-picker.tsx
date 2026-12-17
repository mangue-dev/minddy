"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, BubbleChatIcon, CheckIcon, Shield01Icon, SquareUnlock02Icon,
} from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { ProviderLogo } from "@/components/model-logo";
import { Button } from "@/components/ui/button";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  CODE_AGENT_CLI_LABELS, CODE_PERMISSION_KINDS, codePermissionModeForKind, codePermissionModeOf,
  type CodeAgentCapabilities, type CodeAgentCli, type CodeAgentModel, type CodePermissionKind,
} from "@/lib/code-agent/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import { codeDefaultEffort, codeEffortFor, codeModelOf, groupCodeModels } from "@/lib/code-agent/model-options";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";

/** A pill under the composer: the project on the left, the agent on the right. */
export const CODE_COMPOSER_PILL_CLASS =
  "h-8 max-w-full shrink gap-1.5 rounded-full border border-transparent bg-transparent px-2 text-xs font-medium text-foreground/80 hover:bg-muted/50";

/** The popover's selects: pills, like the composer's. */
const PICKER_SELECT_CLASS = "max-w-48 rounded-full px-3 data-[size=sm]:rounded-full";

/** The name of each kind of permission mode: a mode is shown by its kind, never by the CLI's id. */
const PERMISSION_KINDS: Record<CodePermissionKind, {
  label: MessageKey<"CodeAgent">; hint: MessageKey<"CodeAgent">; icon: typeof CheckIcon;
}> = {
  ask: { label: "permissionModeAsk", hint: "permissionModeAskHint", icon: BubbleChatIcon },
  auto: { label: "permissionModeAuto", hint: "permissionModeAutoHint", icon: Shield01Icon },
  full_access: { label: "permissionModeFullAccess", hint: "permissionModeFullAccessHint", icon: SquareUnlock02Icon },
};

/**
 * The agent of a code conversation (MIN-1132), under its composer: a popover
 * of labeled pill selects, the model and its thinking level, then under a
 * line the CLI (fixed once the conversation started) and the permission mode.
 * The models are the CLI's own: the one it uses by default is selected while
 * nothing is chosen, and choosing it keeps following the CLI's default. A
 * model that declares a provider (OpenCode) shows its logo and is grouped
 * under it. The permission mode is one of three kinds (MIN-1198); a CLI that
 * declares none shows the mode it reports as text.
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

  const current = codeModelOf(capabilities, model);
  const efforts = current?.efforts ?? [];
  const shownEffort = effort ?? codeDefaultEffort(current);
  const modelText = current?.label ?? model ?? t("modelDefault");
  const cliOptions = clis && clis.length > 0 ? clis : [cli];
  // Whatever the CLI's own modes, the person sees and picks one of three kinds.
  const kinds = CODE_PERMISSION_KINDS.filter((kind) => codePermissionModeForKind(capabilities, kind));
  const currentKind = codePermissionModeOf(capabilities, permissionMode)?.kind ?? null;
  // A mode the CLI did not file under a kind: its own settings apply.
  const modeText = currentKind ? t(PERMISSION_KINDS[currentKind].label) : permissionMode ? t("permissionModeCliDefault") : null;
  const canPickMode = Boolean(onPermissionModeChange) && !readOnly && kinds.length > 0;

  const pickModel = (next: CodeAgentModel) => {
    // The CLI's own default is followed rather than pinned.
    const id = next.id === capabilities?.defaultModel ? null : next.id;
    onChange(id, codeEffortFor(next, effort));
  };

  const [open, setOpen] = useState(false);
  const reasoning = shownEffort ? codeEffortLabel(shownEffort, tAgent) : null;
  const modelGroups = groupCodeModels(capabilities?.models ?? []);

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <ResponsivePopoverTrigger asChild>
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
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent
        mobileTitle={t("modelPickerLabel")}
        align="end"
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-2rem))] rounded-xl p-3"
      >
        <div className="flex flex-col gap-1">
          <CodePickerRow label={t("modelLabel")}>
            <Select
              value={current?.id}
              onValueChange={(next) => {
                const picked = capabilities?.models.find((candidate) => candidate.id === next);
                if (picked && picked.id !== current?.id) pickModel(picked);
              }}
              disabled={!capabilities || readOnly}
            >
              <SelectTrigger size="sm" aria-label={t("modelLabel")} className={PICKER_SELECT_CLASS}>
                <SelectValue placeholder={modelText}>{modelText}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end" className="max-h-80">
                {modelGroups.map((group) => group.provider ? (
                  <SelectGroup key={group.provider.id}>
                    <SelectLabel>{group.provider.label}</SelectLabel>
                    {group.models.map((candidate) => <CodeModelItem key={candidate.id} cli={cli} model={candidate} />)}
                  </SelectGroup>
                ) : group.models.map((candidate) => <CodeModelItem key={candidate.id} cli={cli} model={candidate} />))}
              </SelectContent>
            </Select>
          </CodePickerRow>
          {efforts.length > 0 ? (
            <CodePickerRow label={tAgent("reasoning")}>
              <Select
                value={shownEffort && efforts.includes(shownEffort) ? shownEffort : undefined}
                onValueChange={(next) => {
                  if (next !== effort) onChange(model, next);
                }}
                disabled={readOnly || efforts.length < 2}
              >
                <SelectTrigger size="sm" aria-label={tAgent("reasoning")} className={PICKER_SELECT_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {efforts.map((level) => (
                    <SelectItem key={level} value={level}>{codeEffortLabel(level, tAgent)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CodePickerRow>
          ) : null}
        </div>
        <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
          <CodePickerRow label={t("cliPickerLabel")}>
            <Select
              value={cli}
              onValueChange={(next) => onCliChange?.(next as CodeAgentCli)}
              disabled={!onCliChange || readOnly || cliOptions.length < 2}
            >
              <SelectTrigger size="sm" aria-label={t("cliPickerLabel")} className={PICKER_SELECT_CLASS}>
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
                value={currentKind ?? undefined}
                onValueChange={(next) => {
                  const mode = codePermissionModeForKind(capabilities, next as CodePermissionKind);
                  if (mode && next !== currentKind) onPermissionModeChange?.(mode.id);
                }}
              >
                <SelectTrigger size="sm" aria-label={t("permissionModeLabel")}
                  className={cn(PICKER_SELECT_CLASS, currentKind === "full_access" && "text-warning-strong")}>
                  {/* The kind alone: its description belongs to the list. */}
                  <SelectValue placeholder={t("permissionModeCliDefault")}>
                    {currentKind ? <PermissionKindLabel kind={currentKind} label={t(PERMISSION_KINDS[currentKind].label)} /> : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" className="max-w-80">
                  {kinds.map((kind) => (
                    <SelectItem key={kind} value={kind} className="items-start py-2">
                      <HugeiconsIcon icon={PERMISSION_KINDS[kind].icon}
                        className={cn("mt-0.5", kind === "full_access" && "text-warning-strong")} />
                      <span className="flex min-w-0 flex-col items-start gap-0.5">
                        <span className={cn("font-medium", kind === "full_access" && "text-warning-strong")}>
                          {t(PERMISSION_KINDS[kind].label)}
                        </span>
                        <span className={cn("text-xs text-muted-foreground", kind === "full_access" && "text-warning-strong/80")}>
                          {t(PERMISSION_KINDS[kind].hint)}
                        </span>
                      </span>
                    </SelectItem>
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
      </ResponsivePopoverContent>
    </ResponsivePopover>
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

/** A model in the model select: its provider's logo (OpenCode), else the CLI's. */
function CodeModelItem({ cli, model }: { cli: CodeAgentCli; model: CodeAgentModel }) {
  return (
    <SelectItem value={model.id}>
      {model.provider
        ? <ProviderLogo provider={model.provider.id} />
        : <McpAgentLogo agent={cli === "claude" ? "claude-desktop" : cli} size={14} />}
      <span className="truncate">{model.label}</span>
    </SelectItem>
  );
}

/** A permission kind's icon and name, in the select's trigger. */
function PermissionKindLabel({ kind, label }: { kind: CodePermissionKind; label: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <HugeiconsIcon icon={PERMISSION_KINDS[kind].icon} className="size-3.5" />
      <span className="truncate">{label}</span>
    </span>
  );
}
