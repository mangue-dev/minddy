"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AgentOrbState } from "@/components/agent-orb";
import type { AppIcon } from "@/components/icon";
import type { ToolCallItem, ToolCallLabelResolver } from "@/lib/tool-call-view";

/**
 * How a thread shows tools that are not Numo's. The code agent's chat
 * (MIN-1132) renders its CLI's calls with Numo's tool lines; this context
 * gives those lines a readable label, an icon and, for some calls, more than
 * one line. Outside such a thread it is absent and every line reads as
 * Numo's.
 */
export interface ToolCallPresenter extends ToolCallLabelResolver {
  icon?(item: ToolCallItem): AppIcon | null;
  /** Drawn in place of the icon, such as the logo of the service an MCP call reached. */
  figure?(item: ToolCallItem): ReactNode | null;
  /** The orb of a running call: `undefined` lets its family choose, `null` keeps the call's icon. */
  orb?(item: ToolCallItem): AgentOrbState | null | undefined;
  /** Content folded under the call's line, such as a command's output. */
  details?(item: ToolCallItem): ReactNode | null;
  /** Drawn at the end of the call's line, such as previews of the images it read. */
  trailing?(item: ToolCallItem): ReactNode | null;
  /** Drawn at the end of the line that sums up several calls, such as the images they read together. */
  groupTrailing?(items: ToolCallItem[]): ReactNode | null;
  /** Draws the call in place of its line, such as the row that opens a sub-agent. */
  render?(item: ToolCallItem): ReactNode | null;
}

const ToolCallPresenterContext = createContext<ToolCallPresenter | null>(null);

export const ToolCallPresenterProvider = ToolCallPresenterContext.Provider;

export function useToolCallPresenter(): ToolCallPresenter | null {
  return useContext(ToolCallPresenterContext);
}
