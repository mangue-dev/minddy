"use client";

import { useTranslations } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { useAccountPreference } from "@/components/settings/use-account-preference";
import { connectedAgents } from "@/lib/oauth-grants-api";
import { useOAuthGrantsQuery } from "@/lib/use-oauth-grants-query";
import {
  AGENT_TARGETS,
  connectedAgentTargets,
  PROMPT_SEND_AGENT_META_KEY,
  PROMPT_SEND_META_KEY,
  resolvePromptSend,
  resolvePromptSendAgent,
  type AgentTarget,
} from "@/lib/prompt-delivery";

/**
 * Account → Code: where minddy's prompts go (MIN-951). Opening them in an
 * agent's app needs an agent connected to the MCP that has such an app; it
 * concerns every surface that offers a prompt, not issues alone.
 */
export function AccountPromptDeliverySection() {
  const ta = useTranslations("Account");
  const { grants, loading: grantsLoading } = useOAuthGrantsQuery();
  const agentTargets = connectedAgentTargets(connectedAgents(grants));
  const [promptSend, setPromptSend, ready] = useAccountPreference(PROMPT_SEND_META_KEY, resolvePromptSend);
  const [promptSendAgent, setPromptSendAgent] = useAccountPreference<AgentTarget | null>(
    PROMPT_SEND_AGENT_META_KEY,
    resolvePromptSendAgent,
  );
  const canSendPrompts = agentTargets.length > 0;
  // A revoked choice falls back to the first connected app, as delivery does.
  const sendAgent = promptSendAgent && agentTargets.includes(promptSendAgent)
    ? promptSendAgent
    : agentTargets[0];

  return (
    <SettingsGroup title={ta("codingAgentSectionTitle")}>
      <SettingsRow
        htmlFor="account-prompt-send"
        label={ta("promptSendLabel")}
        hint={ta(canSendPrompts || grantsLoading ? "promptSendDesc" : "promptSendUnavailable")}
        control={
          <Switch
            id="account-prompt-send"
            checked={promptSend && canSendPrompts}
            onCheckedChange={(v) => void setPromptSend(v)}
            disabled={!ready || !canSendPrompts}
          />
        }
      />

      {promptSend && sendAgent && (
        <SettingsRow
          htmlFor="account-prompt-send-agent"
          label={ta("promptSendAgentLabel")}
          control={
            <Select
              value={sendAgent}
              onValueChange={(v) => void setPromptSendAgent(v as AgentTarget)}
              disabled={!ready}
            >
              <SelectTrigger id="account-prompt-send-agent" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {agentTargets.map((target) => (
                  <SelectItem key={target} value={target}>
                    <span className="flex items-center gap-2">
                      <McpAgentLogo agent={AGENT_TARGETS[target].logo} className="size-4" />
                      {AGENT_TARGETS[target].label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
      )}
    </SettingsGroup>
  );
}
