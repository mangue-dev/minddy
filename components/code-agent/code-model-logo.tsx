import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { ProviderLogo } from "@/components/model-logo";
import type { CodeAgentCli } from "@/lib/code-agent/capabilities";

/** A model's logo: its provider's (OpenCode), else the CLI's. */
export function CodeModelLogo({ cli, provider, size = 14 }: { cli: CodeAgentCli; provider: string | null | undefined; size?: number }) {
  return provider
    ? <ProviderLogo provider={provider} size={size} />
    : <McpAgentLogo agent={cli === "claude" ? "claude-desktop" : cli} size={size} />;
}
