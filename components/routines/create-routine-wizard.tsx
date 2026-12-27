"use client";
import { RoutineTriggerFields } from "./routine-trigger-fields";
import { parseRoutineTrigger, type RoutineTrigger } from "@/lib/routine-triggers";


import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlayIcon } from "@hugeicons/core-free-icons";
import { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { SettingsRow } from "@/components/settings/settings-ui";
import {
  WizardDialog,
  type WizardStep,
} from "@/components/wizard/wizard-dialog";
import { RoutinePromptField } from "@/components/routines/routine-prompt-field";
import { RoutineScheduleFields } from "@/components/routines/routine-schedule-fields";
import {
  RoutineCatchUpRow, RoutineCodeFields, RoutineModeTabs, useRoutineCode, type RoutineMode,
} from "@/components/routines/routine-code-fields";
import { SpendCapSelect } from "@/components/routines/spend-cap-select";
import { routineRunErrorText } from "@/components/routines/use-routine-actions";
import { useRoutineSpendCapAvailable } from "@/lib/use-routine-spend-cap-available";
import type { CodeRoutineSettings } from "@/lib/code-agent/routine-settings";
import { DEFAULT_MAX_SPEND_PERCENT } from "@/lib/routine-budget";
import { useProjects } from "@/lib/projects-context";
import { useOfferedProjects } from "@/lib/use-offered-projects";
import { useAuth } from "@/lib/auth-context";
import {
  createRoutineApi,
  runRoutineNowApi,
  type Routine,
} from "@/lib/routines-api";
import {
  browserTimezone,
  describeSchedule,
  nextRunAt,
  weekdayName,
  WEEKLY_CADENCE,
  type RoutineCadence,
  type RoutineSchedule,
} from "@/lib/routine-schedule";
import type { AssistantMention } from "@/lib/assistant-types";
import { useWeekStart } from "@/lib/use-week-start";
import { TruncatedText } from "@/components/ui/truncated-text";
import { WorkflowGlyph } from "@/components/workflows/workflow-icon";
import type { ShownWorkflow } from "@/lib/workflows/use-workflows";

/**
 * Set up a ROUTINE (MIN-185), by hand: where, what, and on what schedule.
 * The routines home opens it with "Start from scratch" (MIN-983), or filled in
 * from a code example or a workflow (MIN-1377); describing
 * the routine to Numo there is the other way in. It is the only way to a
 * routine that runs a code agent (MIN-1362): the agent has full access to the
 * person's computer, so no model sets one up. Choosing Code adds a step for
 * the agent and its computer, and leaves the schedule as the only trigger.
 *
 * **A wizard, not a form**, and it is the only door to manual creation. A routine is resolved in four independent decisions, three of which
 * have no obvious answer; an eight-field form would ask them
 * four at the same time. The [shared shell](components/wizard/wizard-dialog.tsx)
 * provides modal, stepper, animation and buttons — it remains to be said
 * what steps, when each is valid, and what the last one creates.
 *
 * **Nothing is created before validating `schedule`**: close the window by
 * route does not leave an orphan routine to delete, same rule as the key
 * integration. The creation failure is displayed under the step (prop `error` of the
 * shell) without leaving the screen — a model passed out of plan, an unbound repository
 * entre-temps.
 *
 * **The wizard is NOT used to modify.** Editing an existing routine is done
 * in detail, field by field: a wizard is an establishment course,
 * and replaying it to change an hour would take you through four screens.
 */

/** What the wizard starts filled in with; everything stays editable. */
export interface RoutineStart {
  /** The instruction of an example, for the `job` step. */
  prompt?: string;
  mode?: RoutineMode;
  schedule?: RoutineCadence;
  /** The workflow the routine follows (MIN-1284): a code agent runs it, and nothing else can. */
  workflow?: ShownWorkflow | null;
}

type StepId = "project" | "job" | "agent" | "schedule" | "done";

export function CreateRoutineWizard({
  open,
  onOpenChange,
  initialProjectId,
  start = NOTHING_FILLED_IN,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opened from the header of a project: this project is already chosen, and its
   * step disappears from the route. */
  initialProjectId?: string | null;
  start?: RoutineStart;
  /** The created routine — the caller selects it and refreshes its list. */
  onCreated: (routine: Routine) => void;
}) {
  const t = useTranslations("Routines");
  const locale = useLocale();
  const weekStart = useWeekStart();
  const { user } = useAuth();
  const { projects } = useProjects();
  /**
   * Eligible projects are owned by the account paying for the routine. A
   * repository is optional until Numo decides that code delegation is needed.
   */
  // A hidden project is not offered (MIN-751) unless the wizard opens on it.
  const offeredProjects = useOfferedProjects(projects, initialProjectId);
  const eligible = useMemo(
    () => offeredProjects.filter((p) => p.owner_id === user?.id),
    [offeredProjects, user?.id],
  );

  const [chosenProjectId, setChosenProjectId] = useState(
    initialProjectId ?? "",
  );
  const { workflow = null, schedule: firstCadence = WEEKLY_CADENCE } = start;
  const firstMode: RoutineMode = workflow ? "code" : start.mode ?? "chat";
  // What a workflow does is an instruction already: the person makes it narrower.
  const firstPrompt = start.prompt?.trim() || workflow?.summary || "";
  const [prompt, setPrompt] = useState(firstPrompt);
  const [promptMentions, setPromptMentions] = useState<AssistantMention[]>([]);
  const [mode, setMode] = useState<RoutineMode>(firstMode);
  /** The agent's settings once touched; until then, those the person last used. */
  const [chosenCode, setChosenCode] = useState<CodeRoutineSettings | null>(null);
  /** What a passage is allowed to spend, as a % of the monthly budget. */
  const [spendCap, setSpendCap] = useState(DEFAULT_MAX_SPEND_PERCENT);
  const spendCapAvailable = useRoutineSpendCapAvailable();
  // The cadence holds in ONE state, the same as the calculation and the sentence
  // readable wait: nothing to recompose between the screen and the server.
  const [trigger, setTrigger] = useState<RoutineTrigger>({ type: "schedule" });
  const [schedule, setSchedule] = useState<RoutineSchedule>(() => ({ ...firstCadence, timezone: browserTimezone() }));
  const [stepIndex, setStepIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Routine | null>(null);
  const [launchingNow, setLaunchingNow] = useState(false);
  /** One number per opening of the wizard, bumped by `reset()`. The close
      button stays live while a request runs: a result that comes back after
      the wizard was closed belongs to an opening that no longer exists, and
      must not write into the fresh one. */
  const sessionRef = useRef(0);

  /** “Launch now” from the final screen: the first pass without
      wait until Monday. The window closes behind — the routine is already
      selected in the column, and its passage is displayed live. */
  const launchNow = async (routineId: string) => {
    const session = sessionRef.current;
    setLaunchingNow(true);
    try {
      await runRoutineNowApi(routineId);
      toast.success(t("runStarted"));
      if (session === sessionRef.current) handleOpenChange(false);
    } catch (err) {
      toast.error(routineRunErrorText(err, t));
    } finally {
      if (session === sessionRef.current) setLaunchingNow(false);
    }
  };

  /**
   * The `project` step disappears when there is nothing to choose: a project
   * pre-chosen (the “+” in a project header) or a single candidate. The project
   * effective is therefore DERIVED, never copied into the state by an effect: the
   * projects and their links arrive via react-query, and a value copied to
   * montage would remain empty forever.
   */
  const skipProject = !!initialProjectId || eligible.length === 1;
  const projectId =
    chosenProjectId ||
    (skipProject ? (initialProjectId ?? eligible[0]?.id ?? "") : "");
  const code = useRoutineCode(projectId, chosenCode);
  const codeMode = mode === "code";

  const reset = () => {
    sessionRef.current += 1;
    setCreating(false);
    setChosenProjectId(initialProjectId ?? "");
    setPrompt(firstPrompt);
    setPromptMentions([]);
    setMode(firstMode);
    setChosenCode(null);
    setSpendCap(DEFAULT_MAX_SPEND_PERCENT);
    setTrigger({ type: "schedule" });
    setSchedule({ ...firstCadence, timezone: browserTimezone() });
    setStepIndex(0);
    setError(null);
    setCreated(null);
    setLaunchingNow(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  /** The cadence in a sentence + the date of the first passage. Calculated with the
      SAME function as the server: this is the only way to check a time zone
      before undergoing it. `null` when the zone entered does not exist. */
  const preview = useMemo<
    { sentence: string; first: string } | { error: string }
  >(() => {
    try {
      parseRoutineTrigger(trigger);
      if (trigger.type !== "schedule") return { sentence: t("triggerWaitingHelp"), first: "" };
      const at = nextRunAt(schedule, new Date());
      const sentence = describeSchedule(
        schedule,
        (key, values) => t(key, values),
        { locale, weekdayLabel: (d) => weekdayName(d, locale), weekStart },
      );
      return {
        sentence,
        first: new Intl.DateTimeFormat(locale, {
          dateStyle: "full",
          timeStyle: "short",
          timeZone: schedule.timezone,
        }).format(at),
      };
    } catch (err) {
      // The EXACT reason for the refusal, not “unknown zone” for everything: a cadence
      // weekly without a day and a poorly typed time zone are two problems
      // different, and the one we display is the one we need to correct.
      const code = (err as { code?: string }).code;
      return {
        error:
          code === "unknownTimezone"
            ? "error_unknownTimezone"
            : trigger.type !== "schedule" ? "error_invalidTrigger" : "error_invalidSchedule",
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule, locale, trigger]);

  /** Does the cadence hold up? (the summary can then only exist) */
  const scheduleOk = !("error" in preview);

  const create = async () => {
    if (creating) return;
    const session = sessionRef.current;
    setCreating(true);
    setError(null);
    try {
      const { routine } = await createRoutineApi({
        projectId,
        prompt: prompt.trim(),
        promptMentions,
        ...(codeMode ? { code: code.settings, ...(workflow ? { workflow: workflow.id } : {}) } : { maxSpendPercent: spendCap }),
        trigger,
        ...(trigger.type === "schedule" ? {
        frequency: schedule.frequency,
        hour: schedule.hour,
        minute: schedule.minute,
        weekdays: schedule.weekdays,
        daysOfMonth: schedule.daysOfMonth,
        } : {}),
        timezone: schedule.timezone,
      });
      // The routine exists whether or not the wizard is still open: the
      // caller always hears about it, the closed wizard does not.
      onCreated(routine);
      if (session !== sessionRef.current) return;
      setCreated(routine);
      setStepIndex(steps.length - 1);
    } catch (err) {
      if (session !== sessionRef.current) return;
      const code = (err as { code?: string }).code;
      // A known code is translated; the rest is said as it is rather than being
      // replaced by a vague sentence.
      setError(
        code === "schedulerUnavailable"
          ? t("unavailableScheduler")
          : code && ROUTINE_ERROR_KEYS.has(code)
            ? t(`error_${code}` as "error_ownerOnly")
            : (err as Error).message,
      );
    } finally {
      if (session === sessionRef.current) setCreating(false);
    }
  };

  /** Stepping back leaves the failed request behind: its message no longer
      describes the step on screen. */
  const changeStep = (index: number) => {
    setError(null);
    setStepIndex(index);
  };

  const stepDefs: Record<StepId, WizardStep<StepId>> = {
    project: {
      id: "project",
      title: t("stepProjectTitle"),
      subtitle: t("stepProjectDesc"),
      // Clicking a project IS the gesture: a “Continue” would require a second
      // click to confirm what has just been said.
      hideSubmit: eligible.length > 0,
      submitDisabled: !projectId,
      content:
        eligible.length === 0 ? (
          // No eligible project: say it, and refer to what is missing —
          // an empty list would leave one wondering why.
          <p className="rounded-xl bg-control p-4 text-sm text-muted-foreground">
            {t("noEligibleProject")}
          </p>
        ) : (
          <div
            className="flex flex-col gap-1"
            role="radiogroup"
            aria-label={t("stepProjectTitle")}
          >
            {eligible.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={projectId === p.id}
                onClick={() => {
                  // Mentions belong to a project: switching clears them. A
                  // first pick keeps the example the wizard opened with.
                  if (projectId && p.id !== projectId) {
                    setPrompt("");
                    setPromptMentions([]);
                  }
                  setChosenProjectId(p.id);
                  setStepIndex((i) => i + 1);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                  projectId === p.id
                    ? "border-primary bg-control"
                    : "border-transparent bg-control hover:bg-control-hover",
                )}
              >
                <ProjectOrb
                  seed={projectOrbSeed(p)}
                  iconUrl={p.icon_url}
                  className="size-5 shrink-0"
                />
                <TruncatedText text={p.name} className="min-w-0 flex-1 truncate text-sm font-medium" />
              </button>
            ))}
          </div>
        ),
    },

    job: {
      id: "job",
      title: t("stepJobTitle"),
      subtitle: t(workflow ? "stepJobDescWorkflow" : codeMode ? "stepJobDescCode" : "stepJobDesc"),
      submitDisabled: !prompt.trim(),
      content: (
        <div className="flex flex-col gap-4">
          {workflow ? (
            <p className="flex min-w-0 items-center gap-3 rounded-xl bg-control px-4 py-3">
              <WorkflowGlyph icon={workflow.icon} />
              <TruncatedText text={workflow.title} className="min-w-0 flex-1 truncate text-sm font-medium" />
            </p>
          ) : (
            <RoutineModeTabs
              mode={mode}
              onChange={(next) => {
                setMode(next);
                // The agent runs on a schedule only.
                if (next === "code") setTrigger({ type: "schedule" });
              }}
            />
          )}
          {/* The SAME field as modifying a routine (detail pane):
              same dictation, same input ceiling, same limited height. */}
          <RoutinePromptField
            autoFocus={allowInputAutoFocus()}
            projectId={projectId}
            baseBranch={null}
            value={prompt}
            mentions={promptMentions}
            onChange={(value, mentions) => {
              setPrompt(value);
              setPromptMentions(mentions);
            }}
            disabled={creating}
          />

          <p className="text-xs text-muted-foreground">{t(codeMode ? "notifyHintCode" : "notifyHint")}</p>
        </div>
      ),
    },

    agent: {
      id: "agent",
      title: t("stepAgentTitle"),
      subtitle: t("stepAgentDesc"),
      submitDisabled: code.missing !== null,
      content: <RoutineCodeFields projectId={projectId} state={code} onChange={setChosenCode} />,
    },

    schedule: {
      id: "schedule",
      title: t("triggerLabel"),
      subtitle: t(codeMode ? "triggerChooseHelpCode" : "triggerChooseHelp"),
      wide: true,
      submitLabel: t("createRoutine"),
      submitDisabled: !scheduleOk,
      content: (
        <div className="flex flex-col gap-6">
          {/* The cadence fields are the SAME as when editing a
              routine (`RoutineScheduleFields`): two separate forms
              would have ended up accepting two different things. */}
          {codeMode ? null : <RoutineTriggerFields projectId={projectId} value={trigger} onChange={setTrigger} />}
          {trigger.type === "schedule" ? <RoutineScheduleFields onComputer={codeMode} value={schedule} onChange={setSchedule} /> : null}

          {codeMode && code.settings ? (
            <RoutineCatchUpRow
              checked={code.settings.catchUp}
              onChange={(catchUp) => code.settings && setChosenCode({ ...code.settings, catchUp })}
              disabled={creating}
            />
          ) : null}

          {spendCapAvailable && !codeMode && (
            <SettingsRow
              label={t("spendCapLabel")}
              help={t("spendCapHelp")}
              control={
                <SpendCapSelect
                  value={spendCap}
                  onChange={setSpendCap}
                  disabled={creating}
                />
              }
            />
          )}

          {/* The LIVING recap: the phrase and date that the routine goes
              really follow. This is the only way to check a spindle before
              to endure it — and the only place that catches a poorly typed spindle. */}
          {"error" in preview ? (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {t(preview.error as "error_unknownTimezone")}
            </p>
          ) : (
            <p className="rounded-xl bg-control p-3 text-sm">
              <span className="font-medium">{preview.sentence}</span>
              <span className="text-muted-foreground">
                {" — "}
                {preview.first ? t("firstRunAt", { date: preview.first }) : t("listensForEvents")}
              </span>
            </p>
          )}
        </div>
      ),
    },

    done: {
      id: "done",
      title: t("createdTitle"),
      subtitle: t(codeMode ? "createdDescCode" : "createdDesc"),
      // The routine EXISTS: one step back would not undo it.
      lockBack: true,
      // The CTA leads to routine — that’s what we just asked, and the
      // closing the leash selected in the column.
      submitLabel: t("seeRoutine"),
      content: (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm">
            <span className="font-medium">{created?.title}</span>
            {"error" in preview ? null : (
              <span className="text-muted-foreground">
                {preview.sentence} — {preview.first ? t("firstRunAt", { date: preview.first }) : t("listensForEvents")}
              </span>
            )}
          </div>
          {/* The second output: see the routine working right away,
              without waiting for Monday — and WITHOUT moving the deadline (this is the route
              “Launch now” guarantees it, not this button). */}
          {created ? (
            <Button
              type="button"
              variant="outline"
              className="w-full justify-center gap-2"
              disabled={launchingNow}
              onClick={() => void launchNow(created.id)}
            >
              <HugeiconsIcon icon={PlayIcon} className="size-4" />
              {t("runNow")}
            </Button>
          ) : null}
        </div>
      ),
    },
  };

  const order: StepId[] = [
    ...(skipProject ? [] : (["project"] as const)),
    "job",
    ...(codeMode ? (["agent"] as const) : []),
    "schedule",
    "done",
  ];
  const steps = order.map((id) => stepDefs[id]);

  return (
    <WizardDialog
      open={open}
      onOpenChange={handleOpenChange}
      label={t("newRoutine")}
      steps={steps}
      stepIndex={stepIndex}
      onStepIndexChange={changeStep}
      submitting={creating}
      error={error}
      /**
       * A click next to it should not take away the draft. The question is not
       * posed ONLY BETWEEN the two ends of the route: on the first stage it
       * there is nothing to lose, and on `done` the routine already exists — close y
       * IS the way to end. Same rule as the public board wizard.
       */
      dismissConfirm={
        stepIndex > 0 && order[Math.min(stepIndex, order.length - 1)] !== "done"
          ? {
              title: t("quitTitle"),
              description: t("quitDescription"),
              confirmLabel: t("quitConfirm"),
              cancelLabel: t("quitCancel"),
            }
          : undefined
      }
      onSubmit={(id) => {
        if (id === "done") {
          handleOpenChange(false);
          return;
        }
        if (id === "schedule") {
          if (!projectId) {
            toast.error(t("noEligibleProject"));
            return;
          }
          void create();
          return;
        }
        setStepIndex((i) => i + 1);
      }}
    />
  );
}

const NOTHING_FILLED_IN: RoutineStart = {};

/** The refusals that the screen knows how to name. The rest is displayed as is. */
const ROUTINE_ERROR_KEYS = new Set([
  "invalidTrigger",
  "invalidCode",
  "invalidWorkflow",
  "codeScheduleOnly",
  "ownerOnly",
  "unknownTimezone",
  "invalidSchedule",
  "titleRequired",
  "promptRequired",
]);
