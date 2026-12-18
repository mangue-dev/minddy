"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, CheckmarkCircle02Icon, Copy01Icon, McpServerIcon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { writeClipboardText } from "@/lib/clipboard";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { MCP_AGENTS, mcpAgentSetup, mcpEndpoint, type McpAgent } from "@/lib/mcp-agents";
import { isLoopbackOrigin } from "@/lib/local-owner-admin";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";
import { connectedAgents } from "@/lib/oauth-grants-api";
import { useOAuthGrantsQuery } from "@/lib/use-oauth-grants-query";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { useAnalytics } from "@/lib/use-analytics";

type StepId = "install" | "authorize";

/**
 * Where agents reach this instance, and whether it only answers on this
 * computer (MIN-859). `endpoint` is read when a gesture needs it: `window`
 * only exists on the client.
 */
function useMcpTarget() {
  const appUrl = useOptionalRuntimeConfig()?.appUrl;
  const loopback = isLoopbackOrigin(appUrl);
  const endpoint = useCallback(() => mcpEndpoint(window.location.origin, appUrl, loopback), [appUrl, loopback]);
  return { loopback, endpoint };
}

/**
 * Select an agent, then walk through its connection in a wizard: install
 * minddy in the agent, then approve the agent's sign-in. The second step
 * watches the account's OAuth grants and says when the agent arrived.
 */
export function McpConnectPanel({
  className,
  layout = "list",
  source = "settings",
  onSelect,
  onConnected,
}: {
  className?: string;
  /** Where the panel is offered, for analytics: the onboarding tour or the settings. */
  source?: "onboarding" | "settings";
  /**
   * `cards`: square cards in two columns, logo in the middle and name under
   * it, for the phone's getting-started sheet. `list`: compact rows, for the
   * settings page.
   */
  layout?: "list" | "cards";
  /** Called when an agent is selected. */
  onSelect?: (agent: McpAgent) => void;
  /** The wizard finished. */
  onConnected?: () => void;
}) {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const [agent, setAgent] = useState<McpAgent | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const cards = layout === "cards";
  const { track } = useAnalytics();
  const target = useMcpTarget();

  /** Which agent people pick, and from where: tells whose setup to document first. */
  const trackPick = (client: string) => {
    track("mcp_connect_opened", { source });
    if (source === "onboarding") track("onboarding_mcp_agent_selected", { agent: client });
  };

  const select = (next: McpAgent) => {
    trackPick(next.id);
    onSelect?.(next);
    setAgent(next);
    setStepIndex(0);
  };

  // Any other MCP client: no setup of its own to show, only a prompt that
  // names the server and how it signs in.
  const copyGenericPrompt = async () => {
    trackPick("other");
    if (!(await writeClipboardText(t("agentPromptGeneric", { url: target.endpoint() })))) {
      toast.error(tc("copyFailed"));
      return;
    }
    track("mcp_install_copied", { client: "other", method: "prompt" });
    toast.success(t("agentPromptGenericCopied"));
  };

  const itemClass = cards
    ? "flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-background p-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/8 focus-visible:border-ring focus-visible:outline-none"
    : "flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/8 focus-visible:border-ring focus-visible:outline-none";
  const logoClass = cards ? "size-9" : "size-4";

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div
        className={cn("grid grid-cols-2 gap-2", !cards && "sm:grid-cols-3")}
        role="group"
        aria-label={t("mcpAgentPicker")}
      >
        {MCP_AGENTS.map((item) => (
          <button key={item.id} type="button" onClick={() => select(item)} className={itemClass}>
            <McpAgentLogo agent={item.id} size={cards ? 36 : 16} className={logoClass} />
            <span className={cn("min-w-0 truncate", cards && "max-w-full text-center")}>{item.label}</span>
          </button>
        ))}
        <button type="button" onClick={() => void copyGenericPrompt()} className={itemClass}>
          <HugeiconsIcon icon={McpServerIcon} className={cn(logoClass, "text-muted-foreground")} aria-hidden />
          <span className={cn("min-w-0 truncate", cards && "max-w-full text-center")}>{t("mcpOtherAgent")}</span>
        </button>
      </div>
      {target.loopback && (
        <p className="text-sm text-muted-foreground">{t("mcpLocalInstanceNote")}</p>
      )}

      {agent && (
        <McpAgentWizard
          agent={agent}
          stepIndex={stepIndex}
          onStepIndexChange={setStepIndex}
          onClose={() => setAgent(null)}
          onConnected={() => {
            setAgent(null);
            onConnected?.();
          }}
        />
      )}
    </div>
  );
}

function McpAgentWizard({
  agent,
  stepIndex,
  onStepIndexChange,
  onClose,
  onConnected,
}: {
  agent: McpAgent;
  stepIndex: number;
  onStepIndexChange: (index: number) => void;
  onClose: () => void;
  onConnected: () => void;
}) {
  const t = useTranslations("Account");
  const waiting = stepIndex === 1;
  // Polled only on the waiting step: the consent happens in a browser page
  // the agent opens, and nothing tells this tab when it completes.
  const { grants } = useOAuthGrantsQuery({ refetchInterval: waiting ? 3000 : false });
  const connected = connectedAgents(grants).includes(agent.id);

  const steps: WizardStep<StepId>[] = [
    {
      id: "install",
      title: t("mcpInstallTitle", { name: agent.label }),
      subtitle: t("mcpInstallPromptHint", { name: agent.label }),
      content: <McpAgentInstall agent={agent} />,
    },
    {
      id: "authorize",
      title: connected
        ? t("mcpConnectedTitle", { name: agent.label })
        : t("mcpAuthorizeTitle"),
      subtitle: connected
        ? t("mcpConnectedDesc", { name: agent.label })
        : t("mcpDialogDesc", { name: agent.label }),
      // "It's connected" only once a grant proves it; before that, closing
      // is just leaving the sign-in for later.
      submitLabel: connected ? t("mcpDialogDone") : t("mcpWizardDone"),
      content: connected ? (
        <div className="flex min-w-0 flex-col gap-4">
          <p className="flex items-center gap-2 text-sm" role="status">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              className="size-5 shrink-0 text-success"
              aria-hidden
            />
            {t("mcpConnectedStatus", { name: agent.label })}
          </p>
          {/* The next step, offered once the agent is in (MIN-1101): the
              getting-started tour introduces it here. */}
          <div className="flex min-w-0 flex-col gap-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{t("agentSetupNext", { name: agent.label })}</p>
            <AgentSetupPromptButton className="self-start" />
          </div>
        </div>
      ) : (
        <p className="text-shimmer text-sm text-muted-foreground" role="status">
          {t("mcpWaitingStatus", { name: agent.label })}
        </p>
      ),
    },
  ];

  return (
    <WizardDialog
      open
      onOpenChange={(open) => !open && onClose()}
      label={t("mcpDialogTitle", { name: agent.label })}
      steps={steps}
      stepIndex={stepIndex}
      onStepIndexChange={onStepIndexChange}
      onSubmit={(step) => {
        if (step === "install") onStepIndexChange(1);
        else onConnected();
      }}
    />
  );
}

/** The artifact of an agent and the gesture that goes with it: a command to paste, a
 config block, the server URL, or a one-click installation link. */
function McpAgentInstall({ agent }: { agent: McpAgent }) {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const { track } = useAnalytics();
  const target = useMcpTarget();
  const { kind, hint, build } = mcpAgentSetup(agent, target.loopback);

  // window only exists on the client; rendered after mount to avoid any mismatch.
  const [endpoint, setEndpoint] = useState<string | null>(null);
  useEffect(() => setEndpoint(target.endpoint()), [target.endpoint]);
  if (!endpoint) return null;

  const setup = build(endpoint);

  // The quickest way: the agent installs minddy itself from a prompt that
  // carries the same setup as the manual instructions below.
  const copyPrompt = async () => {
    if (!(await writeClipboardText(t("agentPrompt", { name: agent.label, setup })))) {
      toast.error(tc("copyFailed"));
      return;
    }
    track("mcp_install_copied", { client: agent.id, method: "prompt" });
    toast.success(t("agentPromptCopied", { name: agent.label }));
  };

  const act = async () => {
    if (!(await writeClipboardText(setup))) {
      toast.error(tc("copyFailed"));
      return;
    }
    track("mcp_install_copied", { client: agent.id, method: kind });
    toast.success(
      kind === "config"
        ? t("configCopied")
        : kind === "url"
          ? t("urlCopied")
          : t("commandCopied")
    );
  };

  const actionLabel =
    kind === "config"
      ? t("copyInstallConfig")
      : kind === "url"
        ? t("copyServerUrl")
        : t("copyInstallCommand");

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Button type="button" className="h-11 w-full rounded-full" onClick={() => void copyPrompt()}>
        <HugeiconsIcon icon={Copy01Icon} />
        {t("copyAgentPrompt")}
      </Button>
      <Collapsible className="min-w-0">
        <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 rounded-lg py-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          {t("manualSetup")}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex min-w-0 flex-col gap-3 pt-1">
          <p className="text-sm text-muted-foreground">{t(hint)}</p>
          {/* `w-full min-w-0`: without them, `whitespace-pre` imposes on the
              block its min-content width, that of the whole command on one
              line, and the dialog grows instead of letting it scroll. */}
          <code className="max-h-48 w-full min-w-0 overflow-auto whitespace-pre rounded-lg border border-border bg-muted/40 px-3 py-2.5 font-mono text-xs">
            {setup}
          </code>
          <Button type="button" variant="outline" className="self-start" onClick={() => void act()}>
            <HugeiconsIcon icon={Copy01Icon} />
            {actionLabel}
          </Button>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/**
 * Copies the prompt that makes minddy the shared memory of an agent's
 * projects (MIN-1101). The prompt is the same for every agent: it adds the
 * MCP server when the agent lacks it, then sends it to
 * `minddy_get_setup_guide`, which carries the procedure and the instructions
 * the agent saves.
 */
export function AgentSetupPromptButton({ className }: { className?: string }) {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const target = useMcpTarget();

  const copy = async () => {
    const prompt = t("agentSetupPrompt", { url: target.endpoint() });
    if (!(await writeClipboardText(prompt))) {
      toast.error(tc("copyFailed"));
      return;
    }
    toast.success(t("agentSetupPromptCopied"));
  };

  return (
    <Button type="button" variant="outline" className={className} onClick={() => void copy()}>
      <HugeiconsIcon icon={Copy01Icon} />
      {t("copyAgentSetupPrompt")}
    </Button>
  );
}
