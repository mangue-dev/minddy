"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NumoLauncherIcon } from "@/components/assistant/numo-launcher-icon";
import { AppIcon } from "@/components/icon";
import { useAssistantLauncherSignals } from "@/lib/use-assistant-launcher-signals";
import { useCreateActions } from "@/components/new-menu";
import { SCRATCHPAD_ICON } from "@/components/feature-icons";
import { useOptionalScratchpad } from "@/lib/scratchpad-context";

// No focus style of its own, like the other slots (components/mobile-navigation.tsx).
const SLOT_CLASS = "flex h-full min-w-0 items-center justify-center rounded-full outline-none";

/** Numo and creation occupy fixed slots in the mobile bottom bar. */
export function MobileNumoButton() {
  const tk = useTranslations("Keyboard.shortcuts");
  const ta = useTranslations("Assistant");
  // Panel open, or a page showing the conversation (Home): nothing to signal.
  const { unread, question, activate } = useAssistantLauncherSignals();
  const numoLabel = unread
    ? `${tk("navAssistant")} — ${ta(question ? "unreadQuestion" : "unreadConversation")}`
    : tk("navAssistant");

  return (
    <button type="button" data-mobile-numo-launcher data-nav-slot="assistant" data-nav-badge={unread ? "" : undefined} className={SLOT_CLASS} aria-label={numoLabel}
      onClick={activate}
    >
      {/* Static: an animation of SVG attributes looping on a navigation bar
 says nothing, and even runs hidden (MIN-323). */}
      <NumoLauncherIcon unread={unread} question={question} outlineWidth={3} className="size-[22px] text-foreground" />
    </button>
  );
}

export function MobileCreateButton() {
  const tn = useTranslations("Nav");
  const tScratchpad = useTranslations("Scratchpad");
  const tField = useTranslations("Field");
  const scratchpad = useOptionalScratchpad();
  const [issue, objective, project] = useCreateActions();
  const createTrigger = useRef<HTMLButtonElement>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const choose = (open: () => void) => { setCreateOpen(false); open(); };

  return (
    <>
      <button ref={createTrigger} type="button" data-nav-slot="create" aria-label={tn("new")} aria-haspopup="dialog" aria-expanded={createOpen}
        className={SLOT_CLASS}
        onClick={() => setCreateOpen(true)}>
        <HugeiconsIcon icon={Add01Icon} className="size-[22px]" />
      </button>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent aria-describedby={undefined} onCloseAutoFocus={(event) => {
          event.preventDefault();
          // A creation sheet opened from this one owns the focus and its keyboard.
          if (document.activeElement?.closest('[role="dialog"]')) return;
          createTrigger.current?.focus();
        }}>
          <DialogTitle>{tn("new")}</DialogTitle>
          {/* The issue, created far more often than the rest, is the sheet's
              button. The other two are tiles, like a project's screens in the
              sidebar: under "New", their name alone says enough. */}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="lg" className="col-span-2 min-h-14! text-base" disabled={issue.disabled} onClick={() => choose(issue.onSelect)}>
              <AppIcon icon={issue.icon} className="size-5" />{issue.label}
            </Button>
            {[{ action: objective, name: tField("objective") }, { action: project, name: tField("project") }].map(({ action, name }) => (
              <button type="button" key={action.key} aria-label={action.label} disabled={action.disabled} onClick={() => choose(action.onSelect)}
                className="flex h-20 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl bg-control px-2 text-sm font-medium outline-none transition-colors active:bg-control-hover data-pressed:bg-control-hover focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                <AppIcon icon={action.icon} className="size-5 shrink-0" />
                <span className="max-w-full truncate">{name}</span>
              </button>
            ))}
            {/* The phone has no rail to reach the task notebook from. It
                creates nothing, so it stays quieter than the three above. */}
            {scratchpad && <Button type="button" variant="ghost" size="lg" className="col-span-2 text-muted-foreground" onClick={() => choose(() => scratchpad.open("click"))}>
              <AppIcon icon={SCRATCHPAD_ICON} className="size-5" />{tScratchpad("open")}
            </Button>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
