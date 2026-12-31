"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AddMachineWizard } from "@/components/code-agent/add-machine-wizard";
import { useCodeMachineName } from "@/components/code-agent/code-machine";
import { CodeMachineUpdate } from "@/components/code-agent/code-machine-update";
import { CodeAccountRow, CodeCliRow, CodeModelRows } from "@/components/code-agent/code-model-picker";
import { useCodePlaceRows } from "@/components/code-agent/code-place-picker";
import { CODE_AGENTS_SETTINGS_HREF } from "@/components/code-agent/code-start-problem";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { declaredCodeAccounts, declaredCodeCapabilities } from "@/lib/code-agent/accounts";
import { canRunCodeRoutine, type CodeDevice } from "@/lib/code-agent/remote";
import { codeRoutineChoice, codeRoutineMissing } from "@/lib/code-agent/routine-choice";
import type { CodeRoutineSettings } from "@/lib/code-agent/routine-settings";
import { useCodePreferences } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineChoice } from "@/lib/code-agent/use-code-machine-choice";
import { useProjects } from "@/lib/projects-context";

export type RoutineMode = "chat" | "code";

/** What runs the routine: Numo, or a code agent, under the assistant's own names for its modes. */
export function RoutineModeTabs({ mode, onChange }: { mode: RoutineMode; onChange: (mode: RoutineMode) => void }) {
  const t = useTranslations("Routines");
  const tCode = useTranslations("CodeAgent");
  return (
    <Tabs value={mode} onValueChange={(next) => onChange(next as RoutineMode)}>
      <TabsList aria-label={t("modeLabel")}>
        <TabsTrigger value="chat">{tCode("modeChat")}</TabsTrigger>
        <TabsTrigger value="code">{tCode("tab")}</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

export interface RoutineCodeState {
  /** The person's own computers: a teammate's shared runner never runs a routine. */
  machines: CodeDevice[];
  localId: string | null;
  loaded: boolean;
  /** The chosen settings, else those a new routine starts with; null without a computer. */
  settings: CodeRoutineSettings | null;
  device: CodeDevice | null;
  /** What is still to choose. */
  missing: ReturnType<typeof codeRoutineMissing>;
}

/** The settings of a routine's agent, `value` once chosen, with the computer they name. */
export function useRoutineCode(projectId: string, value: CodeRoutineSettings | null): RoutineCodeState {
  const choice = useCodeMachineChoice(projectId);
  const preferences = useCodePreferences();
  const machines = useMemo(() => choice.machines.filter((device) => device.owner === null), [choice.machines]);
  const first = machines.find((device) => device.id === choice.chosenId)
    ?? machines.find((device) => device.clis.length > 0) ?? machines[0] ?? null;
  const settings = value ?? (first ? codeRoutineChoice(first, preferences) : null);
  const device = settings ? machines.find((candidate) => candidate.id === settings.deviceId) ?? null : null;
  return {
    machines, localId: choice.localId, loaded: choice.loaded, settings, device, missing: codeRoutineMissing(settings, device),
  };
}

/**
 * What a routine's code agent runs with (MIN-1362): the computer, the
 * project's folder there or a worktree of it, the CLI, its model and
 * reasoning. The rows are those of a new code conversation, but nothing here
 * changes what the next conversation starts with. There is no permission to
 * choose: nobody is there to answer, so the agent has full access, and that is
 * said under the rows.
 */
export function RoutineCodeFields({ projectId, state, onChange }: {
  projectId: string;
  state: RoutineCodeState;
  onChange: (settings: CodeRoutineSettings) => void;
}) {
  const t = useTranslations("Routines");
  const tCode = useTranslations("CodeAgent");
  const tMachines = useTranslations("CodeMachines");
  const { projects } = useProjects();
  const preferences = useCodePreferences();
  const machineName = useCodeMachineName();
  const [adding, setAdding] = useState(false);
  const { machines, localId, settings, device } = state;
  const { rows, dialogs } = useCodePlaceRows({
    project: projects.find((project) => project.id === projectId),
    machines,
    chosenId: device?.id ?? null,
    localId,
    local: device !== null && device.id === localId,
    onMachineChange: (deviceId) => {
      const next = machines.find((candidate) => candidate.id === deviceId);
      if (next) onChange(codeRoutineChoice(next, preferences, settings));
    },
    onAddMachine: () => setAdding(true),
    worktree: settings?.worktree,
    onWorktreeChange: settings ? (worktree) => onChange({ ...settings, worktree }) : undefined,
    forRoutine: true,
  });
  const wizard = adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null;

  if (!state.loaded) return <RowsSkeleton rows={4} className="gap-3 py-2" />;
  if (machines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">{t("codeNoComputer")}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}>{tMachines("addMachine")}</Button>
        {wizard}
      </div>
    );
  }
  const agent = settings && device ? {
    cli: settings.cli,
    clis: device.clis,
    onCliChange: (cli: CodeRoutineSettings["cli"]) => {
      const last = preferences.models[cli];
      onChange(codeRoutineChoice(device, preferences,
        { ...settings, cli, model: last?.model ?? null, effort: last?.effort ?? null, fastMode: last?.fast === true }));
    },
    accounts: declaredCodeAccounts(device.accounts, settings.cli),
    accountId: settings.accountId ?? null,
    // Another added agent is another program, with its own models.
    onAccountChange: (accountId: string | null) => onChange({ ...settings, accountId, ...(settings.cli === "acp" ? { model: null, effort: null } : {}) }),
    capabilities: declaredCodeCapabilities(device, settings.cli, settings.accountId ?? null),
    model: settings.model,
    effort: settings.effort,
    onChange: (model: string | null, effort: string | null) => onChange({ ...settings, model, effort }),
    fast: settings.fastMode,
    onFastChange: (fastMode: boolean) => onChange({ ...settings, fastMode }),
  } : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        {rows}
        {agent && device && device.clis.length > 0 ? (
          <>
            <CodeCliRow {...agent} />
            <CodeAccountRow {...agent} />
            <CodeModelRows {...agent} />
          </>
        ) : null}
      </div>
      {device && device.clis.length === 0 ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <p className="text-muted-foreground">{t("codeNoAgent", { machine: machineName(device) })}</p>
          <Button asChild variant="outline" size="sm">
            <Link href={CODE_AGENTS_SETTINGS_HREF}>{tCode("openSettings")}</Link>
          </Button>
        </div>
      ) : null}
      {!device && settings ? <p role="alert" className="text-sm text-warning-strong">{t("codeComputerGone")}</p> : null}
      {device?.version && !canRunCodeRoutine(device) ? (
        <p role="alert" className="text-sm text-warning-strong">{t("codeOutdated", { machine: machineName(device) })}</p>
      ) : null}
      <CodeMachineUpdate device={device} />
      <p className="text-xs text-muted-foreground">{t("codeFullAccess")}</p>
      {dialogs}
      {wizard}
    </div>
  );
}

/** Whether a run missed while the computer was off happens once it is back. */
export function RoutineCatchUpRow({ checked, onChange, disabled }: {
  checked: boolean;
  onChange: (catchUp: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("Routines");
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium">{t("codeCatchUpLabel")}</label>
        <p className="text-xs text-muted-foreground">{t("codeCatchUpHelp")}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
