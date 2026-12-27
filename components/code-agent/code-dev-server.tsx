"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ArrowUpRight01Icon, ServerStack01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import { devServerLabel } from "@/lib/code-agent/dev-server";
import type { CodeBackgroundCommand } from "@/lib/code-agent/session-state";
import { cn } from "@/lib/utils";
import { CommandDetails } from "./code-command-details";
import { CommandStopButton } from "./code-command-stop";
import { useCodeThread } from "./code-thread-context";

const STATE_KEYS = {
  running: "devServerRunning",
  // A server has no end of its own: one that ended without an error was stopped.
  done: "devServerStopped",
  interrupted: "devServerStopped",
  error: "devServerFailed",
} as const;

/**
 * A local server the agent left running (MIN-1375): its address in the place
 * of the command, which unfolds, and a link to it on the computer that runs
 * it. On any other device `localhost` is another machine, so the address is
 * text there. In a narrow panel the actions go under the text.
 */
export function CodeDevServer({ callId, view }: { callId: string; view: CodeBackgroundCommand }) {
  const t = useTranslations("CodeAgent");
  const tc = useTranslations("Common");
  const { runsHere, stopCommand } = useCodeThread();
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const running = view.state === "running";
  const url = running ? view.server?.url : null;
  const address = url ? devServerLabel(url) : null;
  return (
    <div {...GROUP_SURFACE} data-dev-server={view.state} className="@container w-full min-w-0 rounded-2xl bg-control text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pr-4 pl-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? detailsId : undefined}
          onClick={() => setOpen((shown) => !shown)}
          className="group/toggle flex min-w-0 grow basis-full items-center gap-3 rounded-md text-left outline-hidden focus-visible:ring-2 focus-visible:ring-ring @md:basis-0"
        >
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-sm bg-background">
            <HugeiconsIcon icon={ServerStack01Icon} className={cn("size-4.5", !running && "text-muted-foreground")} />
            {running ? <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-success ring-2 ring-control" /> : null}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={cn("font-medium", view.state === "error" && "text-destructive")}>{t(STATE_KEYS[view.state])}</span>
            {address ? <span className="truncate text-xs">{address}</span>
              : view.command ? <span className="truncate font-mono text-xs text-muted-foreground">{view.command}</span> : null}
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon}
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform group-hover/toggle:text-foreground motion-reduce:transition-none", open && "rotate-90")} />
        </button>
        {running && ((url && runsHere) || stopCommand) ? (
          <div className="flex items-center gap-2 pl-12 @md:pl-0">
            {url && address && runsHere ? (
              <Button asChild variant="outline" size="sm">
                <a href={url} target="_blank" rel="noreferrer" aria-label={t("devServerOpen", { address })}>
                  <HugeiconsIcon icon={ArrowUpRight01Icon} />
                  {tc("open")}
                </a>
              </Button>
            ) : null}
            <CommandStopButton callId={callId} />
          </div>
        ) : null}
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
