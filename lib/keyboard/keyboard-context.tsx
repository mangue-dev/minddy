"use client";

import { projectPath } from "@/lib/app-urls";
import { openInbox } from "@/lib/inbox-launcher";
import { hasVisibleBlockingDialog, hasVisibleOpenDialog } from "@/lib/visible-overlays";

// Global navigation keyboard chords, a la AutoKap. A leader key **G** (Go) arms
// a chord; the next key picks the destination. While a chord is armed, the
// sidebar surfaces each option's second key as a <Kbd> hint (see AppSidebar).
//
//   Global:      G H home · G I inbox · G R pull requests · G J agents
//                G A assistant (Numo) · Mod+Shift+K notes
//                G B all issues (every project) · G M my issues
//   In a project: G P the project's own board · G O objectives · G T triage
//                 G F feedback · G U routines · G S project settings
//
// The listener runs in the capture phase and, once G is armed, consumes the
// next key outright (preventDefault + stopImmediatePropagation) so it never
// leaks to the per-card field shortcuts (S/P/E/A/L/D/O) — e.g. `G A` opens the
// assistant instead of the assignee picker even while hovering an issue card.
//
// It also owns the `?` cheat sheet, co-located here like AutoKap's keyboard
//store. The sidebar no longer has a manual fold: the only rail is
// that of pages with secondary sidebar, and it unfolds on hover.

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";
import { usePathname } from "next/navigation";
import { useAppRouter } from "@/lib/use-app-router";
import { projectIdFromPath } from "@/lib/project-id-from-path";
import { useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useSidebarVisibility } from "@/lib/sidebar-visibility-context";
import { useScratchpad } from "@/lib/scratchpad-context";
import { useSecondarySidebar } from "@/lib/secondary-sidebar-context";
import { eventKey } from "@/lib/keyboard/event-key";
import {
  TYPEAHEAD_WINDOW_MS,
  continuesTypeahead,
  startsTypeahead,
  typeaheadTargetFor,
  type TypeaheadTarget,
} from "@/lib/keyboard/typeahead";
import { matchesModShiftCombo, matchesModCombo } from "@/lib/keyboard/mod-combo";
import { trackEvent } from "@/lib/analytics";
import { useOptionalAppTabSession } from "@/lib/app-tabs-context";
import { activateShortcutTab, navigationShortcut } from "@/lib/keyboard/navigation-shortcuts";
import { activateSidebarOption } from "@/lib/keyboard/sidebar-navigation";

/** Leader key that arms a navigation chord. */
export const CHORD_PREFIX = "g";
const CHORD_TIMEOUT_MS = 1500;

const ChordContext = createContext<string | null>(null);
const ChordEventContext = createContext<RefObject<string | null>>({ current: null });

interface Cheatsheet {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
}

const CheatsheetContext = createContext<Cheatsheet | null>(null);

/**
 * The leader key of the chord currently being typed (`"g"`), or `null` when no
 * chord is armed. Tolerates being called outside a `KeyboardProvider` (returns
 * `null`) so shared components can read it without forcing the provider.
 */
export function useChordPrefix(): string | null {
  return useContext(ChordContext);
}

/** Read the latest chord inside an event handler without subscribing its card. */
export function useChordPrefixForEvents(): RefObject<string | null> {
  return useContext(ChordEventContext);
}

/** Open state of the keyboard-shortcuts cheat sheet (opened by `?` or palette). */
export function useCheatsheet(): Cheatsheet {
  const ctx = useContext(CheatsheetContext);
  if (!ctx) {
    throw new Error("useCheatsheet must be used within a KeyboardProvider");
  }
  return ctx;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return target.getAttribute("role") === "textbox";
}

/** A ProseMirror editor, where ⌘B formats the selection. */
export function isRichTextTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.isContentEditable &&
    target.closest(".ProseMirror") !== null;
}

function isDialogOpen(): boolean {
  return hasVisibleOpenDialog();
}

export function KeyboardProvider({ children }: { children: ReactNode }) {
  const tabSession = useOptionalAppTabSession();
  const router = useAppRouter();
  const pathname = usePathname();
  const { toggle: toggleAssistant, toggleCode } = useAssistantPanelActions();
  const { open: openScratchpad } = useScratchpad();
  const { toggle: toggleSidebarVisibility } = useSidebarVisibility();
  const { present: secondaryPresent } = useSecondarySidebar();
  const [chordPrefix, setChordPrefix] = useState<string | null>(null);
  const chordEventRef = useRef<string | null>(null);
  const [cheatsheetOpen, setCheatsheetOpen] = useState(false);
  const cheatsheetValue = useMemo<Cheatsheet>(
    () => ({ open: cheatsheetOpen, setOpen: setCheatsheetOpen }),
    [cheatsheetOpen],
  );

  // The keydown listener is registered once; read the moving parts via refs so
  // it always sees the current route/handlers without re-subscribing.
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const routerRef = useRef(router);
  routerRef.current = router;
  const toggleAssistantRef = useRef(toggleAssistant);
  toggleAssistantRef.current = toggleAssistant;
  const toggleCodeRef = useRef(toggleCode);
  toggleCodeRef.current = toggleCode;
  const openScratchpadRef = useRef(openScratchpad);
  openScratchpadRef.current = openScratchpad;
  const toggleSidebarRef = useRef(toggleSidebarVisibility);
  toggleSidebarRef.current = toggleSidebarVisibility;
  const secondaryPresentRef = useRef(secondaryPresent);
  secondaryPresentRef.current = secondaryPresent;
  // Mirrors chordPrefix synchronously for the listener (state is async).
  const armedRef = useRef(false);
  const tabSessionRef = useRef(tabSession);
  tabSessionRef.current = tabSession;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const disarm = () => {
      armedRef.current = false;
      chordEventRef.current = null;
      setChordPrefix(null);
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    /** Route the second key of the chord. Returns true when it was a real target. */
    const runChord = (key: string): boolean => {
      const projectId = projectIdFromPath(pathnameRef.current);
      const go = (path: string) => routerRef.current.push(path);
      switch (key) {
        case "h":
          go("/home");
          return true;
        case "i":
          openInbox();
          return true;
        case "r":
          go("/pull-requests");
          return true;
        case "c":
          go("/agents");
          return true;
        case "j":
          // The code agent: the assistant in Code mode (G A stays Numo).
          toggleCodeRef.current();
          return true;
        case "a":
          toggleAssistantRef.current();
          return true;
        // M reaches the cross-project "My issues" board from anywhere, a
        // project included — the project's own board is G P. B led to the
        // same board when it still had other views (MIN-1154) and keeps
        // leading there for the hands that learned it.
        case "b":
        case "m":
          go("/all?view=my");
          return true;
        default:
          break;
      }
      if (!projectId) return false;
      const base = projectPath(projectId);
      switch (key) {
        case "p":
          go(base);
          return true;
        case "f":
          go(`${base}/feedback`);
          return true;
        case "o":
          go(`${base}/objectives`);
          return true;
        case "w":
          go(`${base}/pages`);
          return true;
        case "t":
          go(`${base}/triage`);
          return true;
        case "u":
          go(`${base}/routines`);
          return true;
        case "s":
          go(`${base}/settings`);
          return true;
        default:
          return false;
      }
    };

    // Type-ahead (lib/keyboard/typeahead.ts): the keys held while a burst may
    // still be text for a Numo composer, and the replays of keys that turned
    // out to be shortcuts, which this listener lets through.
    let held: { events: KeyboardEvent[]; target: TypeaheadTarget; timer: ReturnType<typeof setTimeout> } | null = null;
    const replayed = new WeakSet<Event>();
    const replayHeld = () => {
      if (!held) return;
      const { events, timer } = held;
      clearTimeout(timer);
      held = null;
      for (const event of events) {
        const replay = new KeyboardEvent("keydown", {
          key: event.key,
          code: event.code,
          location: event.location,
          shiftKey: event.shiftKey,
          bubbles: true,
          cancelable: true,
          composed: true,
        });
        replayed.add(replay);
        const origin = event.target instanceof Node && event.target.isConnected ? event.target : document.body;
        origin.dispatchEvent(replay);
      }
    };
    /** Returns true when the keystroke was taken by the type-ahead. */
    const typeahead = (e: KeyboardEvent): boolean => {
      if (replayed.has(e) || e.key === "Shift" || e.key === "CapsLock") return false;
      if (held) {
        if (!continuesTypeahead(e)) {
          // Escape, an arrow, a command: the held keys were shortcuts.
          replayHeld();
          return false;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        const keys = [...held.events.map((event) => event.key), e.key];
        // `g` then one key is a navigation chord: it is text only once a
        // third key follows within the window.
        if (keys.length === 2 && eventKey(held.events[0]) === CHORD_PREFIX) {
          clearTimeout(held.timer);
          held.events.push(e);
          held.timer = setTimeout(replayHeld, TYPEAHEAD_WINDOW_MS);
          return true;
        }
        const { target, timer } = held;
        clearTimeout(timer);
        held = null;
        target.type(keys.join(""));
        return true;
      }
      if (!startsTypeahead(e) || armedRef.current || isTypingTarget(e.target) || isDialogOpen()) return false;
      const target = typeaheadTargetFor(e.target);
      if (!target) return false;
      e.preventDefault();
      e.stopImmediatePropagation();
      held = { events: [e], target, timer: setTimeout(replayHeld, TYPEAHEAD_WINDOW_MS) };
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (typeahead(e)) return;
      const navigation = navigationShortcut(e);
      if (navigation) {
        // They work from a field and from a composer (MIN-1330). A rich text
        // document keeps its arrow chords, which select lines and paragraphs;
        // the numbered tab switches still answer there.
        if (hasVisibleBlockingDialog() ||
            (navigation.kind !== "tab-index" && isRichTextTarget(e.target))) return;
        const handled = navigation.kind === "sidebar-step"
          ? activateSidebarOption(navigation.direction)
          : activateShortcutTab(tabSessionRef.current, navigation);
        if (handled) {
          e.preventDefault();
          e.stopImmediatePropagation();
          disarm();
        }
        return;
      }
      if (matchesModShiftCombo(e, "k")) {
        // Always consume the shortcut, even when an existing dialog means that
        // the notebook should stay closed. It opens from any text field.
        e.preventDefault();
        e.stopImmediatePropagation();
        if (hasVisibleBlockingDialog()) return;
        openScratchpadRef.current("shortcut");
        disarm();
        return;
      }
      // ⌘B hides or shows the navigation column (MIN-546 review). Allowed
      // while typing — a letter in a filter field is not ⌘B — but never
      // under a dialog, which owns the screen. In a rich text editor ⌘B is
      // bold, so the keystroke is left to the editor.
      if (matchesModCombo(e, "b") && !isRichTextTarget(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (isDialogOpen()) return;
        toggleSidebarRef.current();
        disarm();
        return;
      }
      // ⌘, opens the account settings — the standard macOS “preferences” gesture.
      // Same policy as ⌘B: allowed while typing, refused under a dialog.
      if (matchesModCombo(e, ",")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (isDialogOpen()) return;
        routerRef.current.push("/settings");
        disarm();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Second key of an armed chord: always consume it so it never reaches the
      // per-card field shortcuts, then route (if it maps to a destination).
      if (armedRef.current) {
        e.preventDefault();
        e.stopImmediatePropagation();
        runChord(eventKey(e));
        disarm();
        return;
      }

      // `?` (Shift+/ on most layouts) opens the shortcuts cheat sheet.
      if (e.key === "?") {
        if (isTypingTarget(e.target) || isDialogOpen()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        trackEvent("cheatsheet_opened", {});
        setCheatsheetOpen(true);
        return;
      }

      if (e.shiftKey) return;
      if (isTypingTarget(e.target) || isDialogOpen()) return;
      if (eventKey(e) !== CHORD_PREFIX) return;

      // Arm the chord.
      e.preventDefault();
      e.stopImmediatePropagation();
      armedRef.current = true;
      chordEventRef.current = CHORD_PREFIX;
      setChordPrefix(CHORD_PREFIX);
      timer = setTimeout(disarm, CHORD_TIMEOUT_MS);
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      if (held) clearTimeout(held.timer);
      held = null;
      disarm();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ChordEventContext.Provider value={chordEventRef}>
      <ChordContext.Provider value={chordPrefix}>
        <CheatsheetContext.Provider value={cheatsheetValue}>
          {children}
        </CheatsheetContext.Provider>
      </ChordContext.Provider>
    </ChordEventContext.Provider>
  );
}
