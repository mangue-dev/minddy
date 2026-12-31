"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, InformationCircleIcon, PauseCircleIcon, PlayCircleIcon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RoutinePromptField } from "@/components/routines/routine-prompt-field";
import { RoutineScheduleFields } from "@/components/routines/routine-schedule-fields";
import { RoutineTriggerFields, RoutineTriggerSummary } from "@/components/routines/routine-trigger-fields";
import type { AssistantMention } from "@/lib/assistant-types";
import { useAuth } from "@/lib/auth-context";
import { useDescriptionCollaboration } from "@/lib/use-description-collaboration";
import { useMembersQuery } from "@/lib/use-members-query";
import { DEFAULT_MAX_SPEND_PERCENT } from "@/lib/routine-budget";
import {
  RoutineCatchUpRow, RoutineCodeFields, RoutineModeTabs, useRoutineCode, type RoutineMode,
} from "@/components/routines/routine-code-fields";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { useCodeMachineName } from "@/components/code-agent/code-machine";
import { MetaList } from "@/components/ui/meta-list";
import { codeAgentName, declaredCodeAccounts, declaredCodeCapabilities } from "@/lib/code-agent/accounts";
import { codeModelFullName } from "@/lib/code-agent/model-options";
import { codeRoutineMissing } from "@/lib/code-agent/routine-choice";
import type { CodeRoutineSettings } from "@/lib/code-agent/routine-settings";
import { RoutineWorkflowSetting } from "@/components/workflows/routine-workflow";
import { SpendCapSelect } from "@/components/routines/spend-cap-select";
import { useRoutineSpendCapAvailable } from "@/lib/use-routine-spend-cap-available";
import { parseRoutineTrigger, type RoutineTrigger } from "@/lib/routine-triggers";
import { describeSchedule, weekdayName, type RoutineSchedule } from "@/lib/routine-schedule";
import type { Routine } from "@/lib/routines-api";
import { cn } from "@/lib/utils";
import { MIN_HIT_AREA } from "@/components/ui/touch-target";
import { useWeekStart } from "@/lib/use-week-start";

/** The routine fields a section writes, as `updateRoutineApi` takes them. */
export type RoutinePatch = Parameters<typeof import("@/lib/routines-api").updateRoutineApi>[1];

/** How long the trigger fields rest before their change is saved. */
const TRIGGER_SAVE_DELAY_MS = 700;

/**
 * The instruction, written in place (no Edit button): the routines' own
 * variant of the shared editor. It is a live document (MIN-832), like an
 * issue's plan: the owner's tabs and devices, and Numo rewriting it, converge
 * without overwriting typing, and the server writes the text once typing
 * rests. Without a live session (an older server, a failed read) it is saved
 * when the focus leaves it. Either way, an emptied instruction is not saved,
 * and the editor gets the saved one back.
 */
export function RoutineInstruction({
  routine,
  isOwner,
  onSave,
}: {
  routine: Routine;
  isOwner: boolean;
  onSave: (patch: RoutinePatch) => Promise<void>;
}) {
  const t = useTranslations("Routines");
  const inCode = !!routine.code_settings;
  const tPages = useTranslations("Pages");
  const { user } = useAuth();
  const { members } = useMembersQuery(routine.project_id, true);
  const live = useDescriptionCollaboration({
    kind: "routine",
    id: routine.id,
    userId: user?.id ?? null,
    enabled: true,
    members,
    onRefused: () => toast.error(tPages("liveEditRefused")),
    onFatal: () => toast.error(tPages("saveFailed")),
  });
  const saved = { prompt: routine.prompt, mentions: routine.prompt_mentions ?? [] };
  // Local typing wins until it is saved; without any, the saved instruction
  // shows, rewrites from another device or from Numo included. The page keys
  // this section by routine, so another routine starts clean.
  const [draft, setDraft] = useState<{ prompt: string; mentions: AssistantMention[] } | null>(null);
  const shown = draft ?? saved;
  // A saved draft stays on screen until the routine carries it: dropping it
  // when the request returns showed the previous text until the refetch.
  useEffect(() => {
    if (draft && draft.prompt.trim() === routine.prompt.trim()) setDraft(null);
  }, [routine.prompt]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = () => {
    if (!draft || live.status !== "unavailable") return;
    const prompt = draft.prompt.trim();
    if (!prompt || (prompt === routine.prompt.trim() && JSON.stringify(draft.mentions) === JSON.stringify(saved.mentions))) {
      setDraft(null);
      return;
    }
    // On failure the caller has said so (its toast) and the draft stays open.
    onSave({ prompt, promptMentions: draft.mentions }).catch(() => {});
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <h3 className="text-xs font-medium text-muted-foreground">{t("promptLabel")}</h3>
        {/* What runs it, in a word: the former "Numo work" section had no
            setting of its own. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={t(inCode ? "sectionAgentCode" : "sectionAgent")}
              className={cn("relative flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", MIN_HIT_AREA)}
            >
              <HugeiconsIcon icon={InformationCircleIcon} className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-72">
            {inCode ? t("stepAgentDesc") : <>{t("workerModelHint")} {t("executionEnvironment")}</>}
          </TooltipContent>
        </Tooltip>
      </div>
      <div
        onBlur={(event) => {
          // A pick in the mention menu or a skill preview stays inside.
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          commit();
        }}
      >
        <RoutinePromptField
          bare
          projectId={routine.project_id}
          baseBranch={null}
          value={shown.prompt}
          mentions={shown.mentions}
          onChange={(prompt, mentions) => setDraft({ prompt, mentions })}
          disabled={!isOwner}
          live={live}
        />
      </div>
    </section>
  );
}

/**
 * The routine's settings, in one compact block: what runs it, the trigger
 * folded behind its summary, the spending cap as a plain select. Each change
 * is saved on its own; there is no form to submit. Run by a code agent
 * (MIN-1362), it has the agent's settings instead of the cap, a schedule as
 * its only trigger, and whether a missed run is caught up.
 */
export function RoutineSettings({
  routine,
  isOwner,
  schedule,
  onSave,
}: {
  routine: Routine;
  isOwner: boolean;
  schedule: RoutineSchedule;
  onSave: (patch: RoutinePatch) => Promise<void>;
}) {
  const t = useTranslations("Routines");
  const locale = useLocale();
  const weekStart = useWeekStart();
  const [open, setOpen] = useState(false);
  const [trigger, setTrigger] = useState<RoutineTrigger>(routine.trigger ?? { type: "schedule" });
  const [draftSchedule, setDraftSchedule] = useState<RoutineSchedule>(schedule);
  const pending = useRef<number | null>(null);
  const saving = useRef(0);
  const [spendCap, setSpendCap] = useState(routine.max_spend_percent ?? DEFAULT_MAX_SPEND_PERCENT);
  const spendCapAvailable = useRoutineSpendCapAvailable();
  const savedCode = routine.code_settings ?? null;
  const [codeDraft, setCodeDraft] = useState<CodeRoutineSettings | null>(savedCode);
  const [mode, setMode] = useState<RoutineMode>(savedCode ? "code" : "chat");
  const codeMode = mode === "code";
  /** Whether the agent already runs the routine, a save on its way included. */
  const [codeSent, setCodeSent] = useState(savedCode !== null);
  const [agentOpen, setAgentOpen] = useState(false);
  const code = useRoutineCode(routine.project_id, codeDraft);
  // The saved values are adopted only when they CHANGE, and never while a
  // local change waits or writes: a refresh carrying the previous values
  // made the fields jump back before the save landed.
  const remote = JSON.stringify([routine.trigger ?? null, schedule, routine.max_spend_percent ?? null, savedCode]);
  const lastRemote = useRef(remote);
  // The saved values as of this render, read when a failed save settles.
  const saved = useRef({ routine, schedule });
  saved.current = { routine, schedule };
  useEffect(() => {
    if (remote === lastRemote.current) return;
    lastRemote.current = remote;
    if (pending.current !== null || saving.current > 0) return;
    setTrigger(routine.trigger ?? { type: "schedule" });
    setDraftSchedule(schedule);
    setSpendCap(routine.max_spend_percent ?? DEFAULT_MAX_SPEND_PERCENT);
    showCode(savedCode);
  }, [remote]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Fields whose last save failed. A later save of the same field clears
      its entry: that value supersedes the one that failed. */
  const failed = useRef(new Set<"trigger" | "spendCap" | "code">());
  const showCode = (settings: CodeRoutineSettings | null) => {
    setMode(settings ? "code" : "chat");
    setCodeSent(settings !== null);
    setCodeDraft(settings);
  };
  /**
   * A failed save would leave its field showing a value that was never
   * saved. Once nothing else waits or writes (a pending change still owns the
   * field), the failed fields go back to the saved values.
   */
  const revertFailed = () => {
    if (pending.current !== null || saving.current > 0 || failed.current.size === 0) return;
    const { routine: current, schedule: currentSchedule } = saved.current;
    // Switching to the agent also sets the trigger.
    if (failed.current.has("trigger") || failed.current.has("code")) {
      setTrigger(current.trigger ?? { type: "schedule" });
      setDraftSchedule(currentSchedule);
    }
    if (failed.current.has("spendCap")) {
      setSpendCap(current.max_spend_percent ?? DEFAULT_MAX_SPEND_PERCENT);
    }
    if (failed.current.has("code")) showCode(current.code_settings ?? null);
    failed.current.clear();
  };
  const write = (patch: RoutinePatch) => {
    const field = "maxSpendPercent" in patch ? "spendCap" : "code" in patch ? "code" : "trigger";
    failed.current.delete(field);
    saving.current += 1;
    void onSave(patch)
      .catch(() => {
        // The caller says what failed (its toast); the field is put back below.
        failed.current.add(field);
      })
      .finally(() => {
        saving.current -= 1;
        revertFailed();
      });
  };
  useEffect(() => () => {
    if (pending.current !== null) window.clearTimeout(pending.current);
  }, []);

  const cadence = (value: RoutineSchedule): string | null => {
    // A cadence being edited may be briefly invalid (no day checked).
    try {
      return describeSchedule(value, (key, values) => t(key, values), {
        locale,
        weekdayLabel: (day) => weekdayName(day, locale),
        weekStart,
      });
    } catch {
      return null;
    }
  };

  // A trigger being filled in is often incomplete for a moment (a condition
  // without its value, no database picked yet). It is saved only once the
  // server's own rules accept it; meanwhile the missing values are outlined.
  const triggerComplete = (value: RoutineTrigger) => {
    try {
      parseRoutineTrigger(value);
      return true;
    } catch {
      return false;
    }
  };
  const incomplete = trigger.type !== "schedule" && !triggerComplete(trigger);

  const saveTrigger = (nextTrigger: RoutineTrigger, nextSchedule: RoutineSchedule) => {
    setTrigger(nextTrigger);
    setDraftSchedule(nextSchedule);
    // Saved with the agent's settings, once they are chosen.
    if (codeMode && !codeSent) return;
    if (pending.current !== null) window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => {
      pending.current = null;
      if (!triggerComplete(nextTrigger)) return;
      if (nextTrigger.type === "schedule" && cadence(nextSchedule) === null) return;
      write({
        trigger: nextTrigger,
        ...(nextTrigger.type === "schedule" ? cadenceFields(nextSchedule) : { timezone: nextSchedule.timezone }),
      });
    }, TRIGGER_SAVE_DELAY_MS);
  };

  const changeCode = (settings: CodeRoutineSettings) => {
    setCodeDraft(settings);
    const device = code.machines.find((candidate) => candidate.id === settings.deviceId) ?? null;
    if (codeSent && codeRoutineMissing(settings, device) === null) write({ code: settings });
  };
  const changeMode = (next: RoutineMode) => {
    setMode(next);
    if (next === "code") {
      setAgentOpen(true);
      return;
    }
    if (codeSent) write({ code: null });
    else setDraftSchedule(schedule);
    showCode(null);
  };
  // The agent takes over once nothing is left to choose, which may be right
  // away or after a computer was added; until then the routine runs as before.
  useEffect(() => {
    if (!codeMode || codeSent || !code.settings || code.missing || cadence(draftSchedule) === null) return;
    if (pending.current !== null) window.clearTimeout(pending.current);
    pending.current = null;
    setCodeSent(true);
    setCodeDraft(code.settings);
    // An event trigger ends here: the agent runs on a schedule only.
    setTrigger({ type: "schedule" });
    write({ code: code.settings, trigger: { type: "schedule" }, ...cadenceFields(draftSchedule) });
  }, [codeMode, codeSent, code.settings, code.missing, draftSchedule]); // eslint-disable-line react-hooks/exhaustive-deps

  const summary: ReactNode = codeMode || trigger.type === "schedule"
    ? <span className="text-xs text-muted-foreground">{cadence(draftSchedule)}</span>
    : <RoutineTriggerSummary trigger={trigger} projectId={routine.project_id} />;

  return (
    <div {...GROUP_SURFACE} className="divide-y divide-border rounded-xl bg-control">
      {isOwner ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm font-medium">{t("modeLabel")}</span>
          <RoutineModeTabs mode={mode} onChange={changeMode} />
        </div>
      ) : null}
      {codeMode ? (
        <Collapsible open={isOwner && agentOpen} onOpenChange={setAgentOpen}>
          <SettingTrigger label={t("codeAgentLabel")} open={agentOpen} disabled={!isOwner}>
            <RoutineAgentSummary settings={codeDraft ?? code.settings} code={code} isOwner={isOwner} />
          </SettingTrigger>
          <CollapsibleContent>
            <div className="px-4 pb-4">
              <RoutineCodeFields
                projectId={routine.project_id}
                state={code}
                onChange={changeCode}
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      ) : null}
      {codeMode && routine.workflow ? (
        <RoutineWorkflowSetting routine={routine} workflow={routine.workflow} isOwner={isOwner} onSave={onSave} />
      ) : null}
      <Collapsible open={isOwner && open} onOpenChange={setOpen}>
        <SettingTrigger label={t("triggerLabel")} open={open} disabled={!isOwner}>{summary}</SettingTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-3 px-4 pb-4">
            {incomplete && !codeMode ? (
              <p className="text-xs text-warning-strong">{t("triggerIncompleteHint")}</p>
            ) : null}
            {codeMode ? null : (
              <RoutineTriggerFields
                hideLegend
                highlightMissing={incomplete}
                projectId={routine.project_id}
                value={trigger}
                onChange={(value) => saveTrigger(value, draftSchedule)}
              />
            )}
            {codeMode || trigger.type === "schedule" ? (
              <RoutineScheduleFields
                onComputer={codeMode}
                value={draftSchedule}
                onChange={(value) => saveTrigger(trigger, value)}
              />
            ) : null}
          </div>
        </CollapsibleContent>
      </Collapsible>
      {codeMode && code.settings ? (
        <div className="px-4 py-3">
          <RoutineCatchUpRow
            checked={code.settings.catchUp}
            onChange={(catchUp) => code.settings && changeCode({ ...code.settings, catchUp })}
            disabled={!isOwner}
          />
        </div>
      ) : null}
      {spendCapAvailable && !codeMode && <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={`routine-spend-cap-${routine.id}`} className="text-sm font-medium">
            {t("spendCapLabel")}
          </label>
          <p className="text-xs text-muted-foreground">{t("spendCapHelp")}</p>
        </div>
        <SpendCapSelect
          id={`routine-spend-cap-${routine.id}`}
          value={spendCap}
          onChange={(value) => {
            setSpendCap(value);
            write({ maxSpendPercent: value });
          }}
          disabled={!isOwner}
        />
      </div>}
    </div>
  );
}

/** A cadence as the API takes it. */
function cadenceFields(schedule: RoutineSchedule) {
  return {
    frequency: schedule.frequency,
    hour: schedule.hour,
    minute: schedule.minute,
    weekdays: schedule.frequency === "weekly" ? schedule.weekdays : [],
    daysOfMonth: schedule.frequency === "monthly" ? schedule.daysOfMonth : [],
    timezone: schedule.timezone,
  };
}

/** A setting folded behind its summary; a reader sees the summary alone. */
function SettingTrigger({ label, open, disabled, children }: {
  label: string; open: boolean; disabled: boolean; children: ReactNode;
}) {
  return (
    <CollapsibleTrigger
      disabled={disabled}
      className="flex w-full items-center gap-3 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="ml-auto min-w-0 truncate text-right [&_p]:truncate">{children}</span>
      {disabled ? null : (
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      )}
    </CollapsibleTrigger>
  );
}

/** The agent, its model and its computer in a line. The computer is its owner's: nobody else sees its name. */
function RoutineAgentSummary({ settings, code, isOwner }: {
  settings: CodeRoutineSettings | null; code: ReturnType<typeof useRoutineCode>; isOwner: boolean;
}) {
  const t = useTranslations("Routines");
  const machineName = useCodeMachineName();
  if (!settings || (isOwner && code.loaded && code.missing)) {
    return <span className="text-xs text-warning-strong">{t("codeAgentIncomplete")}</span>;
  }
  const device = isOwner ? code.device : null;
  return (
    <MetaList
      className="items-center justify-end text-xs text-muted-foreground"
      items={[
        <span key="cli" className="flex items-center gap-1.5">
          <McpAgentLogo agent={settings.cli} size={14} />
          {codeAgentName(settings.cli, declaredCodeAccounts(device?.accounts, settings.cli), settings.accountId ?? null)}
        </span>,
        codeModelFullName(declaredCodeCapabilities(device, settings.cli, settings.accountId ?? null), settings.model),
        device ? machineName(device) : null,
      ]}
    />
  );
}

export const ROUTINE_STATE_STYLES = {
  active: "bg-success/10 text-success",
  // The amber of the product's warning badges: not an error, but a state
  // nobody wants to discover by wondering why nothing happened.
  paused: "bg-warning/10 text-warning-strong",
} as const;

export const ROUTINE_STATE_ICONS = { active: PlayCircleIcon, paused: PauseCircleIcon } as const;

/** The control keeps its color when hovered or open, as a pull request's state does. */
const ROUTINE_STATE_CONTROL_STYLES = {
  active: "hover:bg-success/15 hover:text-success aria-expanded:bg-success/15 aria-expanded:text-success focus-visible:bg-success/15",
  paused: "hover:bg-warning/15 hover:text-warning-strong aria-expanded:bg-warning/15 aria-expanded:text-warning-strong focus-visible:bg-warning/15",
} as const;

/**
 * The routine's state, and the way to change it, in one control: a badge
 * that opens Active / Paused, like a pull request's state. Readers see the
 * badge alone, and only when the routine is paused: a running routine is the
 * normal case. Resuming needs the scheduler, so "Active" waits for it.
 */
export function RoutineStateControl({
  enabled,
  canChange,
  disabled,
  canResume,
  onChange,
}: {
  enabled: boolean;
  canChange: boolean;
  disabled: boolean;
  canResume: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const t = useTranslations("Routines");
  const state = enabled ? "active" : "paused";
  const label = (value: "active" | "paused") => t(value === "active" ? "active" : "paused");
  if (!canChange) {
    if (enabled) return null;
    return (
      <Badge
        variant="secondary"
        icon={<HugeiconsIcon icon={PauseCircleIcon} />}
        className={cn("shrink-0", ROUTINE_STATE_STYLES.paused)}
      >
        {label("paused")}
      </Badge>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          data-testid="routine-state-control"
          className={cn("h-8 shrink-0 gap-1.5", ROUTINE_STATE_STYLES[state], ROUTINE_STATE_CONTROL_STYLES[state])}
        >
          <HugeiconsIcon icon={ROUTINE_STATE_ICONS[state]} className="size-4" />
          {label(state)}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {(["active", "paused"] as const).map((value) => (
          <DropdownMenuItem
            key={value}
            disabled={value === state || (value === "active" && !canResume)}
            onSelect={() => onChange(value === "active")}
            data-testid={`routine-state-${value}`}
          >
            <HugeiconsIcon
              icon={ROUTINE_STATE_ICONS[value]}
              className={cn("size-4", ROUTINE_STATE_STYLES[value], "bg-transparent dark:bg-transparent")}
            />
            {label(value)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
