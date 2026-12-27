"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, ComputerTerminal01Icon, Copy01Icon, MoreHorizontalIcon, ServerStack01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { GROUP_SURFACE } from "@/components/ui/card";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CodeBackgroundCommand } from "@/lib/code-agent/background-commands";
import { writeClipboardText } from "@/lib/clipboard";
import { devServerLabel } from "@/lib/code-agent/dev-server";
import { cn } from "@/lib/utils";
import { CommandDetails } from "./code-command-details";
import { useStopCommand } from "./code-command-stop";
import { useCodeThread } from "./code-thread-context";

const STATE_KEYS = {
  running: "devServer",
  // A server has no end of its own: one that ended without an error was stopped.
  done: "devServerStopped",
  interrupted: "devServerStopped",
  error: "devServerFailed",
} as const;

/**
 * A local server the agent left running (MIN-1375): a picture of its page
 * over its title and address, and a link to it on the computer that runs it.
 * On any other device `localhost` is another machine, so the address names
 * the computer instead. A server without a page to show, or stopped, is one
 * row. The menu holds the rest, the command included.
 */
export function CodeDevServer({ callId, view }: { callId: string; view: CodeBackgroundCommand }) {
  const t = useTranslations("CodeAgent");
  const tc = useTranslations("Common");
  const { runsHere, deviceName, serverPages } = useCodeThread();
  const { stop, stopping } = useStopCommand(callId);
  const [commandShown, setCommandShown] = useState(false);
  const running = view.state === "running";
  const url = running ? view.server?.url ?? null : null;
  const address = url ? devServerLabel(url) : null;
  const page = url ? view.server?.page : undefined;
  const preparing = url !== null && !page && serverPages;
  const pictured = preparing || Boolean(page?.preview);

  const copyAddress = async () => {
    if (url && await writeClipboardText(url)) toast(tc("copied"));
    else toast.error(tc("copyFailed"));
  };

  return (
    <div {...GROUP_SURFACE} data-dev-server={view.state} className="w-full max-w-120 min-w-0 overflow-hidden rounded-2xl bg-control text-sm">
      {pictured ? (
        <div className="flex aspect-[12/5] items-center justify-center bg-muted" aria-busy={preparing}>
          {page?.preview && address ? (
            // oxlint-disable-next-line nextjs/no-img-element -- a data URL the event carries, which the image optimizer cannot serve
            <img src={page.preview} alt={t("devServerPreview", { address })} className="size-full object-cover object-top" />
          ) : <span className="text-xs text-muted-foreground">{t("devServerPreviewLoading")}</span>}
        </div>
      ) : null}
      <div className={cn("flex items-center gap-2 py-3 pr-3", pictured ? "pl-4" : "pl-3")}>
        {pictured ? null : (
          <span className="mr-1 flex size-9 shrink-0 items-center justify-center rounded-sm bg-background">
            <HugeiconsIcon icon={ServerStack01Icon} className="size-4.5 text-muted-foreground" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("truncate font-medium", view.state === "error" && "text-destructive")}>
            {page?.title ?? t(STATE_KEYS[view.state])}
          </span>
          {address ? (
            <span className="truncate text-xs text-muted-foreground">
              {deviceName ? t("devServerOn", { address, device: deviceName }) : address}
            </span>
          ) : view.command ? <span className="truncate font-mono text-xs text-muted-foreground">{view.command}</span> : null}
        </span>
        {url && address && runsHere ? (
          <Button asChild variant="outline" size="sm">
            <a href={url} target="_blank" rel="noreferrer" aria-label={t("devServerOpen", { address })}>{tc("open")}</a>
          </Button>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={tc("moreActions")}>
              <HugeiconsIcon icon={MoreHorizontalIcon} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {url && runsHere ? (
              <DropdownMenuItem onSelect={() => void copyAddress()}>
                <HugeiconsIcon icon={Copy01Icon} />
                {t("devServerCopy")}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onSelect={() => setCommandShown((shown) => !shown)}>
              <HugeiconsIcon icon={ComputerTerminal01Icon} />
              {t(commandShown ? "devServerCommandHide" : "devServerCommandShow")}
            </DropdownMenuItem>
            {running && stop ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" disabled={stopping} onSelect={() => void stop()}>
                  <HugeiconsIcon icon={Cancel01Icon} />
                  {t("devServerStop")}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {commandShown ? (
        <div className="border-t border-border">
          <CommandDetails command={view.command} result={view} outputKnown={view.output !== undefined}
            className="rounded-none bg-transparent" />
        </div>
      ) : null}
    </div>
  );
}
