"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import { CopyStateIcon } from "@/components/ui/copy-state-icon";
import { IconButton } from "@/components/ui/icon-button";
import { useCopyFeedback } from "@/lib/use-copy-feedback";
import { cn } from "@/lib/utils";

/** Text a terminal shows, folded past a height. It never scrolls by itself: the wheel stays the conversation's. */
function TerminalText({ children }: { children: string }) {
  const tc = useTranslations("Common");
  const ref = useRef<HTMLPreElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || open || typeof ResizeObserver === "undefined") return;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children, open]);
  return (
    <>
      <pre ref={ref} className={cn(
        "mt-1 font-mono whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]",
        !open && "max-h-60 overflow-clip",
        !open && cut && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-3rem),transparent)]",
      )}>
        {children}
      </pre>
      {cut && !open ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}
          className="mt-1 -ml-2 h-7 px-2 text-xs text-muted-foreground hover:text-foreground">
          {tc("showMore")}
        </Button>
      ) : null}
    </>
  );
}

/** The name of a part of a command's details, and the button that copies the part. */
function CommandPartHeader({ title, copyLabel, text }: { title: string; copyLabel: string; text: string }) {
  const tc = useTranslations("Common");
  const { copied, copy } = useCopyFeedback();
  const onCopy = async () => {
    if (await copy(text)) toast(tc("copied"));
    else toast.error(tc("copyFailed"));
  };
  return (
    <div className="flex h-6 items-center justify-between">
      <h4 className="font-medium text-muted-foreground">{title}</h4>
      {text ? (
        <AppTooltip label={copyLabel}>
          <IconButton type="button" variant="ghost" size="sm" onClick={onCopy} aria-label={copyLabel}
            className="-mr-1.5 size-6 shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground">
            <CopyStateIcon copied={copied} className="size-3.5" />
          </IconButton>
        </AppTooltip>
      ) : null}
    </div>
  );
}

/** The whole command, then what it printed, each under its name; `outputKnown` is false when the CLI did not say what it printed. */
export function CommandDetails({ command, result, outputKnown = true, className }: {
  command: string; result: unknown; outputKnown?: boolean; className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const record = typeof result === "object" && result !== null ? (result as Record<string, unknown>) : null;
  const output = typeof record?.output === "string" ? record.output.replace(/\s+$/, "") : "";
  return (
    <div className={cn("content-selectable overflow-hidden rounded-xl bg-control text-xs leading-relaxed", className)}>
      <section className="px-4 py-3">
        <CommandPartHeader title={t("commandLabel")} copyLabel={t("commandCopy")} text={command} />
        <TerminalText>{command}</TerminalText>
      </section>
      {outputKnown ? (
        <section className="border-t border-border px-4 py-3">
          <CommandPartHeader title={t("commandOutputLabel")} copyLabel={t("commandOutputCopy")} text={output} />
          {output ? <TerminalText>{output}</TerminalText>
            : <p className="mt-1 text-muted-foreground">{t("commandNoOutput")}</p>}
          {record?.truncated === true ? (
            <p className="mt-2 text-muted-foreground">{t("commandOutputCut")}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
