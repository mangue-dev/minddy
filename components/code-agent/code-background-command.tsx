"use client";

import { useTranslations } from "next-intl";
import { ComputerTerminal01Icon } from "@hugeicons/core-free-icons";
import type { CodeBackgroundCommand as CodeBackgroundCommandView } from "@/lib/code-agent/background-commands";
import { CommandDetails } from "./code-command-details";
import { CommandLine, CommandRow } from "./code-command-row";
import { CodeDevServer } from "./code-dev-server";
import { TestRunRow } from "./code-test-run";

const STATE_KEYS = {
  running: "backgroundCommandRunning",
  done: "backgroundCommandDone",
  error: "backgroundCommandFailed",
  interrupted: "backgroundCommandStopped",
} as const;

/**
 * A command the agent left running while it went on (MIN-1334): a row of its
 * own, like a sub-agent's, saying where it stands. It unfolds the whole
 * command, with what it printed when the CLI reports it, and stops the command
 * for whoever drives the conversation. A local server has a box of its own,
 * and tests have the row they have anywhere.
 */
export function CodeBackgroundCommand({ callId, view }: { callId: string; view: CodeBackgroundCommandView }) {
  const t = useTranslations("CodeAgent");
  if (view.server) return <CodeDevServer callId={callId} view={view} />;
  const running = view.state === "running";
  const stopCallId = running ? callId : null;
  if (view.tests) {
    return <TestRunRow command={view.command} state={view.state} report={view.tests.report} result={view}
      outputKnown={view.output !== undefined} stopCallId={stopCallId} />;
  }
  return (
    <CommandRow icon={ComputerTerminal01Icon} title={t(STATE_KEYS[view.state])} running={running} failed={view.state === "error"}
      subtitle={<CommandLine command={view.command} />} stopCallId={stopCallId}>
      <CommandDetails command={view.command} result={view} outputKnown={view.output !== undefined}
        className="rounded-none bg-transparent" />
    </CommandRow>
  );
}
