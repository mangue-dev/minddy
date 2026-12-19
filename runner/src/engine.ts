import path from "node:path";

import type { CodeEventMessage, CodeStartInput } from "@/lib/code-agent/desktop";
import { claudeAdapter } from "@/lib/code-agent/engine/claude";
import { codexAdapter } from "@/lib/code-agent/engine/codex";
import { detectCodeClis } from "@/lib/code-agent/engine/detect";
import { codeFilesStore } from "@/lib/code-agent/engine/files";
import { currentBranch, runGit, snapshotTree, treeDiff, uncommittedFiles } from "@/lib/code-agent/engine/git-state";
import { plainCodeImagePreview } from "@/lib/code-agent/engine/image-preview-plain";
import { CodeMcpAccess, type CodeMcpTeammate } from "@/lib/code-agent/engine/mcp-session";
import { opencodeAdapter } from "@/lib/code-agent/engine/opencode";
import {
  codeRepoPath, codeRepoProjects, codeRepoState, codeWorktreeStore, forgetCodeRepo, linkCodeRepo,
} from "@/lib/code-agent/engine/repo-store";
import { CodeSessionManager } from "@/lib/code-agent/engine/session-manager";
import { CodeWorktrees } from "@/lib/code-agent/engine/worktree";
import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import type { RunnerApi } from "./api";

/**
 * The code agent engine in the runner's own process (MIN-1212), wired as the
 * desktop app wires it in its main process, with the same adapters,
 * worktrees and MCP access. It answers the bridge the page uses in the
 * desktop app, so the runner drives sessions with the same shared code.
 */

export interface RunnerMachine {
  bridge: DesktopCodeBridge;
  sessions: CodeSessionManager;
}

/**
 * Whose session it is (MIN-1215): null for the machine owner's own, the
 * teammate and project for a teammate's, "unknown" when it cannot be read.
 */
async function sessionTeammate(api: RunnerApi, sessionId: string): Promise<CodeMcpTeammate | null | "unknown"> {
  try {
    const session = await api.sessionSummary(sessionId);
    // An instance from before sharing names no machine owner: its sessions are all the owner's own.
    if (session.deviceUserId === undefined || session.owner.id === session.deviceUserId) return null;
    return { sessionId, userId: session.owner.id, projectId: session.projectId };
  } catch {
    return "unknown";
  }
}

export function createRunnerMachine({ config, api }: { config: string; api: RunnerApi }): RunnerMachine {
  const store = () => codeWorktreeStore(config);
  const worktrees = new CodeWorktrees({
    repository: (projectId) => codeRepoPath(config, projectId),
    projects: () => codeRepoProjects(config),
    git: runGit,
    store: {
      worktree: (...args) => store().worktree(...args),
      setWorktree: (...args) => store().setWorktree(...args),
      sessionWorktree: (...args) => store().sessionWorktree(...args),
      setSessionWorktree: (...args) => store().setSessionWorktree(...args),
      projectWorktrees: (...args) => store().projectWorktrees(...args),
      sessionsOf: (...args) => store().sessionsOf(...args),
    },
  });
  const mcp = new CodeMcpAccess({ deviceId: () => api.deviceId, post: (url, body) => api.post(url, body) });
  const listeners = new Set<(message: CodeEventMessage) => void>();
  // One read per start, which `mcp` and `mcpAlone` share.
  const teammates = new WeakMap<CodeStartInput, ReturnType<typeof sessionTeammate>>();
  const teammateOf = (input: CodeStartInput) => {
    const known = teammates.get(input);
    if (known) return known;
    const read = sessionTeammate(api, input.sessionId);
    teammates.set(input, read);
    return read;
  };

  const sessions = new CodeSessionManager({
    adapters: { claude: claudeAdapter, codex: codexAdapter, opencode: opencodeAdapter },
    repository: (projectId) => codeRepoPath(config, projectId),
    workspace: async (input) => {
      const workspace = await worktrees.ensure(input);
      return "cwd" in workspace ? workspace.cwd : workspace;
    },
    installed: async (cli) => (await detectCodeClis()).some((status) => status.cli === cli && status.installed),
    // A teammate's conversation on this shared runner (MIN-1215) gets the
    // teammate's token, limited to the conversation's project, and none of
    // the owner's servers or connectors; a session it cannot read gets neither.
    mcp: async (input) => {
      const teammate = await teammateOf(input);
      return teammate === "unknown" ? null : mcp.server(api.origin, input.cli, teammate);
    },
    mcpAlone: async (input) => (await teammateOf(input)) !== null,
    git: { branch: currentBranch, uncommitted: uncommittedFiles, snapshot: snapshotTree, diff: treeDiff },
    files: codeFilesStore(() => path.join(config, "code-attachments")),
    preview: plainCodeImagePreview,
    deliver: (message) => {
      for (const listener of listeners) listener(message);
    },
  });

  const bridge: DesktopCodeBridge = {
    clis: (options) => detectCodeClis(options?.refresh === true),
    deviceId: async () => api.deviceId,
    capabilities: (cli, projectId) => sessions.capabilities(cli, projectId).catch(() => null),
    usage: (cli) => sessions.usage(cli).catch(() => null),
    // The runner has no window: its owner signs in on the machine, in a terminal.
    login: async () => null,
    repo: async (projectId) => codeRepoState(config, projectId),
    repoProjects: async () => codeRepoProjects(config).filter((projectId) => codeRepoPath(config, projectId) !== null),
    chooseRepo: async () => ({ status: "cancelled" }),
    forgetRepo: async (projectId) => forgetCodeRepo(config, projectId),
    start: (input) => sessions.start(input),
    send: (input) => sessions.send(input),
    interrupt: (sessionId) => sessions.interrupt(sessionId),
    respond: (input) => sessions.respond(input),
    live: async () => sessions.live(),
    attach: async (sessionId, afterSeq) => sessions.attach(sessionId, afterSeq),
    close: (sessionId) => sessions.close(sessionId),
    worktrees: (options) => worktrees.list({ size: options?.size === true, inUse: (cwd) => sessions.inUse(cwd) }),
    removeWorktrees: (input) => worktrees.removeMany(input, {
      release: (cwd) => sessions.release(cwd),
      inUse: (cwd) => sessions.inUse(cwd),
    }),
    onEvent: (handler) => {
      listeners.add(handler);
      return () => listeners.delete(handler);
    },
  };
  return { bridge, sessions };
}

/** Links an existing folder to a project, as `minddy-runner repo add` does. */
export { linkCodeRepo };
