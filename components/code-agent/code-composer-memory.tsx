"use client";

import { createContext, useCallback, useContext } from "react";
import type { CodeComposerMemory } from "@/lib/code-agent/composer-memory";

const CodeComposerMemoryContext = createContext<CodeComposerMemory | null>(null);

export const CodeComposerMemoryProvider = CodeComposerMemoryContext.Provider;

/** The memory of the surface around, or null where nothing is kept (an issue's Code tab). */
export function useCodeComposerMemory(): CodeComposerMemory | null {
  return useContext(CodeComposerMemoryContext);
}

/**
 * The `ChatInput` props that keep the draft of the composer `key`, and the
 * text it opens with: the kept draft wins over `initialValue` once the person
 * has written in it, even to empty it.
 *
 * `draftHtml` is read from the memory at each render without causing one:
 * the composer ignores a value it published itself, so it only writes the
 * kept draft back when it mounts.
 */
export function useKeptCodeDraft(key: string | null, initialValue?: string): {
  initialValue?: string;
  draftHtml?: string;
  onDraftHtmlChange?: (html: string) => void;
} {
  const memory = useCodeComposerMemory();
  // Stable: the composer's callbacks and effects depend on it.
  const onDraftHtmlChange = useCallback((html: string) => {
    if (key !== null) memory?.drafts.set(key, html);
  }, [memory, key]);
  if (!memory || key === null) return { initialValue };
  const kept = memory.drafts.get(key);
  return {
    initialValue: kept === undefined ? initialValue : undefined,
    draftHtml: kept,
    onDraftHtmlChange,
  };
}
