"use client";

import { createContext, useCallback, useContext, useEffect, useRef, type RefObject } from "react";
import { isTypingTarget } from "@/lib/keyboard/keyboard-context";
import type { ChatInputHandle } from "./chat-input";

/**
 * The composer an assistant shell types into when its Code mode shows
 * (MIN-1132). Numo's composer belongs to the shell; a code conversation's is
 * rendered by the pane the host passes, deeper down. That composer registers
 * here, and the shell's type-ahead (lib/keyboard/typeahead.ts) sends a burst
 * typed anywhere in the shell to it, as it does to Numo's.
 */
export type ShellComposerRegistry = (composer: RefObject<ChatInputHandle | null>) => () => void;

export const ShellComposerSlotContext = createContext<ShellComposerRegistry | null>(null);

/** Offers `composer` to the shell around, while `enabled`: it is the one that writes. */
export function useShellComposerSlot(composer: RefObject<ChatInputHandle | null>, enabled = true): void {
  const register = useContext(ShellComposerSlotContext);
  useEffect(() => {
    if (!register || !enabled) return;
    return register(composer);
  }, [register, composer, enabled]);
}

/**
 * Puts the caret in `composer` once, when it first shows, for a surface opened
 * to write in it (Custom on a pull request, ⇧@ on an issue card). The composer
 * mounts after the surface, once the computer's agents are read: each render
 * looks for it until it is there. A field the person moved to meanwhile keeps
 * the focus.
 */
export function useComposerFocusOnOpen(composer: RefObject<ChatInputHandle | null>, wanted: boolean): void {
  const waiting = useRef(wanted);
  useEffect(() => {
    if (!waiting.current || !composer.current) return;
    waiting.current = false;
    if (!isTypingTarget(document.activeElement)) composer.current.focus();
  });
}

/**
 * The shell's side: `register` for the pane's composers, and `shown()`, the
 * composer a burst goes to — Numo's in Chat, else the latest code composer
 * mounted that is still there (none while a question or a reader's view
 * takes its place).
 */
export function useShellComposers(numo: RefObject<ChatInputHandle | null>, codeActive: boolean): {
  register: ShellComposerRegistry;
  shown: () => ChatInputHandle | null;
} {
  const codeComposers = useRef<RefObject<ChatInputHandle | null>[]>([]);
  const register = useCallback<ShellComposerRegistry>((composer) => {
    codeComposers.current.push(composer);
    return () => {
      codeComposers.current = codeComposers.current.filter((entry) => entry !== composer);
    };
  }, []);
  const shown = () => {
    if (!codeActive) return numo.current;
    for (let index = codeComposers.current.length - 1; index >= 0; index -= 1) {
      const composer = codeComposers.current[index].current;
      if (composer) return composer;
    }
    return null;
  };
  return { register, shown };
}
