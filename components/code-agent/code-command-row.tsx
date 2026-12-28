"use client";

import { useId, useState, type ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AgentOrb } from "@/components/agent-orb";
import { GROUP_SURFACE } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CommandStopButton } from "./code-command-stop";

/** A command that has a row of its own in the conversation: where it stands, a line under it, and its details once unfolded. */
export function CommandRow({ icon, title, running, failed, subtitle, stopCallId, children }: {
  icon: IconSvgElement;
  title: string;
  running: boolean;
  failed: boolean;
  subtitle: ReactNode;
  /** The call of a command that can be stopped alone, for whoever drives the conversation. */
  stopCallId?: string | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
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
            : <HugeiconsIcon icon={icon} className="size-4 shrink-0 text-muted-foreground" />}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={cn("font-medium", running && "text-shimmer", failed && "text-destructive")}>{title}</span>
            {subtitle}
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon}
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform group-hover/toggle:text-foreground motion-reduce:transition-none", open && "rotate-90")} />
        </button>
        {stopCallId ? <CommandStopButton callId={stopCallId} /> : null}
      </div>
      {open ? <div id={detailsId} className="border-t border-border">{children}</div> : null}
    </div>
  );
}

/** The command itself, on the line under a row's title. */
export function CommandLine({ command }: { command: string }) {
  return command ? <span className="truncate font-mono text-xs text-muted-foreground">{command}</span> : null;
}
