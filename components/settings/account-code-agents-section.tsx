"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { MetaList } from "@/components/ui/meta-list";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { useCodeClis } from "@/lib/code-agent/use-code-desktop";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Account → Code, in the desktop app only (MIN-1132): the coding CLIs on this
 * computer that the code agent runs, and their sign-in. Signing in happens in
 * the CLI's own flow, in a terminal; minddy sees no credential. OpenCode has
 * no account of its own: its command adds a model provider, and it works
 * without one (free models, a local server), so it never reads as signed out;
 * a stored provider reads as signed in.
 */
export function AccountCodeAgentsSection() {
  const t = useTranslations("Account");
  const { bridge, statuses, checking, refresh } = useCodeClis();
  const [signingIn, setSigningIn] = useState<CodeAgentCli | null>(null);

  if (!bridge) return null;

  const signIn = async (cli: CodeAgentCli) => {
    setSigningIn(cli);
    try {
      const result = await bridge.login(cli);
      if (!result) return;
      if (result.opened) toast.info(t(cli === "opencode" ? "codeAgentProviderOpened" : "codeAgentSignInOpened"));
      else toast.info(t("codeAgentSignInCommand", { command: result.command }), { duration: 15_000 });
    } finally {
      setSigningIn(null);
    }
  };

  const describe = (status: CodeCliStatus) => {
    if (!status.installed) return t("codeAgentNotInstalled");
    return (
      <MetaList
        items={[
          status.version && t("codeAgentVersion", { version: status.version }),
          status.signedIn === true && t("codeAgentSignedIn"),
          status.cli !== "opencode" && status.signedIn === false && t("codeAgentSignedOut"),
        ]}
      />
    );
  };

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountCodeAgents}
      title={t("codeAgentsTitle")}
      help={t("codeAgentsHelp")}
      action={
        <Button type="button" variant="ghost" size="sm" disabled={checking} onClick={() => void refresh()}>
          {t(checking ? "codeAgentsChecking" : "codeAgentsRefresh")}
        </Button>
      }
    >
      {(statuses ?? []).map((status) => (
        <SettingsRow
          key={status.cli}
          label={
            <span className="flex items-center gap-2">
              <McpAgentLogo agent={status.cli} size={16} />
              {CODE_AGENT_CLI_LABELS[status.cli]}
            </span>
          }
          hint={describe(status)}
          control={
            status.installed && (status.cli === "opencode" || status.signedIn !== true) ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={signingIn !== null}
                onClick={() => void signIn(status.cli)}
              >
                {t(status.cli === "opencode" ? "codeAgentAddProvider" : "codeAgentSignIn")}
              </Button>
            ) : undefined
          }
        />
      ))}
    </SettingsGroup>
  );
}
