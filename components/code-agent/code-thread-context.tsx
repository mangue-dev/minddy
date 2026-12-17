"use client";

import { createContext, useContext } from "react";
import type { CodeSubagentView } from "@/lib/code-agent/to-assistant-messages";
import type { ToolCallResult } from "@/lib/tool-call-view";

/**
 * What every line of a code agent thread reads (MIN-1132): each call's
 * outcome, the sub-agent a call started and when it ran. Sub-agents nest, so
 * their own lines read the same context.
 */
export interface CodeThread {
  results: ReadonlyMap<string, ToolCallResult>;
  /** The sub-agent each call started, by call id. */
  subagents: ReadonlyMap<string, CodeSubagentView>;
  /** When each sub-agent started and ended, by sub-agent id. */
  subagentTimes: ReadonlyMap<string, { startedAt: string; endedAt: string | null }>;
}

const CodeThreadContext = createContext<CodeThread | null>(null);
export const CodeThreadProvider = CodeThreadContext.Provider;

export function useCodeThread(): CodeThread {
  const thread = useContext(CodeThreadContext);
  if (!thread) throw new Error("useCodeThread must be used inside a code agent thread");
  return thread;
}
