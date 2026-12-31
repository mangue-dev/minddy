"use client";

import type { SyntheticEvent } from "react";
import { useTranslations } from "next-intl";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { useMentionHoverAvailable } from "@/components/mention-hover";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { MetaList } from "@/components/ui/meta-list";
import { COARSE_HIT_AREA } from "@/components/ui/touch-target";
import { UserAvatar } from "@/components/user-avatar";
import { useOptionalAssistantPanelActions } from "@/lib/assistant-panel-context";
import { useAuthOptional } from "@/lib/auth-context";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { codeModelFullName } from "@/lib/code-agent/model-options";
import type { RunningCodeAgent } from "@/lib/code-agent/running-agents";
import type { CodeTurnKind } from "@/lib/code-agent/sessions";
import { useCodeCapabilities } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineCapabilities } from "@/lib/code-agent/use-code-machines";
import type { MessageKey } from "@/lib/i18n-keys";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";

const TURN_LABELS = {
  plan: "turnPlan",
  review: "turnReview",
  work: "turnWork",
} as const satisfies Record<CodeTurnKind, MessageKey<"CodeAgent">>;

const logoOf = (agent: RunningCodeAgent) => (agent.cli === "claude" ? "claude-desktop" : agent.cli);

/**
 * The code agent at work on an issue, on its board card (MIN-1216): who
 * started it when that is someone else, its CLI's logo, and what its turn was
 * asked to do, shimmering while it works. An agent that waits for an answer
 * keeps its label, still. With several agents, the pill shows a working one
 * first; its card lays them all out. A click opens the conversation of the
 * agent shown in the assistant.
 */
export function RunningAgentPill({ agents }: { agents: readonly RunningCodeAgent[] }) {
  const t = useTranslations("CodeAgent");
  const hoverable = useMentionHoverAvailable();
  const viewerId = useAuthOptional()?.user?.id ?? null;
  const assistant = useOptionalAssistantPanelActions();
  const shown = agents.find((agent) => agent.status === "running") ?? agents[0];
  if (!shown) return null;

  const sentence = (agent: RunningCodeAgent) =>
    t(agent.status === "waiting_input" ? "agentWaiting" : "agentWorking", { name: agent.owner.name });
  const working = shown.status === "running";
  // My own agent needs no portrait: its logo says enough.
  const startedByOther = shown.owner.id !== viewerId;

  // Outside the app (a shared board), there is no conversation to open.
  const openable = assistant !== null;
  const Pill = openable ? "button" : "span";
  // 24px high, the line's height: 3px around the 18px circles keeps them
  // concentric with the pill's ends.
  const pill = (
    <Pill
      {...(openable ? {
        type: "button" as const,
        // The board card must neither open nor start a drag.
        onPointerDown: (event: SyntheticEvent) => event.stopPropagation(),
        onClick: (event: SyntheticEvent) => {
          event.stopPropagation();
          assistant.open({ codeSessionId: shown.sessionId });
        },
      } : { role: "img" })}
      aria-label={agents.map(sentence).join(", ")}
      className={cn("flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-control pr-2.5 pl-[3px]",
        openable && "relative cursor-pointer outline-none transition-colors hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-ring",
        openable && COARSE_HIT_AREA)}
    >
      <span className="flex items-center">
        {startedByOther && (
          <UserAvatar seed={shown.owner.avatarSeed} alt="" className="size-[18px]" />
        )}
        {/* Over the portrait's edge, cut out of it by a ring in the pill's color. */}
        <span
          className={cn(
            "flex size-[18px] shrink-0 items-center justify-center rounded-full bg-background text-foreground",
            startedByOther && "-ml-1 ring-2 ring-control",
          )}
        >
          <McpAgentLogo agent={logoOf(shown)} size={12} />
        </span>
      </span>
      {/* The shimmer moves the gradient only: the text never shifts. */}
      <span
        className={cn(
          "whitespace-nowrap text-[0.6875rem] leading-none font-medium",
          working ? "text-shimmer" : "text-muted-foreground",
        )}
      >
        {t(TURN_LABELS[shown.turnKind ?? "work"])}
      </span>
    </Pill>
  );
  if (!hoverable) return pill;
  return (
    <HoverCard>
      <HoverCardTrigger asChild>{pill}</HoverCardTrigger>
      <HoverCardContent
        className="w-72 cursor-default p-0"
        // The card is portaled, but React bubbles its events to the pill's
        // ancestors: the board card must neither open nor start a drag.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <ul className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto">
          {agents.map((agent) => (
            <li key={agent.sessionId} className="p-3">
              <RunningAgentDetails agent={agent} />
            </li>
          ))}
        </ul>
      </HoverCardContent>
    </HoverCard>
  );
}

/** One agent of the card, laid out as an MCP agent's (components/agent-hover-card.tsx). */
function RunningAgentDetails({ agent }: { agent: RunningCodeAgent }) {
  const t = useTranslations("CodeAgent");
  const working = agent.status === "running";
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-control text-foreground">
          <McpAgentLogo agent={logoOf(agent)} size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{CODE_AGENT_CLI_LABELS[agent.cli]}</p>
          <RunningAgentSettings agent={agent} />
        </div>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-3 text-xs">
        <span className="flex min-w-0 items-center gap-1.5">
          <UserAvatar seed={agent.owner.avatarSeed} alt="" className="size-5 shrink-0" />
          <span className="min-w-0 truncate">{agent.owner.name}</span>
        </span>
        <span className={cn("shrink-0 font-medium", working ? "text-shimmer" : "text-muted-foreground")}>
          {t(working ? TURN_LABELS[agent.turnKind ?? "work"] : "statusWaiting")}
        </span>
      </div>
    </div>
  );
}

/** The model and reasoning of an agent. Mounted with the card: a board reads no machine before. */
function RunningAgentSettings({ agent }: { agent: RunningCodeAgent }) {
  const tAgent = useTranslations("Agent");
  // Which of the added agents it is, a running agent does not say: only the model it names is then known.
  const known = agent.cli === "acp" ? null : agent.cli;
  const ownCapabilities = useCodeCapabilities(known, null);
  const deviceCapabilities = useCodeMachineCapabilities(agent.deviceId, known, null, ownCapabilities === null);
  return (
    <MetaList
      className="text-xs text-muted-foreground"
      items={[
        codeModelFullName(ownCapabilities ?? deviceCapabilities, agent.model),
        agent.effort ? codeEffortLabel(agent.effort, tAgent) : null,
      ]}
    />
  );
}
