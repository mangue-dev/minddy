"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { BotIcon } from "@hugeicons/core-free-icons";
import type { ComponentType } from "react";
import AntigravityColor from "@lobehub/icons/es/Antigravity/components/Color";
import ClaudeColor from "@lobehub/icons/es/Claude/components/Color";
import ClaudeCodeColor from "@lobehub/icons/es/ClaudeCode/components/Color";
import Codex from "@lobehub/icons/es/Codex/components/Mono";
import Cursor from "@lobehub/icons/es/Cursor/components/Mono";
import GeminiColor from "@lobehub/icons/es/Gemini/components/Color";
import GithubCopilot from "@lobehub/icons/es/GithubCopilot/components/Mono";
import KimiColor from "@lobehub/icons/es/Kimi/components/Color";
import OpenCode from "@lobehub/icons/es/OpenCode/components/Mono";
import Windsurf from "@lobehub/icons/es/Windsurf/components/Mono";
import { cn } from "@/lib/utils";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { McpAgentId } from "@/lib/mcp-agents";

type AgentLogoComponent = ComponentType<
  Omit<React.ComponentProps<typeof HugeiconsIcon>, "icon"> & {
    size?: number | string;
  }
>;

const AGENT_LOGOS: Partial<Record<McpAgentId | CodeAgentCli, AgentLogoComponent>> = {
  claude: ClaudeCodeColor,
  "claude-desktop": ClaudeColor,
  antigravity: AntigravityColor,
  codex: Codex,
  copilot: GithubCopilot,
  kimi: KimiColor,
  cursor: Cursor,
  gemini: GeminiColor,
  // Monochrome mark (currentColor), like Windsurf.
  opencode: OpenCode,
  windsurf: Windsurf,
};

const VSCODE_LOGO = "/agents/vscode.svg";

/**
 * Brand mark for an MCP client or a code agent. The packaged icon set keeps third-party marks
 * identifiable without relying on mutable public asset URLs.
 */
export function McpAgentLogo({
  agent,
  size = 16,
  className,
}: {
  agent: McpAgentId | string | null | undefined;
  size?: number;
  className?: string;
}) {
  if (agent === "vscode") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        aria-hidden
        alt=""
        src={VSCODE_LOGO}
        className={cn("shrink-0 object-contain", className)}
        style={{ width: size, height: size }}
      />
    );
  }

  const Logo = agent ? AGENT_LOGOS[agent as McpAgentId | CodeAgentCli] : undefined;
  if (Logo) {
    return (
      // `pointer-events-none`: the packaged SVG carries a `<title>` ("Claude
      // Code"), which the browser shows as a raw tooltip over the control
      // the logo decorates.
      <Logo
        aria-hidden
        focusable="false"
        size={size}
        className={cn("pointer-events-none shrink-0", className)}
      />
    );
  }
  return (
    <HugeiconsIcon icon={BotIcon} aria-hidden className={cn("shrink-0", className)} style={{ width: size, height: size }} />
  );
}
