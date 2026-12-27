"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ComputerTerminal01Icon } from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { GROUP_SURFACE } from "@/components/ui/card";
import type { CodeBackgroundCommand as CodeBackgroundCommandView } from "@/lib/code-agent/background-commands";
import { cn } from "@/lib/utils";
import { CommandDetails } from "./code-command-details";
import { CommandStopButton } from "./code-command-stop";
import { CodeDevServer } from "./code-dev-server";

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
 * for whoever drives the conversation. A local server has a box of its own.
 */
export function CodeBackgroundCommand({ callId, view }: { callId: string; view: CodeBackgroundCommandView }) {
  return view.server ? <CodeDevServer callId={callId} view={view} /> : <CommandRow callId={callId} view={view} />;
}

function CommandRow({ callId, view }: { callId: string; view: CodeBackgroundCommandView }) {
  const t = useTranslations("CodeAgent");
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const running = view.state === "running";
  return (
    <div {...GROUP_SURFACE} className="w-full min-w-0 rounded-2xl bg-control text-sm">
      <div className="flex items-center gap-2 px-4 py-3 sm:gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? detailsId : undefined}
          onClick={() => setOpen((shown) => !shown)}
          className="group/toggle flex min-w-0 flex-1 items-center gap-2 rounded-md text-left sm:gap-3 outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {running ? <AgentOrb state="background" />
            : <HugeiconsIcon icon={ComputerTerminal01Icon} className="size-4 shrink-0 text-muted-foreground" />}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={cn("font-medium", running && "text-shimmer", view.state === "error" && "text-destructive")}>
              {t(STATE_KEYS[view.state])}
            </span>
            {view.command ? <span className="truncate font-mono text-xs text-muted-foreground">{view.command}</span> : null}
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon}
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform group-hover/toggle:text-foreground motion-reduce:transition-none", open && "rotate-90")} />
        </button>
        {running ? <CommandStopButton callId={callId} /> : null}
      </div>
      {open ? (
        <div id={detailsId} className="border-t border-border">
          <CommandDetails command={view.command} result={view} outputKnown={view.output !== undefined}
            className="rounded-none bg-transparent" />
        </div>
      ) : null}
    </div>
  );
}
