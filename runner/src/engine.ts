import path from "node:path";

import {
  codeFolderSessionId, parseCodePermissionModeInput, parseCodeRespondInput, parseCodeSendInput, parseCodeSessionDeletion, parseCodeStartInput, parseCodeStopCommandInput, type CodeEventMessage, type CodeStartInput,
} from "@/lib/code-agent/desktop";
import { openCodeAccount } from "@/lib/code-agent/engine/accounts";
import { acpAdapters } from "@/lib/code-agent/engine/acp";
import { claudeAdapter } from "@/lib/code-agent/engine/claude";
import { codexAdapter } from "@/lib/code-agent/engine/codex";
import { detectCodeClis } from "@/lib/code-agent/engine/detect";
import { codeFilesStore } from "@/lib/code-agent/engine/files";
import { gitHead, gitRemotes, isGitFolder, runGit, snapshotTree, treeDiff, uncommittedFiles, workedBranches } from "@/lib/code-agent/engine/git-state";
import { plainCodeImagePreview } from "@/lib/code-agent/engine/image-preview-plain";
import { CodeMcpAccess, type CodeMcpRunnerSession } from "@/lib/code-agent/engine/mcp-session";
import { opencodeAdapter } from "@/lib/code-agent/engine/opencode";
import { codeOwnFolders } from "@/lib/code-agent/engine/own-folder";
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

/** The runner looks at its CLIs every minute: one that must start to say it is signed in is asked this rarely. */
const SIGN_IN_KEPT_MS = 10 * 60_000;

export interface RunnerMachine {
  bridge: DesktopCodeBridge;
  sessions: CodeSessionManager;
}

/**
 * Whose session it is (MIN-1215), and in which project if any: the machine owner's
 * own or a teammate's. Null when it cannot be read.
 */
async function sessionStarter(api: RunnerApi, sessionId: string):
  Promise<(CodeMcpRunnerSession & { teammate: boolean }) | null> {
  try {
    const { session } = await api.sessionSummary(sessionId);
    return {
      sessionId, userId: session.owner.id, projectId: session.projectId, teammate: session.owner.id !== session.deviceUserId,
    };
  } catch {
    return null;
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
  const starters = new WeakMap<CodeStartInput, ReturnType<typeof sessionStarter>>();
  const starterOf = (input: CodeStartInput) => {
    const known = starters.get(input);
    if (known) return known;
    const read = sessionStarter(api, input.sessionId);
    starters.set(input, read);
    return read;
  };

  // The folders of the conversations without a project's folder (MIN-1308); those nothing was written in go away.
  const folders = codeOwnFolders(() => path.join(config, "code-conversations"));
  void folders.prune();

  const sessions = new CodeSessionManager({
    adapters: { claude: claudeAdapter, codex: codexAdapter, opencode: opencodeAdapter, ...acpAdapters },
    repository: (projectId) => codeRepoPath(config, projectId),
    workspace: async (input) => {
      const workspace = await worktrees.ensure(input);
      return "cwd" in workspace ? workspace.cwd : workspace;
    },
    ownFolder: (input) => folders.prepare(codeFolderSessionId(input)),
    installed: async (cli) => (await detectCodeClis()).some((status) => status.cli === cli && status.installed),
    account: openCodeAccount,
    // What a repository holds for its agent loads, as in the desktop app (MIN-1345).
    unattended: true,
    // A teammate's conversation on this shared runner (MIN-1215) gets the
    // teammate's token, limited to the conversation's project, and none of
    // the owner's servers or connectors; a session it cannot read gets neither.
    // The instance limits the owner's token as well once the machine was
    // shared: a teammate's agent could have read it here (MIN-1275).
    mcp: async (input) => {
      const starter = await starterOf(input);
      return starter ? mcp.server(api.origin, input.cli, starter) : null;
    },
    mcpAlone: async (input) => (await starterOf(input))?.teammate !== false,
    git: { isRepository: isGitFolder, head: gitHead, uncommitted: uncommittedFiles, remotes: gitRemotes, worked: workedBranches, snapshot: snapshotTree, diff: treeDiff },
    files: codeFilesStore(() => path.join(config, "code-attachments")),
    preview: plainCodeImagePreview,
    deliver: (message) => {
      for (const listener of listeners) listener(message);
    },
  });

  const bridge: DesktopCodeBridge = {
    clis: (options) => detectCodeClis(options?.refresh === true, SIGN_IN_KEPT_MS),
    deviceId: async () => api.deviceId,
    capabilities: (cli, projectId, accountId = null) => sessions.capabilities(cli, projectId, accountId).catch(() => null),
    usage: (cli, accountId = null) => sessions.usage(cli, accountId).catch(() => null),
    // The runner has no window: its owner signs in on the machine, in a terminal.
    login: async () => null,
    // Nor adds or removes accounts elsewhere than there (accounts.ts).
    accounts: { add: async () => null, rename: async () => false, remove: async () => false },
    repo: async (projectId) => codeRepoState(config, projectId),
    repoProjects: async () => codeRepoProjects(config).filter((projectId) => codeRepoPath(config, projectId) !== null),
    chooseRepo: async () => ({ status: "cancelled" }),
    forgetRepo: async (projectId) => forgetCodeRepo(config, projectId),
    withoutFolder: true,
    sideChat: true,
    neverAsks: true,
    // What the instance sent is checked as the desktop app checks its page (MIN-1275).
    start: async (input) => {
      const parsed = parseCodeStartInput(input);
      return parsed ? sessions.start(parsed) : { ok: false, reason: "failed" };
    },
    send: async (input) => {
      const parsed = parseCodeSendInput(input);
      return parsed ? sessions.send(parsed) : false;
    },
    interrupt: (sessionId) => sessions.interrupt(sessionId),
    respond: async (input) => {
      const parsed = parseCodeRespondInput(input);
      return parsed ? sessions.respond(parsed) : false;
    },
    setPermissionMode: async (input) => {
      const parsed = parseCodePermissionModeInput(input);
      return parsed ? sessions.setPermissionMode(parsed) : "refused";
    },
    stopCommand: async (input) => {
      const parsed = parseCodeStopCommandInput(input);
      return parsed ? sessions.stopCommand(parsed) : false;
    },
    live: async () => sessions.live(),
    attach: async (sessionId, afterSeq) => sessions.attach(sessionId, afterSeq),
    close: (sessionId) => sessions.close(sessionId),
    deleteSession: async (deletion) => {
      const parsed = parseCodeSessionDeletion(deletion);
      return parsed ? sessions.deleteSession(parsed) : false;
    },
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
