"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, BubbleChatIcon, CheckIcon, FlashIcon, Shield01Icon, SquareUnlock02Icon,
} from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectButton, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  CODE_AGENT_CLI_LABELS, CODE_PERMISSION_KINDS, codePermissionModeForKind, codePermissionModeOf,
  type CodeAgentCapabilities, type CodeAgentCli, type CodeAgentModel, type CodePermissionKind,
} from "@/lib/code-agent/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import { codeAgentName, type CodeAccountChoice } from "@/lib/code-agent/accounts";
import { codeDefaultEffort, codeEffortFor, codeModelFullName, codeModelOf, codePickableModels, groupCodeModels, needsCodeModel } from "@/lib/code-agent/model-options";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";
import { CodeModelLogo } from "./code-model-logo";

/** A pill under the composer: the project on the left, the agent on the right. */
export const CODE_COMPOSER_PILL_CLASS =
  "h-8 max-w-full shrink gap-1.5 rounded-full border border-transparent bg-transparent px-2 text-xs font-medium text-foreground/80 hover:bg-muted/50";

/**
 * What a composer pill leaves out on a phone, where both pills share a narrow
 * row: names cut to three letters say nothing. The icons stay, a little
 * larger, and the sheet they open says the rest.
 */
export const CODE_PILL_DETAIL_CLASS = "app-mobile:hidden";
export const CODE_PILL_ICON_CLASS = "app-mobile:size-5";

/**
 * A picker written into a sentence of the start screen: a filled pill at the
 * text's own size. Its label (`CODE_INLINE_PICKER_LABEL_CLASS`) sets the
 * pill's baseline, so its words sit on the sentence's line. A phone keeps
 * those sizes, where a button is otherwise 44px tall with a larger icon: only
 * the touch area grows.
 */
export const CODE_INLINE_PICKER_CLASS =
  "inline-flex h-auto max-w-full gap-1.5 rounded-full border-0 bg-control align-baseline text-foreground hover:bg-control-hover aria-expanded:bg-control-hover app-mobile:not-data-[variant=link]:min-h-0 app-mobile:not-data-[variant=link]:px-2.5 app-mobile:[&>svg]:min-h-0 app-mobile:[&>svg]:min-w-0";

export const CODE_INLINE_PICKER_LABEL_CLASS = "self-baseline";

/** The popover's selects: pills, like the composer's. In a phone's sheet, they are as tall as its other controls. */
export const PICKER_SELECT_CLASS =
  "max-w-48 rounded-full px-3 data-[size=sm]:rounded-full app-mobile:max-w-[60vw] app-mobile:px-4 app-mobile:data-[size=sm]:h-11";

/** A row of a composer popover; a phone's sheet gives it a finger's height and its text size. */
const CODE_PICKER_ROW_CLASS = "flex min-h-9 items-center justify-between gap-3 pl-1 text-sm app-mobile:min-h-12 app-mobile:text-base";

/** The name of each kind of permission mode: a mode is shown by its kind, never by the CLI's id. */
const PERMISSION_KINDS: Record<CodePermissionKind, {
  label: MessageKey<"CodeAgent">; hint: MessageKey<"CodeAgent">; icon: typeof CheckIcon;
}> = {
  ask: { label: "permissionModeAsk", hint: "permissionModeAskHint", icon: BubbleChatIcon },
  auto: { label: "permissionModeAuto", hint: "permissionModeAutoHint", icon: Shield01Icon },
  full_access: { label: "permissionModeFullAccess", hint: "permissionModeFullAccessHint", icon: SquareUnlock02Icon },
};

/** The select's value for the CLI's own account: a select takes no null, and no account's id reads like it. */
const MAIN_ACCOUNT = "main";

export interface CodeAgentPickerProps {
  cli: CodeAgentCli;
  /** The CLIs installed on this computer; omitted once the conversation started. */
  clis?: readonly CodeAgentCli[];
  onCliChange?: (cli: CodeAgentCli) => void;
  /** The CLI's accounts on the computer that runs it (MIN-1280): they show once there are several. */
  accounts?: readonly CodeAccountChoice[];
  /** The one it runs with; null for the CLI's own. */
  accountId?: string | null;
  /** Omitted where the account cannot be chosen. */
  onAccountChange?: (accountId: string | null) => void;
  capabilities: CodeAgentCapabilities | null;
  model: string | null;
  effort: string | null;
  /** The last turn that ran this model: it names the model and its level when no declaration does. */
  lastTurn?: { model: string | null; effort: string | null } | null;
  onChange: (model: string | null, effort: string | null) => void;
  /** Fast mode as chosen; it applies only to a model that offers it. */
  fast?: boolean;
  /** Omitted where fast mode cannot be chosen. */
  onFastChange?: (fast: boolean) => void;
  /** The session's mode, as chosen or as the CLI last reported it. */
  permissionMode?: string | null;
  /** Omitted where the mode cannot be chosen; given, it can be chosen even in a `readOnly` picker (MIN-1317). */
  onPermissionModeChange?: (mode: string) => void;
  /** Said under the mode: when a pick takes effect, if not at once. */
  permissionModeNote?: string;
  /** Opens to read the settings; nothing can be changed but the permission mode, with its own handler. */
  readOnly?: boolean;
}

/** The model in effect and how it is named, for the picker's pill and its rows alike. */
function useShownModel({ cli, accounts = [], accountId = null, capabilities, model, effort, lastTurn = null, readOnly = false }: CodeAgentPickerProps) {
  const tAgent = useTranslations("Agent");
  const current = codeModelOf(capabilities, model);
  const shownEffort = effort ?? lastTurn?.effort ?? codeDefaultEffort(current);
  const agentName = codeAgentName(cli, accounts, accountId);
  // Never "default": the model in effect, a model to choose, or the CLI while its models are unknown.
  const modelText = current?.label ?? codeModelFullName(null, lastTurn?.model ?? model)
    ?? (!readOnly && needsCodeModel(capabilities, model) ? tAgent("modelChoose") : agentName);
  return { agentName, current, shownEffort, modelText, offersFast: current?.fast === true };
}

/**
 * The agent of a code conversation (MIN-1132), under its composer: a popover
 * of labeled pill selects, the model and its thinking level, then under a
 * line the CLI (fixed once the conversation started), its account when it has
 * several, and the permission mode.
 * The models are the CLI's own: the one it uses by default is selected while
 * nothing is chosen, and choosing it keeps following the CLI's default. A
 * model that declares a provider (OpenCode) shows its logo and is grouped
 * under it. The permission mode is one of three kinds (MIN-1198); a CLI that
 * declares none shows the mode it reports as text. A model the CLI runs in
 * a fast mode adds its switch; the choice stays for the next model that has it.
 */
export function CodeModelPicker({
  disabled,
  inline = false,
  ...agent
}: CodeAgentPickerProps & {
  disabled?: boolean;
  /** Within the start screen's title: the model alone, or the CLI until one is known. */
  inline?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const { cli, fast = false } = agent;
  const { agentName, shownEffort, modelText, offersFast } = useShownModel(agent);
  const fastOn = offersFast && fast;
  const [open, setOpen] = useState(false);
  const reasoning = shownEffort ? codeEffortLabel(shownEffort, tAgent) : null;
  // The CLI's own account goes without saying, as does an added agent already named.
  const account = modelText === agentName && cli === "acp" ? null : agent.accounts?.find((candidate) => candidate.id !== null && candidate.id === agent.accountId)?.name ?? null;

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <ResponsivePopoverTrigger asChild>
        <Button
          type="button"
          variant={inline ? "outline" : "ghost"}
          role="combobox"
          aria-expanded={open}
          aria-label={[
            reasoning
              ? t("modelPickerAriaWithEffort", { model: modelText, effort: reasoning })
              : t("modelPickerAria", { model: modelText }),
            ...(fastOn ? [t("fastModeLabel")] : []),
            ...(account ? [account] : []),
          ].join(", ")}
          disabled={disabled}
          className={inline ? cn(CODE_INLINE_PICKER_CLASS, "gap-2 px-3 py-1 text-[length:inherit] leading-snug font-semibold app-mobile:not-data-[variant=link]:px-3") : CODE_COMPOSER_PILL_CLASS}
        >
          <McpAgentLogo agent={cli} size={14} className={inline ? "size-[1em]" : CODE_PILL_ICON_CLASS} />
          <span className={cn("min-w-0 truncate", inline ? CODE_INLINE_PICKER_LABEL_CLASS : CODE_PILL_DETAIL_CLASS)}>{modelText}</span>
          {inline ? null : fastOn ? (
            <HugeiconsIcon icon={FlashIcon} aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground", CODE_PILL_DETAIL_CLASS)} />
          ) : null}
          {reasoning && !inline ? <span className={cn("shrink-0 text-muted-foreground", CODE_PILL_DETAIL_CLASS)}>{reasoning}</span> : null}
          {account && !inline ? <span className={cn("max-w-28 truncate text-muted-foreground", CODE_PILL_DETAIL_CLASS)}>{account}</span> : null}
          <HugeiconsIcon icon={ArrowDown01Icon} className={cn("size-3.5 shrink-0 text-muted-foreground", !inline && CODE_PILL_DETAIL_CLASS)} />
        </Button>
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent
        mobileTitle={t("modelPickerLabel")}
        align={inline ? "center" : "end"}
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-2rem))] rounded-xl p-3"
      >
        <div className="flex flex-col gap-1">
          <CodeModelRows {...agent} />
        </div>
        <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
          <CodeCliRow {...agent} />
          <CodeAccountRow {...agent} />
          <CodePermissionRows {...agent} />
        </div>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}

/** The model, its thinking level and its fast mode, one row each. */
export function CodeModelRows(agent: CodeAgentPickerProps) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const { cli, capabilities, model, effort, onChange, fast = false, onFastChange, readOnly = false } = agent;
  const { current, shownEffort, modelText, offersFast } = useShownModel(agent);
  // Without a declaration, the level in effect is the only one known.
  const efforts = current?.efforts ?? (shownEffort ? [shownEffort] : []);
  const pickModel = (next: CodeAgentModel) => {
    onChange(next.id, codeEffortFor(next, effort));
  };
  return (
    <>
      <CodePickerRow label={t("modelLabel")}>
        <CodeModelSearch
          cli={cli}
          capabilities={capabilities}
          current={current}
          text={modelText}
          disabled={!capabilities || readOnly || codePickableModels(capabilities.models).length === 0}
          onSelect={(picked) => {
            if (picked.id !== current?.id) pickModel(picked);
          }}
        />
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
      {offersFast && onFastChange ? (
        <label className={CODE_PICKER_ROW_CLASS}>
          <span className="min-w-0 truncate text-muted-foreground">{t("fastModeLabel")}</span>
          <Switch
            checked={fast}
            onCheckedChange={onFastChange}
            disabled={readOnly}
            aria-label={t("fastModeLabel")}
            className="mr-1"
          />
        </label>
      ) : null}
    </>
  );
}

/** The CLI that runs the conversation, fixed once it started. */
export function CodeCliRow({ cli, clis, onCliChange, readOnly = false }: CodeAgentPickerProps) {
  const t = useTranslations("CodeAgent");
  const cliOptions = clis && clis.length > 0 ? clis : [cli];
  return (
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
  );
}

/**
 * The account the CLI runs with. Nothing with a single one: it is the CLI's
 * own, and there is nothing to choose or to tell. Among the agents the person
 * added (MIN-1281), it is which of them runs.
 */
export function CodeAccountRow({ cli, accounts = [], accountId = null, onAccountChange, readOnly = false }: CodeAgentPickerProps) {
  const t = useTranslations("CodeAgent");
  if (accounts.length < 2 && accountId === null) return null;
  const value = (id: string | null) => id ?? MAIN_ACCOUNT;
  const label = t(cli === "acp" ? "addedAgentLabel" : "accountLabel");
  return (
    <CodePickerRow label={label}>
      <Select
        // One removed since matches none: the placeholder says so.
        value={accounts.some((account) => account.id === accountId) ? value(accountId) : ""}
        onValueChange={(next) => onAccountChange?.(next === MAIN_ACCOUNT ? null : next)}
        disabled={!onAccountChange || readOnly || accounts.length === 0}
      >
        <SelectTrigger size="sm" aria-label={label} className={PICKER_SELECT_CLASS}>
          <SelectValue placeholder={t(cli === "acp" ? "addedAgentRemoved" : "accountRemoved")} />
        </SelectTrigger>
        <SelectContent align="end">
          {accounts.map((account) => (
            <SelectItem key={value(account.id)} value={value(account.id)}>{account.name ?? t("accountMain")}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </CodePickerRow>
  );
}

/** What the agent may do without asking. Full access is confirmed first; the other kinds apply as picked. */
export function CodePermissionRows({ capabilities, permissionMode = null, onPermissionModeChange, permissionModeNote }: CodeAgentPickerProps) {
  const t = useTranslations("CodeAgent");
  // Whatever the CLI's own modes, the person sees and picks one of three kinds.
  const kinds = CODE_PERMISSION_KINDS.filter((kind) => codePermissionModeForKind(capabilities, kind));
  const currentKind = codePermissionModeOf(capabilities, permissionMode)?.kind ?? null;
  // A mode the CLI did not file under a kind: its own settings apply.
  const modeText = currentKind ? t(PERMISSION_KINDS[currentKind].label) : permissionMode ? t("permissionModeCliDefault") : null;
  const canPickMode = Boolean(onPermissionModeChange) && kinds.length > 0;
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const pick = (kind: CodePermissionKind) => {
    const mode = codePermissionModeForKind(capabilities, kind);
    if (mode && kind !== currentKind) onPermissionModeChange?.(mode.id);
  };
  return (
    <>
      {canPickMode ? (
        <CodePickerRow label={t("permissionModeLabel")}>
          <Select
            value={currentKind ?? undefined}
            onValueChange={(next) => {
              if (next === "full_access" && next !== currentKind) setConfirming(true);
              else pick(next as CodePermissionKind);
            }}
          >
            <SelectTrigger ref={trigger} size="sm" aria-label={t("permissionModeLabel")}
              // The chevron too: the whole pill says the agent runs without asking.
              className={cn(PICKER_SELECT_CLASS, currentKind === "full_access" && "text-warning-strong [&>svg]:text-warning-strong")}>
              {/* The kind alone: its description belongs to the list. */}
              <SelectValue placeholder={t("permissionModeCliDefault")}>
                {currentKind ? <PermissionKindLabel kind={currentKind} label={t(PERMISSION_KINDS[currentKind].label)} /> : null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="max-w-80">
              {kinds.map((kind) => (
                <SelectItem key={kind} value={kind} className="items-start py-2"
                  variant={kind === "full_access" ? "warning" : undefined}>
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
      {canPickMode && permissionModeNote ? (
        <p className="pl-1 text-xs text-muted-foreground">{permissionModeNote}</p>
      ) : null}
      <FullAccessConfirmDialog open={confirming} onOpenChange={setConfirming} onConfirm={() => pick("full_access")}
        returnFocus={() => trigger.current?.focus()} />
    </>
  );
}

function FullAccessConfirmDialog({ open, onOpenChange, onConfirm, returnFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  /** The option that opened it is gone by then, so the dialog cannot find its way back alone. */
  returnFocus: () => void;
}) {
  const t = useTranslations("CodeAgent");
  const tCommon = useTranslations("Common");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent overFloatingSurface onCloseAutoFocus={(event) => {
        event.preventDefault();
        returnFocus();
      }}>
        <AlertDialogHeader icon={SquareUnlock02Icon}>
          <AlertDialogTitle>{t("fullAccessConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("fullAccessConfirmDescription")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tCommon("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t("fullAccessConfirmAction")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A labeled row of a composer popover: the label on the left, its control on the right. */
export function CodePickerRow({ label, htmlFor, hint, children }: {
  label: string;
  /** The control a click on the label works, for one without a name of its own. */
  htmlFor?: string;
  /** An ⓘ after the label, for what the row's choice implies. */
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={CODE_PICKER_ROW_CLASS}>
      <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}{hint}
      </span>
      {children}
    </div>
  );
}

/**
 * The model select: a pill like the popover's other selects, whose list is
 * searchable and grouped under each model's provider.
 */
function CodeModelSearch({ cli, capabilities, current, text, disabled, onSelect }: {
  cli: CodeAgentCli;
  capabilities: CodeAgentCapabilities | null;
  /** The model in effect: the chosen one, else the CLI's default. */
  current: CodeAgentModel | null;
  text: string;
  disabled: boolean;
  onSelect: (model: CodeAgentModel) => void;
}) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const groups = useMemo(() => groupCodeModels(codePickableModels(capabilities?.models ?? []), query), [capabilities, query]);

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
      <CodeModelLogo cli={cli} provider={candidate.provider?.id} />
      <span className="flex-1 truncate">{candidate.label}</span>
      <HugeiconsIcon icon={CheckIcon} className={cn("size-4 shrink-0", current?.id === candidate.id ? "opacity-100" : "opacity-0")} />
    </CommandItem>
  );

  return (
    <ResponsivePopover open={open} onOpenChange={(next) => {
      setOpen(next);
      if (!next) setQuery("");
    }}>
      <ResponsivePopoverTrigger asChild>
        <SelectButton
          size="sm"
          role="combobox"
          aria-label={t("modelLabel")}
          aria-expanded={open}
          disabled={disabled}
          className={PICKER_SELECT_CLASS}
        >
          <span data-slot="select-value">
            <CodeModelLogo cli={cli} provider={current?.provider?.id} />
            <span className="truncate">{text}</span>
          </span>
        </SelectButton>
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent mobileTitle={t("modelLabel")} className="w-80 rounded-xl p-0" align="end">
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

/** A permission kind's icon and name, in the select's trigger. */
function PermissionKindLabel({ kind, label }: { kind: CodePermissionKind; label: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <HugeiconsIcon icon={PERMISSION_KINDS[kind].icon} className="size-3.5" />
      <span className="truncate">{label}</span>
    </span>
  );
}
