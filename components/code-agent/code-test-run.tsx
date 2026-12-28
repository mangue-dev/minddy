"use client";

import { useLocale, useTranslations } from "next-intl";
import { TestTube01Icon } from "@hugeicons/core-free-icons";
import { MetaList } from "@/components/ui/meta-list";
import { testRunState, type CodeTestRun as CodeTestRunView, type TestReport } from "@/lib/code-agent/test-runs";
import type { ToolCallItem } from "@/lib/tool-call-view";
import { CommandDetails } from "./code-command-details";
import { CommandLine, CommandRow } from "./code-command-row";

const STATE_KEYS = {
  running: "testsRunning",
  passed: "testsPassed",
  failed: "testsFailed",
  done: "testsDone",
  error: "testsCommandFailed",
  interrupted: "testsStopped",
} as const;

/** `3.2s`, `1m 5s`: a test run is read to the tenth of a second below ten. */
function testDuration(ms: number, locale: string): string {
  const unit = (value: number, name: "second" | "minute", digits = 0) =>
    new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay: "narrow", maximumFractionDigits: digits }).format(value);
  if (ms < 9_950) return unit(Math.max(0.1, ms / 1_000), "second", 1);
  const seconds = Math.round(ms / 1_000);
  if (seconds < 60) return unit(seconds, "second");
  return seconds % 60 ? `${unit(Math.floor(seconds / 60), "minute")} ${unit(seconds % 60, "second")}` : unit(seconds / 60, "minute");
}

function TestCounts({ report }: { report: TestReport }) {
  const t = useTranslations("CodeAgent");
  const locale = useLocale();
  return (
    <MetaList className="text-xs text-muted-foreground tabular-nums" items={[
      report.failed > 0 && t("testsFailedCount", { count: report.failed }),
      Boolean(report.failedFiles) && t("testsFailedFiles", { count: report.failedFiles ?? 0 }),
      report.passed > 0 && t("testsPassedCount", { count: report.passed }),
      report.skipped > 0 && t("testsSkippedCount", { count: report.skipped }),
      report.durationMs !== undefined && testDuration(report.durationMs, locale),
    ]} />
  );
}

/** The tests that failed, by the names the runner gives them. */
function FailedTests({ report }: { report: TestReport }) {
  const t = useTranslations("CodeAgent");
  const failures = report.failures ?? [];
  if (failures.length === 0) return null;
  const more = (report.failed || (report.failedFiles ?? 0)) - failures.length;
  return (
    <section className="content-selectable border-b border-border px-4 py-3 text-xs leading-relaxed">
      <h4 className="font-medium text-muted-foreground">{t("testsFailures")}</h4>
      <ul className="mt-1 flex flex-col gap-1">
        {failures.map((name) => <li key={name} className="[overflow-wrap:anywhere]">{name}</li>)}
      </ul>
      {more > 0 ? <p className="mt-1 text-muted-foreground">{t("testsMoreFailures", { count: more })}</p> : null}
    </section>
  );
}

/**
 * Tests the agent runs (MIN-1380), whether it waits for them or not: how they
 * went and how many there were, once the runner said so. The row unfolds the
 * failed tests, the command and what it printed.
 */
export function TestRunRow({ command, state: commandState, report, result, outputKnown, stopCallId }: {
  command: string;
  state: "running" | "done" | "error" | "interrupted";
  report: TestReport | null;
  result: unknown;
  outputKnown: boolean;
  stopCallId?: string | null;
}) {
  const t = useTranslations("CodeAgent");
  const state = testRunState(commandState, report);
  const counted = state !== "running" && report && report.passed + report.failed + report.skipped + (report.failedFiles ?? 0) > 0;
  return (
    <CommandRow icon={TestTube01Icon} title={t(STATE_KEYS[state])} running={state === "running"}
      failed={state === "failed" || state === "error"}
      subtitle={counted ? <TestCounts report={report} /> : <CommandLine command={command} />} stopCallId={stopCallId}>
      {counted ? <FailedTests report={report} /> : null}
      <CommandDetails command={command} result={result} outputKnown={outputKnown} className="rounded-none bg-transparent" />
    </CommandRow>
  );
}

/** Tests the agent waits for. */
export function CodeTestRun({ item, run }: { item: ToolCallItem; run: CodeTestRunView }) {
  const running = item.status === "running";
  // A call without a result was cut short with its turn.
  const state = running ? "running" : item.result === undefined ? "interrupted" : item.success === false ? "error" : "done";
  return <TestRunRow command={run.command} state={state} report={running ? null : run.report} result={item.result}
    outputKnown={state === "done" || state === "error"} />;
}
