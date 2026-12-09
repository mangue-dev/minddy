"use client";

import {useTranslations} from "next-intl";

import {SettingsGroup} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {AccountMcpClients} from "./account-mcp-clients";
import {AgentSetupPromptButton, McpConnectPanel} from "@/components/settings/mcp-connect-panel";

/** Inbound connections let external assistants use Minddy. */
export function AccountMcpSection() {
  const t = useTranslations("Account");

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountMcp}
      title={t("mcpSectionTitle")}
      variant="block"
    >
      <McpConnectPanel />
    </SettingsGroup>
  );
}

/**
 * The setup that has a connected agent read and update the projects' pages
 * and issues as it works (MIN-1101), offered again here for every agent the
 * person adds after the getting-started tour.
 */
export function AccountAgentSetupSection() {
  const t = useTranslations("Account");

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountAgentSetup}
      title={t("agentSetupTitle")}
      variant="block"
    >
      <div className="flex min-w-0 flex-col gap-3">
        <p className="text-sm text-muted-foreground">{t("agentSetupDesc")}</p>
        <AgentSetupPromptButton className="self-start" />
      </div>
    </SettingsGroup>
  );
}

/** Personal outbound connections let Numo use other services. */
export function AccountMcpClientsSection() {
  return <AccountMcpClients />;
}
