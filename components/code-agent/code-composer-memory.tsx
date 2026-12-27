"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { CodeComposerMemory } from "@/lib/code-agent/composer-memory";
import type { WorkflowUse } from "@/lib/workflow-prompt";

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

/**
 * Whether the new conversation of the composer `key` was asked to start
 * without its project's folder (MIN-1308), and what asks for it. The choice
 * holds for that project alone, and until the conversation starts.
 */
export function useWithoutFolderChoice(key: string | null, projectId: string | null, initially = false):
[boolean, (withoutFolder: boolean) => void] {
  const memory = useCodeComposerMemory();
  const [chosenFor, setChosenFor] = useState(
    () => (key === null ? undefined : memory?.withoutFolder.get(key)) ?? (initially ? projectId : null));
  const choose = useCallback((withoutFolder: boolean) => {
    if (key !== null) {
      if (withoutFolder && projectId !== null) memory?.withoutFolder.set(key, projectId);
      else memory?.withoutFolder.delete(key);
    }
    setChosenFor(withoutFolder ? projectId : null);
  }, [memory, key, projectId]);
  return [chosenFor !== null && chosenFor === projectId, choose];
}

/**
 * The workflow attached to the message of the composer `key`, and what
 * attaches another or none (MIN-1284). `initially` comes with a prepared
 * message, until the person changes it.
 */
export function useAttachedWorkflow(key: string | null, initially: WorkflowUse | null = null): [WorkflowUse | null, (use: WorkflowUse | null) => void] {
  const memory = useCodeComposerMemory();
  const [attached, setAttached] = useState<WorkflowUse | null>(
    () => (key === null ? undefined : memory?.workflows.get(key)) ?? initially);
  const attach = useCallback((use: WorkflowUse | null) => {
    if (key !== null) {
      if (use) memory?.workflows.set(key, use);
      else memory?.workflows.delete(key);
    }
    setAttached(use);
  }, [memory, key]);
  return [attached, attach];
}

const NONE_IGNORED: ReadonlySet<string> = new Set();

/** The context pills turned off in the composer `key`, and what turns one off or on again. */
export function useIgnoredCodeContext(key: string | null): [ReadonlySet<string>, (pill: string) => void] {
  const memory = useCodeComposerMemory();
  const [ignored, setIgnored] = useState(() => (key === null ? undefined : memory?.ignoredContext.get(key)) ?? NONE_IGNORED);
  const toggle = useCallback((pill: string) => {
    const next = new Set(ignored);
    if (!next.delete(pill)) next.add(pill);
    if (key !== null) memory?.ignoredContext.set(key, next);
    setIgnored(next);
  }, [memory, key, ignored]);
  return [ignored, toggle];
}
