"use client";

import { useTranslations } from "next-intl";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { MetaList } from "@/components/ui/meta-list";
import { UserAvatar } from "@/components/user-avatar";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { RunningCodeAgent } from "@/lib/code-agent/running-agents";
import { codeEffortLabel } from "@/lib/reasoning-labels";
import { cn } from "@/lib/utils";

/** Avatars shown on a card; the tooltip names every agent. */
const AVATARS_MAX = 3;

/**
 * The code agents at work on an issue (MIN-1132): the avatar of each owner,
 * stacked, with a dot that pulses while an agent works and stands still while
 * one waits for an answer. The tooltip says whose they are, and the CLI,
 * model and reasoning of each.
 */
export function RunningAgentsBadge({ agents }: { agents: readonly RunningCodeAgent[] }) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  if (agents.length === 0) return null;

  const sentence = (agent: RunningCodeAgent) =>
    t(agent.status === "waiting_input" ? "agentWaiting" : "agentWorking", { name: agent.owner.name });
  const owners = [...new Map(agents.map((agent) => [agent.owner.id, agent.owner])).values()].slice(0, AVATARS_MAX);
  // An agent that waits holds its work up: it decides the dot.
  const waiting = agents.some((agent) => agent.status === "waiting_input");
  const dot = waiting ? "bg-warning-strong" : "bg-success";

  return (
    <AppTooltip
      label={
        <span className="flex flex-col gap-1.5">
          {agents.map((agent) => (
            <span key={agent.sessionId} className="flex flex-col">
              <span>{sentence(agent)}</span>
              <MetaList
                className="text-muted-foreground"
                items={[
                  CODE_AGENT_CLI_LABELS[agent.cli],
                  agent.model,
                  agent.effort ? codeEffortLabel(agent.effort, tAgent) : null,
                ]}
              />
            </span>
          ))}
        </span>
      }
    >
      <span role="img" aria-label={agents.map(sentence).join(", ")} className="relative flex shrink-0">
        <span className="flex items-center -space-x-1.5">
          {owners.map((owner) => (
            <UserAvatar key={owner.id} seed={owner.avatarSeed} alt="" className="size-4 ring-2 ring-(--card-fill)" />
          ))}
        </span>
        <span className="absolute -right-0.5 -bottom-0.5 flex size-2 rounded-full ring-2 ring-(--card-fill)">
          {waiting ? null : <span className={cn("absolute inset-0 animate-ping rounded-full opacity-75", dot)} />}
          <span className={cn("relative size-2 rounded-full", dot)} />
        </span>
      </span>
    </AppTooltip>
  );
}
