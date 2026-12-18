"use client";

import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { CodeSimpleIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { Kbd, KbdSequence } from "@/components/ui/kbd";
import { LauncherUnreadDot, NumoLauncherIcon } from "@/components/assistant/numo-launcher-icon";
import { AgentBeam } from "@/components/agent-beam";
import { ScratchpadTrigger } from "@/components/scratchpad/scratchpad-trigger";
import { DraftsTray } from "@/components/drafts-tray";
import { useAiAvailability } from "@/lib/use-ai-availability";
import { useCodeBridge } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachines } from "@/lib/code-agent/use-code-machines";
import { useAssistantLauncherSignals } from "@/lib/use-assistant-launcher-signals";
import { useChordPrefix, CHORD_PREFIX } from "@/lib/keyboard/keyboard-context";
import { transitions } from "@/lib/motion";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Bottom-right chrome buttons: Numo's opener, the drafts tray (only while a
 * draft exists, MIN-753) and the task notebook.
 *
 * Closing the panel during a turn no longer stops Numo (the conversation lives in
 * AssistantChatProvider): the Numo button then carries the shared animated border of the app
 * while it works. A completed, unread response adds a static blue dot to the
 * icon until the conversation is displayed again — orange when that response
 * is a question Numo is waiting on. The code agent's conversations of this
 * computer signal the same way (`useAssistantLauncherSignals`).
 */

export function AssistantFab() {
  // No AI for Numo (MIN-851): no launcher at all, rather than one that opens
  // onto a "no provider" screen. The desktop app keeps it for Code mode, which
  // runs on the person's own CLI (MIN-1132).
  const ai = useAiAvailability();
  const codeBridge = useCodeBridge();
  const numoAvailable = !ai.loading && ai.runs("llm");
  // Or, anywhere, while a computer of the person can run an agent (MIN-1200).
  const machines = useCodeMachines({ enabled: !ai.loading && !numoAvailable && codeBridge === null });
  const codeOnly = !ai.loading && !numoAvailable && (codeBridge !== null || machines.available);
  // The beam is a "Numo is working, look over here" signal for a shell the
  // user is NOT looking at. Panel open, or a page showing the conversation
  // (Home) → the activity is already on screen; the border would only
  // re-signal what the user is watching. Booleans only (MIN-323): the chat
  // state changes with each token.
  const { busy: beamActive, unread, question, activate } = useAssistantLauncherSignals();
  const chordArmed = useChordPrefix() === CHORD_PREFIX;
  const t = useTranslations("Assistant");
  const tk = useTranslations("Keyboard");
  const tCode = useTranslations("CodeAgent");
  const name = codeOnly ? tCode("tab") : t("title");
  const label = unread ? `${name} — ${t(question ? "unreadQuestion" : "unreadConversation")}` : name;

  return (
    <AnimatePresence>
      {(numoAvailable || codeOnly) && (
        <motion.div
          key="assistant-fab"
          initial={{ opacity: 0, y: 14, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.92 }}
          transition={{ ...transitions.gentle, delay: 0.35 }}
          className={cn(
            // `assistant-fab-anchor` re-anchors the FAB to the corner of the centered shell
            // on ultrawide (≥2200px) — see globals.css `.ultrawide-canvas`.
            "assistant-fab-anchor",
            // Hidden in mobile layout — there the assistant is
            // reached from the mobile navbar's Numo button (single entry point),
            // and the FAB would overlap the bottom nav.
            "app-mobile:hidden",
            "fixed z-40 flex items-center gap-1",
            // Badged into the bottom chrome band (Linear-style): flush with the
            // panel's inset, vertically centered in the band itself.
            "right-3 bottom-1",
            "pb-[env(safe-area-inset-bottom)]",
          )}
        >
          {/* Flex wrappers, down to the beam's own: an inline-flex button in a
              block box sits on that box's text line, which put Numo higher
              than the drafts and notebook pills beside it (and its tooltip
              with it). */}
          <div className="relative flex">
            {/* `keepMounted`: the button must not be raised when the border
 turns on or off — otherwise its entry animation would replay
 each toggle. */}
            <AgentBeam
              active={beamActive}
              size="sm"
              keepMounted
              className="flex rounded-full"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    type="button"
                    onClick={activate}
                    aria-label={label}
                    whileTap={{ scale: 0.97, transition: transitions.snappy }}
                    className={cn(
                      // Chrome-style pill on the band surface: Numo's face and the
                      // product name, like Linear's bottom-right agent button.
                      "relative inline-flex items-center gap-2 rounded-full",
                      "h-7 px-2.5",
                      "text-sidebar-foreground/70 hover:text-sidebar-foreground",
                      "hover:bg-sidebar-accent/70",
                      "outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                  >
                    {/* `animated={false}` (MIN-323): the face animated
 SVG attributes loop, including masking in mobile layout
 (`app-mobile:hidden` mask without unmounting). The activity signal
 already passes through the `AgentBeam` above. */}
                    {codeOnly ? (
                      <span className="relative inline-flex size-4 shrink-0">
                        <HugeiconsIcon icon={CodeSimpleIcon} className="size-full" aria-hidden />
                        {unread ? <LauncherUnreadDot question={question} /> : null}
                      </span>
                    ) : <NumoLauncherIcon unread={unread} question={question} className="size-4" />}
                    <span className="text-[0.8125rem] font-medium leading-none">{codeOnly ? tCode("tab") : "Numo"}</span>
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  sideOffset={10}
                  className="flex items-center gap-2 max-w-none"
                >
                  <span>{label}</span>
                  <KbdSequence
                    keys={[["G"], ["A"]]}
                    size="sm"
                    separator={tk("then")}
                  />
                </TooltipContent>
              </Tooltip>
            </AgentBeam>
            {/* G-chord armed: surface the completion key (G then A). Placed OUTSIDE
 border (whose wrapper is `overflow: hidden` when powered on) and
 wedged on this relative wrapper, which is exactly the size of the
 button — otherwise the pad would be trimmed while it works. */}
            <AnimatePresence>
              {chordArmed && (
                <motion.span
                  key="assistant-fab-chord-hint"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={transitions.snappy}
                  className="absolute -top-1.5 -right-1.5"
                >
                  <Kbd size="sm" className="ring-1 ring-border">
                    A
                  </Kbd>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <DraftsTray />
          <ScratchpadTrigger variant="chrome" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
