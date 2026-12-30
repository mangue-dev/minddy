"use client";


import { PAGE_SCROLL } from "@/components/page-heading";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert01Icon, ArrowLeft01Icon, ArrowRight01Icon, Delete02Icon, MoreHorizontalIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/app-link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { AssistantShell } from "@/components/assistant/assistant-shell";
import { CodeChat } from "@/components/code-agent/code-chat";
import { AssistantChatProvider } from "@/lib/assistant-chat-context";
import { AppContentHeader, APP_CONTENT_HEADER_LEADING_INSET } from "@/components/app-content-header";
import { EmptyScene } from "@/components/empty-scene";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { RoutineInstruction, RoutineSettings, RoutineStateControl } from "@/components/routines/routine-detail-sections";
import { useRoutineSpendCapAvailable } from "@/lib/use-routine-spend-cap-available";
import { useAiSurfaceAvailability } from "@/lib/use-ai-surface-availability";
import {
  updateRoutineApi,
  type Routine,
} from "@/lib/routines-api";
import { useRoutineRunsQuery, useRoutineSchedulingConfigured } from "@/lib/use-routines-query";
import { RoutineTrashDialog, useRoutineActions } from "@/components/routines/use-routine-actions";
import { PageScroll } from "@/components/page-scroll";
import { DateMentionChip } from "@/components/date-mention-chip";
import { dayKey, type MentionDate } from "@/lib/mention-date";
import { PlainPreview } from "@/components/typed-mention-chip";
import { plainMarkdownParts } from "@/lib/plain-markdown";
import type { RoutineSchedule } from "@/lib/routine-schedule";
import type { RoutineRunSummary } from "@/lib/routines-api";
import type { MessageKey } from "@/lib/i18n-keys";
import { usePurchasesHidden } from "@/lib/native-app";
import { formatRoutineRunDuration } from "@/lib/routine-run-metrics";
import { cn } from "@/lib/utils";
import { usePaletteVisit } from "@/lib/palette-visits";
import { TruncatedText } from "@/components/ui/truncated-text";

/**
 * A ROUTINE (MIN-185) and its “Previous Executions”.
 *
 * This is THE only place where his runs can be read: they come off the list of
 * conversations, otherwise a daily routine would take up all the space.
 *
 * **Two levels, not one.** The routine shows the LIST of its passages — one
 * full width line per pass, its date and its outcome. Opening a line opens the
 * REAL Numo conversation of this occurrence, with its composer to respond. A
 * routine run is not a degraded mode — it continues like any conversation,
 * simply from the Routines tab.
 *
 * A run of a code agent (MIN-1362) opens its own conversation the same way:
 * it shows nowhere else. One that waits for its computer, was missed or did
 * not start has no conversation, so its line says why and opens nothing.
 *
 * The header follows what we are looking at: the title of the routine and its settings on
 * the list, the DATE of the passage and a return to the conversation. The rest of the
 * routine gestures (the switch, the menu) there is nothing to do: we do not adjust
 * not a cadence when reading what a passage produced.
 *
 * **The header follows that of the other detail panes** (conversation, pull
 * request, return): the title alone on its line, no border under it — the
 * content breathes all the way to the top — and gestures grouped into a “…” menu
 * rather than aligned in buttons. What really sets them apart is the switch
 * active/paused, stays out: this is a state, not a one-time action.
 *
 * The CADENCE comes out of the header and lives with the executions, where it responds to
 * the question we ask ourselves when reading the list of passages.
 *
 * **`last_error` READS.** A passage skipped due to lack of budget is said here, with the
 * link to invoicing — not just in a column in the database. A
 * passage which, for its part, LEFT and stopped on its spending limit says so
 * in his conversation, at the end of his thread: it's interrupted work, not
 * a missed appointment, and he has things to show.
 */
/** What the sidebar menu can ask a routine pane to open. */
export type RoutineDetailIntent = "edit" | "latest-run";

export function RoutineDetail({
  routine,
  project,
  isOwner,
  onChanged,
  onDeleted,
  intent,
  onIntentConsumed,
}: {
  routine: Routine;
  /** The supporting project — its orb opens the header, like a conversation:
   * “what deposit are we talking about? » is the question we ask ourselves when we arrive. */
  project: {
    id: string;
    icon_url: string | null;
    orb_seed: string | null;
  } | null;
  /** Gestures (switch, throw, edit, delete) are up to the owner
   * alone — a button that leads to a 403 is not displayed. */
  isOwner: boolean;
  onChanged: () => void;
  onDeleted: () => void;
  /**
   * A one-shot request from the sidebar menu (MIN-685): open the editor, or
   * the most recent run. Handled once, then reported through
   * `onIntentConsumed` so a later render never replays it.
   */
  intent?: RoutineDetailIntent | null;
  onIntentConsumed?: () => void;
}) {
  const t = useTranslations("Routines");
  usePaletteVisit("routine", routine.id);
  // The mobile app sells nothing and has no billing page (MIN-907).
  const purchasesHidden = usePurchasesHidden();
  // The billing page only exists with minddy Cloud's plan AI (MIN-1151).
  const spendCapAvailable = useRoutineSpendCapAvailable();
  const tCommon = useTranslations("Common");
  const tHome = useTranslations("Home");
  const format = useFormatter();
  const locale = useLocale();
  const routineSchedulingConfigured = useRoutineSchedulingConfigured();
  const actions = useRoutineActions({ schedulingConfigured: routineSchedulingConfigured });
  // Every occurrence is a Numo turn on the owner's AI (MIN-851): without it,
  // "Run now" would only fail, so it gives way to the way to get AI.
  // A code agent runs on the owner's computer and subscription instead.
  const ai = useAiSurfaceAvailability("assistant");
  const inCode = !!routine.code_settings;
  const canRun = isOwner && (inCode || ai.available);
  const ownerWithoutAi = isOwner && !inCode && !ai.loading && !ai.available;

  const { runs, loading } = useRoutineRunsQuery(routine.id);
  /**
   * The OPEN passage, or `null` — it is he, and he alone, who decides what
   * this pane shows: the list of passages, or the conversation of one of them.
   * Nothing is open by default: arriving at a routine means wanting to see
   * what she is and what she has done, not reread a particular thread.
   */
  const [openRunId, setOpenRunId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // The instruction, which the sidebar's "Edit" brings into view and focuses.
  const instructionRef = useRef<HTMLDivElement>(null);
  const gesturePending = actions.isPending(routine.id);

  // Activity reconnects effects on return; only a different routine resets local work.
  const previousRoutineId = useRef(routine.id);
  useEffect(() => {
    if (previousRoutineId.current === routine.id) return;
    previousRoutineId.current = routine.id;
    setOpenRunId(null);
  }, [routine.id]);
  const openRun: RoutineRunSummary | null =
    runs.find((r) => r.id === openRunId) ?? null;
  const openRoutineRun = (run: RoutineRunSummary) => {
    setOpenRunId(run.id);
  };

  // Consume the sidebar's intent once its data is there: the editor needs
  // only the routine; the latest run waits for the run list, and an empty
  // or refused list simply leaves the run list on screen.
  useEffect(() => {
    if (!intent) return;
    if (intent === "edit") {
      // The instruction is written in place: "Edit" brings it into view.
      if (isOwner) {
        instructionRef.current?.scrollIntoView({ block: "nearest" });
        instructionRef.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
      }
      onIntentConsumed?.();
      return;
    }
    if (loading) return;
    const latest = runs.find(opensConversation);
    if (latest) setOpenRunId(latest.id);
    onIntentConsumed?.();
  }, [intent, loading, runs, isOwner]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * The next passage reads in the LIST of executions, at the head — it is
   * a date from the same series as those below, just not yet
   * arrival. A paused routine does not have one: its deadline is disarmed
   * (`next_run_at` null), and announcing one would be a lie on screen.
   */
  const nextRunAtIso = routine.enabled ? routine.next_run_at : null;
  const schedule = useMemo(() => routineSchedule(routine), [routine]);

  // Saved in place, section by section: nothing is grayed while it writes.
  // A failure is told here and still rejects, so the section can put its
  // fields back to the saved values instead of showing an unsaved one.
  const save = async (fields: Parameters<typeof updateRoutineApi>[1]) => {
    try {
      await updateRoutineApi(routine.id, fields);
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
      throw err;
    }
  };

  const runNow = () => actions.runNow(routine);
  const toggleEnabled = (enabled: boolean) => actions.toggleEnabled(routine, enabled);
  const remove = async () => {
    if (await actions.remove(routine)) onDeleted();
  };

  /**
   * AN OPEN PASSAGE: The real conversation of this run — the same component as
   * the Conversations tab serves, with its thread, its diff, its pull request and its
   * compose. We can therefore RESPOND to a routine passage: it picks up where
   * it stopped, like any session.
   *
   * The header only carries what is valid here: the return to the list of
   * passages, and the DATE of it in place of the title. Neither switch nor
   * menu — you don't set a cadence by reading what a passage produced.
   *
   */
  if (openRun && opensConversation(openRun)) {
    const headerTitle = (
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("backToRuns")}
          onClick={() => setOpenRunId(null)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} />
        </Button>
        {project ? (
          <ProjectOrb
            seed={projectOrbSeed(project)}
            iconUrl={project.icon_url}
            className="size-4 shrink-0"
          />
        ) : null}
        <span className="truncate text-sm font-medium">
          {format.dateTime(new Date(openRun.created_at), {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      </div>
    );

    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <AppContentHeader contentClassName="gap-2">
          {headerTitle}
        </AppContentHeader>
        {openRun.code_session_id ? (
          <CodeChat key={openRun.code_session_id} sessionId={openRun.code_session_id} className="min-h-0 flex-1" />
        ) : (
          <div className="min-h-0 flex-1">
            {/* Its own chat state: the run's conversation never becomes the
                Numo panel's current one, during the visit or after it. */}
            <AssistantChatProvider>
              <AssistantShell
                projectId={routine.project_id}
                compact
                embeddedConversationId={openRun.numo_conversation_id ?? undefined}
              />
            </AssistantChatProvider>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* The title and controls share the same 60 px bar as every detail pane. */}
      <AppContentHeader contentClassName="gap-2">
        {project ? (
          <ProjectOrb
            seed={projectOrbSeed(project)}
            iconUrl={project.icon_url}
            className={`size-4 shrink-0 ${APP_CONTENT_HEADER_LEADING_INSET}`}
          />
        ) : null}
        <TruncatedText text={routine.title} className="min-w-0 flex-1 truncate text-sm font-medium" />

        {/* THE STATE and the gesture that changes it are one control: a badge
            that opens Active / Paused, like a pull request's state. A reader
            only sees it when the routine sleeps. No `disabled` during its own
            writing: it is optimistic. */}
        <RoutineStateControl
          enabled={routine.enabled}
          canChange={isOwner}
          disabled={gesturePending}
          canResume={routineSchedulingConfigured}
          onChange={toggleEnabled}
        />

        {!isOwner ? null : (
          <div className="flex shrink-0 items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("actionsLabel")}
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canRun ? (
                  <>
                    <DropdownMenuItem
                      disabled={gesturePending}
                      onSelect={() => void runNow()}
                    >
                      <HugeiconsIcon icon={PlayIcon} className="size-4" />
                      {t("runNow")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => setConfirmingDelete(true)}
                >
                  <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                  {tCommon("moveToTrash")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </AppContentHeader>

      {/* One column, as wide as an objective's page: what the routine does,
          its settings, then what it has done. The whole page scrolls. */}
      <PageScroll className={PAGE_SCROLL}>
        <div className="mx-auto flex max-w-content flex-col gap-6">
          <div className="flex flex-col gap-1 empty:hidden">
            {ownerWithoutAi ? (
              <p className="flex items-center gap-1.5 text-xs text-warning-strong">
                <HugeiconsIcon icon={Alert01Icon} className="size-3.5 shrink-0" />
                <span>{t("unavailableNoAi")}</span>
                <Link href="/settings?tab=ai" className="underline underline-offset-2">
                  {tHome("aiSetupCta")}
                </Link>
              </p>
            ) : null}
            {!routineSchedulingConfigured ? (
              <p className="flex items-center gap-1.5 text-xs text-warning-strong">
                <HugeiconsIcon icon={Alert01Icon} className="size-3.5 shrink-0" />
                <span>
                  {t("unavailableScheduler")}
                </span>
              </p>
            ) : null}

            {routine.legacy_source_key ? <p className="rounded-md border p-3 text-sm">{t("legacyProposalNotice")}</p> : null}
            {routine.trigger_error ? <p role="alert" className="text-sm text-destructive">{["quota", "launchFailed"].includes(routine.trigger_error) ? routineErrorLabel(routine.trigger_error, t) : t("triggerFilterError")}</p> : null}
            {routine.last_error ? (
              <p className="flex items-center gap-1.5 text-xs text-warning-strong">
                <HugeiconsIcon icon={Alert01Icon} className="size-3.5 shrink-0" />
                <span>{routineErrorLabel(routine.last_error, t)}</span>
                {routine.last_error === "quota" && !purchasesHidden && spendCapAvailable ? (
                  <Link
                    href="/billing"
                    className="underline underline-offset-2"
                  >
                    {t("seeBilling")}
                  </Link>
                ) : null}
              </p>
            ) : null}

          </div>

          <div ref={instructionRef}>
            <RoutineInstruction key={routine.id} routine={routine} isOwner={isOwner} onSave={save} />
          </div>

          <RoutineSettings
            key={routine.id}
            routine={routine}
            isOwner={isOwner}
            schedule={schedule}
            onSave={save}
          />

      {/* The run history is a real table: date, measured work time, share of
          monthly usage, and outcome. The next occurrence stays immediately above
          it because it is a schedule, not a run with metrics. */}
          <section className="flex flex-col gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("runs")}
          </h3>

          {loading ? (
            <div className="flex flex-col gap-2">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-10 rounded-md" />
              ))}
            </div>
          ) : (
            <div>
              {/* Nothing is shown when there is neither a future nor a past run. */}
              {nextRunAtIso || runs.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {nextRunAtIso ? <NextRunRow at={nextRunAtIso} /> : null}
                  {runs.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="data-table data-table-interactive min-w-[36rem] table-fixed text-sm">
                        <colgroup>
                          <col className="w-[36%]" />
                          <col className="w-[18%]" />
                          <col className="w-[16%]" />
                          <col className="w-[30%]" />
                        </colgroup>
                        <thead>
                          <tr>
                            <th scope="col">
                              {t("runDate")}
                            </th>
                            <th scope="col">
                              {t("runDuration")}
                            </th>
                            <th scope="col">
                              {t("runUsage")}
                            </th>
                            <th scope="col">
                              {t("runResult")}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {runs.map((run) => {
                            const date = format.dateTime(
                              new Date(run.created_at),
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                              },
                            );
                            const opens = opensConversation(run);
                            const when = (
                              <>
                                <span className="block truncate">{date}</span>
                                {run.origin ? (
                                  <span className="block text-[0.6875rem] text-muted-foreground">
                                    {t(runOriginKey(run))}
                                  </span>
                                ) : null}
                                {run.subject_id && run.subject_type ? <span className="block truncate text-[0.6875rem] text-muted-foreground"><span className="mr-1">{t(`source_${run.subject_type}`)}</span>{" "}{run.subject_id}</span> : null}
                              </>
                            );
                            return (
                              <tr
                                key={run.id}
                                onClick={opens ? () => openRoutineRun(run) : undefined}
                                className="group"
                              >
                                <td>
                                  {opens ? (
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        openRoutineRun(run);
                                      }}
                                      aria-label={t("openRun", { date })}
                                      className="block w-full rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                      {when}
                                    </button>
                                  ) : when}
                                </td>
                                <td className="tabular-nums text-muted-foreground">
                                  {formatRoutineRunDuration(
                                    run.started_at,
                                    run.completed_at,
                                    locale,
                                  )}
                                </td>
                                <td className="tabular-nums text-muted-foreground">
                                  {formatRunUsagePercent(
                                    run.usage_percent,
                                    format,
                                  )}
                                </td>
                                <td>
                                  <div className="flex min-w-0 items-center justify-between gap-2">
                                    <span className={cn("min-w-0 text-muted-foreground", opens && "truncate")}>
                                      {run.awaiting_input
                                        ? t("runWaitingInput")
                                        : run.error_message || run.outcome
                                          ? <RunResultPreview text={(run.error_message || run.outcome) as string} />
                                          : t(run.error_code ? `codeError_${run.error_code}` : runStatusKey(run))}
                                    </span>
                                    {opens ? (
                                      <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" />
                                    ) : null}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* The gesture IS where the void is seen: “she has not yet
                  turned" calls for "then spin it", not a detour through
                  the menu. Reserved for the owner, like the rest. He's staying
                  under the line of the next passage when it is there: both
                  say different things — what has not happened yet, and what
                  can be done right away without waiting. */}
              {runs.length === 0 ? (
                <div className="px-4 py-8">
                  <EmptyScene icon={PlayIcon} title={t("noRunsYet")} size="compact">
                    {canRun ? (
                      <Button
                        size="sm"
                        disabled={gesturePending}
                        onClick={() => void runNow()}
                      >
                        <HugeiconsIcon icon={PlayIcon} className="size-4" />
                        {t("runNow")}
                      </Button>
                    ) : null}
                  </EmptyScene>
                </div>
              ) : null}
            </div>
          )}
          </section>
        </div>
      </PageScroll>

      <RoutineTrashDialog
        routine={routine}
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        onConfirm={() => void remove()}
      />
    </div>
  );
}

/**
 * The COMING passage, at the top of the list of executions. Everything is in
 * `text-muted-foreground`: this is what distinguishes it from a passage which
 * took place, without a separate icon or badge. No gestures: the line is not
 * clickable, there is nothing to read yet.
 *
 * The moment itself is a date mention pill, the same one the editor shows:
 * "Today 09:00", "Tomorrow 09:00", or the full date further out, with how far
 * it is from now on hover. It is built from the reader's wall clock, which is
 * what the pill reads. A run late by a day or more (the cron is dead) shows
 * its past date, so such a delay is seen.
 */
function NextRunRow({ at }: { at: string }) {
  const t = useTranslations("Routines");
  const date = new Date(at);
  const pad = (part: number) => String(part).padStart(2, "0");
  const value: MentionDate = {
    date: dayKey(date),
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };

  return (
    <div className="flex min-w-0 items-center gap-1.5 px-2 py-2.5 text-sm text-muted-foreground">
      <span className="shrink-0">{t("nextRunLabel")}</span>
      <DateMentionChip value={value} />
    </div>
  );
}

/**
 * A run's outcome or error as one plain line: Markdown syntax is flattened,
 * and typed mentions read as their target rather than their stored label.
 * The first 400 characters are enough for a truncated cell.
 */
function RunResultPreview({ text }: { text: string }) {
  const parts = useMemo(() => plainMarkdownParts(text.slice(0, 400)), [text]);
  return <PlainPreview parts={parts} />;
}

/** Formats a server-derived share while keeping BYOK/unavailable values distinct. */
function formatRunUsagePercent(
  percent: number | null | undefined,
  format: ReturnType<typeof useFormatter>,
): string {
  if (percent == null || !Number.isFinite(percent) || percent < 0) return "—";
  if (percent > 0 && percent < 0.1) {
    return `<${format.number(0.001, {
      style: "percent",
      maximumFractionDigits: 1,
    })}`;
  }
  return format.number(percent / 100, {
    style: "percent",
    maximumFractionDigits: percent < 1 ? 1 : 0,
  });
}

/** Whether there is something to read: a code run that never started has no conversation. */
function opensConversation(run: RoutineRunSummary): boolean {
  return !!(run.numo_conversation_id || run.code_session_id);
}

/** What started a run, and why it was late when it was. */
function runOriginKey(run: RoutineRunSummary): MessageKey<"Routines"> {
  if (run.origin === "manual") return "runOriginManual";
  if (run.origin === "database") return "trigger_database";
  if (run.origin === "event") return "eventRun";
  if (!run.ran_late) return "runOriginScheduled";
  return run.kind === "code" ? "runOriginCodeLate" : "runOriginScheduledLate";
}

/** The status of an occurrence in one word, when it has no outcome to show. */
function runStatusKey(
  { status, kind }: Pick<RoutineRunSummary, "status" | "kind">,
): MessageKey<"Routines"> {
  if (status === "waiting") return "runStatusWaitingComputer";
  if (status === "missed") return "runStatusMissed";
  if (status === "completed" && kind === "code") return "runStatusDone";
  if (status === "queued" || status === "running") return "runStatusWorking";
  if (status === "failed") return "runStatusFailed";
  if (status === "canceled") return "runStatusCanceled";
  return "runStatusIdle";
}

/** The cadence of a routine, such as calculation and sentence awaits it. */
export function routineSchedule(routine: Routine): RoutineSchedule {
  return {
    frequency: routine.frequency,
    hour: routine.hour,
    minute: routine.minute,
    weekdays: routine.weekdays,
    daysOfMonth: routine.days_of_month,
    timezone: routine.timezone,
  };
}

/** The reason for a missed passage, in one sentence. The CODE comes from the server. */
function routineErrorLabel(
  code: string,
  t: (key: "lastError_quota", values?: Record<string, string>) => string,
): string {
  switch (code) {
    case "quota":
      return t("lastError_quota");
    case "managedServiceUnavailable":
      return t("lastError_managedServiceUnavailable" as "lastError_quota");
    // Codes of the retired code agent (MIN-721) still stored on a routine read
    // as a launch failure until its next occurrence clears them.
    default:
      return t("lastError_launchFailed" as "lastError_quota");
  }
}
