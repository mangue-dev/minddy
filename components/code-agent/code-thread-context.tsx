"use client";

import { createContext, useContext } from "react";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeImage } from "@/lib/code-agent/events";
import type { CodeBackgroundCommand } from "@/lib/code-agent/background-commands";
import type { CodeTestRun } from "@/lib/code-agent/test-runs";
import type { CodeSubagentView } from "@/lib/code-agent/to-assistant-messages";
import type { ToolCallResult } from "@/lib/tool-call-view";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import type { MinddyNames } from "./minddy-call-label";

/**
 * What every line of a code agent thread reads (MIN-1132): each call's
 * outcome and the sub-agent a call started. Sub-agents nest, so their own
 * lines read the same context.
 */
export interface CodeThread {
  /** The CLI that runs the conversation, and its sub-agents. */
  cli: CodeAgentCli;
  results: ReadonlyMap<string, ToolCallResult>;
  /** The sub-agent each call started, by call id. */
  subagents: ReadonlyMap<string, CodeSubagentView>;
  /** The commands that run tests, by the call that started each. */
  tests: ReadonlyMap<string, CodeTestRun>;
  /** The commands left in the background, by the call that started each. */
  commands: ReadonlyMap<string, CodeBackgroundCommand>;
  /** Stops one of them, by call id; false when it could not. Null when the viewer or the CLI cannot. */
  stopCommand: ((callId: string) => Promise<boolean>) | null;
  /** The commands run on this computer, where the address of a local server answers. */
  runsHere: boolean;
  /** The name of the computer of the person that runs them, when it is another one. */
  deviceName: string | null;
  /** The app reads the page of each local server: one without a page yet will say. */
  serverPages: boolean;
  /** Shows the conversation of the sub-agent a call started, by call id. */
  openSubagent: (callId: string) => void;
  /**
   * The images each call read, by call id (MIN-1203), kept beside the
   * results: a result is what the tool answered, which its line reads.
   */
  images: ReadonlyMap<string, { images: readonly CodeImage[]; more: number }>;
  /** The conversation itself, for the result a workflow ends it with (MIN-1284). */
  conversation: {
    sessionId: string;
    projectId: string | null;
    /** The routine whose run it is. */
    routineId: string | null;
    /** What the person asked of the workflow, in their words. */
    request: string;
    /** Opens a new conversation with a workflow attached on this surface; null where it has none. */
    startWorkflow: ((use: WorkflowUse, projectId: string | null) => void) | null;
  };
  /** The names of the minddy records the calls met, by id. */
  minddyNames: MinddyNames;
}

const CodeThreadContext = createContext<CodeThread | null>(null);
export const CodeThreadProvider = CodeThreadContext.Provider;

export function useCodeThread(): CodeThread {
  const thread = useContext(CodeThreadContext);
  if (!thread) throw new Error("useCodeThread must be used inside a code agent thread");
  return thread;
}
