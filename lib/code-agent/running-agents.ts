import type { CodeAgentCli } from "./capabilities";
import type { CodeSession, CodeSessionOwner, CodeSessionStatus, CodeTurnKind } from "./sessions";

/**
 * Which code agents are working (MIN-1132). The computer that runs a session
 * stamps its heartbeat every minute while a turn runs or waits for an
 * answer. A session silent for longer than `CODE_AGENT_FRESH_MS` stopped
 * without saying so: its computer slept, quit or lost the network.
 */
export const CODE_AGENT_FRESH_MS = 5 * 60_000;

/** Projects one read of the working agents covers at most. */
export const CODE_RUNNING_PROJECTS_MAX = 200;

export type CodeWorkingStatus = Extract<CodeSessionStatus, "running" | "waiting_input">;

/** An agent at work, as the board cards of its issues show it. */
export interface RunningCodeAgent {
  sessionId: string;
  /** Its issue, or those its pull request is linked to. */
  issueIds: string[];
  status: CodeWorkingStatus;
  cli: CodeAgentCli;
  /** The machine it runs on, whose CLI names its model. */
  deviceId: string;
  model: string | null;
  effort: string | null;
  /** What its current turn was asked to do; null reads as work. */
  turnKind: CodeTurnKind | null;
  owner: CodeSessionOwner;
}

/** Whether a session's computer was heard from recently enough to trust its status. */
export function isCodeSessionFresh(session: Pick<CodeSession, "heartbeatAt" | "updatedAt">, now: number): boolean {
  const last = Math.max(Date.parse(session.heartbeatAt ?? "") || 0, Date.parse(session.updatedAt) || 0);
  return now - last < CODE_AGENT_FRESH_MS;
}

/** The status to show: a working session no longer heard from reads as idle. */
export function shownCodeStatus(session: Pick<CodeSession, "status" | "heartbeatAt" | "updatedAt">,
  now: number): CodeSessionStatus {
  const working = session.status === "running" || session.status === "waiting_input";
  return working && !isCodeSessionFresh(session, now) ? "idle" : session.status;
}

const NO_AGENTS: readonly RunningCodeAgent[] = [];

function sameAgents(left: readonly RunningCodeAgent[], right: readonly RunningCodeAgent[]): boolean {
  return left.length === right.length && JSON.stringify(left) === JSON.stringify(right);
}

/**
 * One list for a whole board, with notifications limited to the issues whose
 * agents changed: an agent that starts re-renders its own card only.
 */
export function createRunningAgentStore() {
  let byIssue = new Map<string, readonly RunningCodeAgent[]>();
  const listeners = new Map<string, Set<() => void>>();
  return {
    get: (issueId: string): readonly RunningCodeAgent[] => byIssue.get(issueId) ?? NO_AGENTS,
    subscribe(issueId: string, listener: () => void): () => void {
      const held = listeners.get(issueId) ?? new Set();
      listeners.set(issueId, held);
      held.add(listener);
      return () => {
        held.delete(listener);
        if (held.size === 0 && listeners.get(issueId) === held) listeners.delete(issueId);
      };
    },
    update(agents: readonly RunningCodeAgent[]): void {
      const grouped = new Map<string, RunningCodeAgent[]>();
      for (const agent of agents) {
        for (const issueId of agent.issueIds) {
          const held = grouped.get(issueId);
          if (held) held.push(agent);
          else grouped.set(issueId, [agent]);
        }
      }
      const previous = byIssue;
      const next = new Map<string, readonly RunningCodeAgent[]>();
      for (const [issueId, list] of grouped) {
        const before = previous.get(issueId);
        next.set(issueId, before && sameAgents(before, list) ? before : list);
      }
      byIssue = next;
      for (const issueId of new Set([...previous.keys(), ...next.keys()])) {
        if (previous.get(issueId) === next.get(issueId)) continue;
        for (const listener of listeners.get(issueId) ?? []) listener();
      }
    },
  };
}

export type RunningAgentStore = ReturnType<typeof createRunningAgentStore>;
