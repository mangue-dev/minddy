"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Cancel01Icon, Download01Icon, SquareLock02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { CARD_TONES } from "@/components/marketing/card-tones";
import {
  awaitsPerson,
  installStages,
  stoppedByPerson,
  type InstallMessage,
  type LocalInstallProgress,
  type LocalInstallStage,
  type LocalInstallStep,
  type LocalInstallTransfer,
  type LocalPrerequisiteId,
} from "@/lib/desktop/local-installer";
import type { MessageKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

type T = ReturnType<typeof useTranslations<"DesktopWelcome">>;

const STAGE_LABEL: Record<LocalInstallStage, MessageKey<"DesktopWelcome">> = {
  docker: "stageDocker",
  server: "stepImage",
  database: "stepPrepare",
  open: "stageOpen",
};

const STEP_LABEL: Record<LocalInstallStep, MessageKey<"DesktopWelcome">> = {
  "docker-download": "stepDockerDownload",
  "docker-verify": "stepDockerVerify",
  "docker-install": "stepDocker",
  "docker-grant": "stepDockerGrant",
  "docker-start": "stepDockerStart",
  "server-download": "stepImage",
  "cli-download": "stepSupabase",
  "database-download": "stepDatabaseDownload",
  "database-configure": "stepConfigure",
  "server-start": "stepStart",
  account: "stepAccount",
};

/** Where an "Install manually" link sends a failed tool step. */
function manualDownload(step: LocalInstallStep): LocalPrerequisiteId | null {
  if (step === "cli-download") return "supabase";
  return step.startsWith("docker-") ? "docker" : null;
}

/** What the page keeps of a step: its last report, and when it began and last moved. */
export interface InstallProgressEntry extends LocalInstallProgress {
  startedAt: number;
  updatedAt: number;
}
export type InstallProgressEntries = Partial<Record<LocalInstallStep, InstallProgressEntry>>;

export function withInstallProgress(entries: InstallProgressEntries, update: LocalInstallProgress, now = Date.now()): InstallProgressEntries {
  const previous = entries[update.step];
  const startedAt = previous?.state === "running" ? previous.startedAt : now;
  return { ...entries, [update.step]: { ...update, startedAt, updatedAt: now } };
}

/**
 * A message in the page's language. A line a command printed is never shown
 * (MIN-1162): the main process sends catalog messages, and the log has the rest.
 */
export function say(t: T, message: InstallMessage | undefined): string {
  if (!message || "text" in message) return "";
  return t(message.code, message.values);
}

export function StateDot({ state }: { state: string }) {
  if (state === "running" || state === "checking") return <Spinner className="size-[18px]" />;
  const tone =
    state === "ready" || state === "done" || state === "skipped"
      ? "bg-success text-success-foreground"
      : state === "failed"
        ? "bg-destructive-button text-destructive-button-foreground"
        : state === "pending"
          ? "border border-border"
          : "bg-primary text-primary-foreground";
  const icon =
    state === "ready" || state === "done" || state === "skipped"
      ? Tick02Icon
      : state === "failed"
        ? Cancel01Icon
        : state === "pending"
          ? null
          : Download01Icon;
  return (
    <span aria-hidden className={cn("flex size-[18px] shrink-0 items-center justify-center rounded-full", tone)}>
      {icon && <HugeiconsIcon icon={icon} className="size-3" strokeWidth={2.5} />}
    </span>
  );
}

/** A minute without news is when an installation starts to look stuck. */
const QUIET_MS = 60_000;

/**
 * The time spent on a step, one second at a time, and a word once nothing new
 * came for a minute. Hidden from screen readers, which would read each second.
 */
function useElapsed(entry: InstallProgressEntry): { clock: string; quiet: boolean } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - entry.startedAt) / 1_000));
  return {
    clock: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    quiet: now - entry.updatedAt >= QUIET_MS,
  };
}

function TransferBar({ t, label, transfer }: { t: T; label: string; transfer?: LocalInstallTransfer }) {
  const locale = useLocale();
  const size = new Intl.NumberFormat(locale, { style: "unit", unit: "megabyte", unitDisplay: "short", maximumFractionDigits: 0 });
  const value = (amount: number) => (transfer?.unit === "bytes" ? size.format(amount / 1_000_000) : String(amount));
  const known = transfer?.total !== undefined && transfer.total > 0;
  return (
    <span className="col-start-2 mt-2 grid gap-1.5">
      {known ? (
        <Progress aria-label={label} value={Math.min(100, (transfer.received / transfer.total!) * 100)} />
      ) : (
        // No size to compare with: the bar moves without claiming how far it is.
        <span aria-hidden className="block h-1 w-full overflow-hidden rounded-full bg-muted">
          <span className="block h-full w-full rounded-full bg-primary/60 motion-safe:animate-pulse" />
        </span>
      )}
      {transfer && (
        <span aria-hidden className="text-xs tabular-nums text-muted-foreground">
          {!known
            ? value(transfer.received)
            : t(transfer.unit === "parts" ? "transferParts" : "transferBytes", {
                received: value(transfer.received),
                total: value(transfer.total!),
              })}
        </span>
      )}
    </span>
  );
}

/** A window of the system is open and nothing moves until the person answers it. */
function YourTurn({ t, message }: { t: T; message: string }) {
  return (
    <span className={cn("col-start-2 mt-2 flex items-start gap-3 rounded-lg p-4", CARD_TONES.peach)}>
      <HugeiconsIcon icon={SquareLock02Icon} aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="grid gap-1 text-sm leading-relaxed">
        <span className="font-semibold">{t("yourTurn")}</span>
        <span>{message}</span>
        <span className="text-xs opacity-70">{t("promptHidden")}</span>
      </span>
    </span>
  );
}

const DOWNLOADS: ReadonlySet<LocalInstallStep> = new Set(["docker-download", "server-download", "cli-download", "database-download"]);

function RunningActivity({ t, entry, label }: { t: T; entry: InstallProgressEntry; label: string }) {
  const { quiet } = useElapsed(entry);
  if (awaitsPerson(entry.detail)) return <YourTurn t={t} message={say(t, entry.detail)} />;
  const detail = say(t, entry.detail);
  return (
    <>
      {DOWNLOADS.has(entry.step) && <TransferBar t={t} label={label} transfer={entry.transfer} />}
      {(detail || quiet) && (
        <span className="col-start-2 mt-1 text-xs leading-relaxed text-muted-foreground">
          {[detail, quiet && t("stillWorking")].filter(Boolean).join(" ")}
        </span>
      )}
    </>
  );
}

function Clock({ entry }: { entry: InstallProgressEntry }) {
  const { clock } = useElapsed(entry);
  // The person is being waited for, not the computer.
  if (awaitsPerson(entry.detail)) return null;
  return (
    <span aria-hidden className="text-xs tabular-nums text-muted-foreground">
      {clock}
    </span>
  );
}

/**
 * The installation in four stages (MIN-1297). Only the stage under way shows
 * its steps, each with proof that it moves: a size that grows, a clock, or
 * the window that waits for the person. No overall percentage or remaining
 * time: the app cannot know either.
 */
export function InstallProgress({
  entries,
  release,
  failureActions,
}: {
  entries: InstallProgressEntries;
  release: string;
  /** What a failed step offers, given the tool the person could install by hand. */
  failureActions: (tool: LocalPrerequisiteId | null) => ReactNode;
}) {
  const t = useTranslations("DesktopWelcome");
  const stages = installStages(entries);
  const stepLabel = (step: LocalInstallStep) => t(STEP_LABEL[step], { version: release });
  const running = Object.values(entries).find((entry) => entry.state === "running");
  return (
    <>
      {/* One short sentence per step: the list itself changes every second. */}
      <p role="status" className="sr-only">
        {running && [stepLabel(running.step), say(t, running.detail)].filter(Boolean).join(". ")}
      </p>
      <ol className="mt-6 grid gap-1">
        {stages.map((stage) => {
          const open = stage.state === "running" || stage.state === "failed";
          // A stage of one step is that step: its activity shows on the stage.
          const [single] = stage.steps.length === 1 ? stage.steps : [];
          const list = open && !single ? stage.steps : [];
          const stopped = stage.steps.some((step) => entries[step]?.state === "failed" && stoppedByPerson(entries[step]?.detail));
          return (
            <li key={stage.id} data-stage={stage.id} data-state={stage.state} className="grid grid-cols-[18px_1fr] items-center gap-x-3 py-2.5 text-sm">
              <StateDot state={stopped ? "pending" : stage.state} />
              <span className="flex items-baseline justify-between gap-3">
                <span className={cn(stage.state === "pending" ? "text-muted-foreground" : "font-medium")}>
                  {t(STAGE_LABEL[stage.id], { version: release })}
                </span>
                {single && entries[single]?.state === "running" && <Clock entry={entries[single]} />}
              </span>
              {open && single && <StepBody t={t} entry={entries[single]} label={stepLabel(single)} failureActions={failureActions} />}
              {list.length > 0 && (
                <ul className="col-start-2 mt-2 grid gap-0.5">
                  {list.map((step) => {
                    const entry = entries[step];
                    const state = entry?.state ?? "pending";
                    const paused = state === "failed" && stoppedByPerson(entry?.detail);
                    return (
                      <li key={step} data-step={step} className="grid grid-cols-[18px_1fr] items-center gap-x-3 py-1.5">
                        <StateDot state={paused ? "pending" : state} />
                        <span className="flex items-baseline justify-between gap-3">
                          <span className={cn(state === "pending" && "text-muted-foreground")}>{stepLabel(step)}</span>
                          {entry?.state === "running" && <Clock entry={entry} />}
                        </span>
                        <StepBody t={t} entry={entry} label={stepLabel(step)} failureActions={failureActions} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function StepBody({
  t,
  entry,
  label,
  failureActions,
}: {
  t: T;
  entry: InstallProgressEntry | undefined;
  label: string;
  failureActions: (tool: LocalPrerequisiteId | null) => ReactNode;
}) {
  if (entry?.state === "running") return <RunningActivity t={t} entry={entry} label={label} />;
  if (entry?.state !== "failed") return null;
  if (stoppedByPerson(entry.detail)) {
    return <span className="col-start-2 mt-1 text-xs leading-relaxed text-muted-foreground">{say(t, entry.detail)}</span>;
  }
  return (
    <>
      <span className="col-start-2 mt-1 text-xs leading-relaxed break-words text-destructive select-text">{say(t, entry.detail)}</span>
      <span className="col-start-2 mt-1.5 flex gap-4">{failureActions(manualDownload(entry.step))}</span>
    </>
  );
}

/** What will ask for the person during a first installation of Docker, before it does. */
export function ExpectedPrompts({ platform }: { platform: NodeJS.Platform | undefined }) {
  const t = useTranslations("DesktopWelcome");
  return (
    <div className={cn("flex items-start gap-3 rounded-lg p-4 text-sm leading-relaxed", CARD_TONES.peach)}>
      <HugeiconsIcon icon={Alert02Icon} aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-semibold">{t("promptsTitle")}</p>
        <ul className="mt-1 list-disc pl-4">
          <li>{t(platform === "win32" ? "promptsInstaller" : "promptsPassword")}</li>
          {/* On Linux the engine runs as a service, without windows of its own. */}
          {platform !== "linux" && <li>{t("promptsDocker")}</li>}
        </ul>
        <p className="mt-1 text-xs opacity-70">{t("promptsNormal")}</p>
      </div>
    </div>
  );
}
