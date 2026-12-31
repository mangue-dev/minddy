import type { CodeAgentCapabilities, CodeAgentCli } from "@/lib/code-agent/capabilities";
import type {
  CodeAccountRef, CodeAgentAdded, CodeCliStatus, CodeFolderAnswer, CodeLoginResult, CodeRepoChoice, CodeRepoState, CodeWorktreeRemoval, CodeWorktreeRemoveInput,
  CodeTerminalInput, CodeWorktreeSummary,
} from "@/lib/code-agent/desktop";
import type { CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import { isAcpCli } from "@/lib/code-agent/acp-profiles";
import type { CodeCliUsage } from "@/lib/code-agent/usage";
import type { DesktopIpcHandlers } from "@/lib/desktop/ipc-main";
import type { CodeSessionManager } from "@/lib/code-agent/engine/session-manager";

interface CodeDependencies {
  detect: (refresh: boolean) => Promise<CodeCliStatus[]>;
  deviceId: () => string;
  login: (cli: CodeAgentCli, accountId: string | null) => Promise<CodeLoginResult | null>;
  addAccount: (cli: CodeAgentCli, name: string) => string | null;
  renameAccount: (account: CodeAccountRef, name: string) => boolean;
  removeAccount: (account: CodeAccountRef) => Promise<boolean>;
  /** Whether this computer has the program of an agent to add. */
  agentFound: (agent: CustomAgentCommand) => Promise<boolean>;
  /** Shows the command in a native dialog: the page that asks comes from the server. */
  confirmAgent: (name: string, agent: CustomAgentCommand) => Promise<boolean>;
  addAgent: (name: string, agent: CustomAgentCommand) => string | null;
  repoState: (projectId: string) => CodeRepoState | null;
  repoProjects: () => string[];
  /** Shows the native folder dialog; resolves to the picked folder or null. */
  pickFolder: () => Promise<string | null>;
  linkRepo: (projectId: string, picked: string | null) => Promise<CodeRepoChoice>;
  /** A folder's subfolders, names only; null is the home folder. */
  listFolders: (path: string | null) => Promise<CodeFolderAnswer>;
  forgetRepo: (projectId: string) => void;
  sessions: Pick<CodeSessionManager,
    "capabilities" | "usage" | "start" | "send" | "interrupt" | "respond" | "setPermissionMode" | "stopCommand" | "live" | "attach" | "close" | "deleteSession">;
  /** Whether a session was started from the selected server, or not started yet. */
  ownSession: (sessionId: string) => boolean;
  /** The folder a conversation works in, or null when it is not on this computer. */
  sessionFolder: (input: CodeTerminalInput) => string | null;
  /** Opens the system's terminal there; false when none could be. */
  openTerminal: (folder: string) => Promise<boolean>;
  worktrees: (size: boolean) => Promise<CodeWorktreeSummary[]>;
  removeWorktrees: (input: CodeWorktreeRemoveInput) => Promise<CodeWorktreeRemoval[]>;
}

type CodeChannel =
  | "minddy:code:clis"
  | "minddy:code:device"
  | "minddy:code:capabilities"
  | "minddy:code:usage"
  | "minddy:code:login"
  | "minddy:code:accounts:add"
  | "minddy:code:accounts:rename"
  | "minddy:code:accounts:remove"
  | "minddy:code:agents:add"
  | "minddy:code:repo:get"
  | "minddy:code:repo:projects"
  | "minddy:code:repo:choose"
  | "minddy:code:repo:forget"
  | "minddy:code:folders:list"
  | "minddy:code:repo:link"
  | "minddy:code:start"
  | "minddy:code:send"
  | "minddy:code:interrupt"
  | "minddy:code:respond"
  | "minddy:code:permission-mode"
  | "minddy:code:stop-command"
  | "minddy:code:terminal"
  | "minddy:code:live"
  | "minddy:code:attach"
  | "minddy:code:close"
  | "minddy:code:delete-session"
  | "minddy:code:worktrees:list"
  | "minddy:code:worktrees:remove";

/**
 * The code agent's channels (MIN-1132), for pages of the selected server. The
 * binary, its arguments and the folder it runs in are decided here. The only
 * paths that cross them are folders of minddy's folder browser (MIN-1212):
 * listed by their subfolders' names, never their files, and linked only as
 * the top of the git repository holding them.
 */
export function codeHandlers<E>(deps: CodeDependencies): Pick<DesktopIpcHandlers<E>, CodeChannel> {
  return {
    "minddy:code:clis": async (_event, refresh, all) => {
      const statuses = await deps.detect(refresh);
      return all ? statuses : statuses.filter(({ cli }) => !isAcpCli(cli));
    },
    "minddy:code:device": () => {
      try {
        return deps.deviceId();
      } catch {
        return null;
      }
    },
    "minddy:code:capabilities": async (_event, cli, projectId, accountId): Promise<CodeAgentCapabilities | null> => {
      try {
        return await deps.sessions.capabilities(cli, projectId, accountId);
      } catch {
        return null;
      }
    },
    "minddy:code:usage": async (_event, cli, accountId): Promise<CodeCliUsage | null> => {
      try {
        return await deps.sessions.usage(cli, accountId);
      } catch {
        return null;
      }
    },
    "minddy:code:login": async (_event, cli, accountId) => {
      try {
        return await deps.login(cli, accountId);
      } catch {
        return null;
      }
    },
    "minddy:code:accounts:add": (_event, { cli, name }) => {
      // An agent has a command, which this channel does not carry.
      if (cli === "acp") return null;
      try {
        return deps.addAccount(cli, name);
      } catch {
        return null;
      }
    },
    "minddy:code:accounts:rename": (_event, { name, ...account }) => {
      try {
        return deps.renameAccount(account, name);
      } catch {
        return false;
      }
    },
    "minddy:code:accounts:remove": async (_event, account) => {
      try {
        return await deps.removeAccount(account);
      } catch {
        return false;
      }
    },
    "minddy:code:agents:add": async (_event, { name, agent }): Promise<CodeAgentAdded> => {
      try {
        if (!await deps.agentFound(agent)) return { status: "failed", reason: "not_found" };
        if (!await deps.confirmAgent(name, agent)) return { status: "cancelled" };
        const id = deps.addAgent(name, agent);
        return id ? { status: "added", id } : { status: "failed", reason: "failed" };
      } catch {
        return { status: "failed", reason: "failed" };
      }
    },
    "minddy:code:repo:get": (_event, projectId) => deps.repoState(projectId),
    "minddy:code:repo:projects": () => {
      try {
        return deps.repoProjects();
      } catch {
        return [];
      }
    },
    "minddy:code:repo:choose": async (_event, projectId) => deps.linkRepo(projectId, await deps.pickFolder()),
    "minddy:code:repo:forget": (_event, projectId) => deps.forgetRepo(projectId),
    "minddy:code:folders:list": async (_event, path): Promise<CodeFolderAnswer> => {
      try {
        return await deps.listFolders(path);
      } catch {
        return { status: "failed", reason: "failed" };
      }
    },
    "minddy:code:repo:link": (_event, projectId, path) => deps.linkRepo(projectId, path),
    "minddy:code:start": (_event, input) => deps.ownSession(input.sessionId)
      ? deps.sessions.start(input) : { ok: false, reason: "failed" },
    "minddy:code:send": (_event, input) => deps.ownSession(input.sessionId) && deps.sessions.send(input),
    "minddy:code:interrupt": (_event, sessionId) => deps.ownSession(sessionId) && deps.sessions.interrupt(sessionId),
    "minddy:code:respond": (_event, input) => deps.ownSession(input.sessionId) && deps.sessions.respond(input),
    "minddy:code:permission-mode": (_event, input) => deps.ownSession(input.sessionId)
      ? deps.sessions.setPermissionMode(input) : "refused",
    "minddy:code:stop-command": (_event, input) => deps.ownSession(input.sessionId) && deps.sessions.stopCommand(input),
    "minddy:code:terminal": async (_event, input) => {
      if (!deps.ownSession(input.sessionId)) return "failed";
      try {
        const folder = deps.sessionFolder(input);
        if (!folder) return "no_folder";
        return await deps.openTerminal(folder) ? "opened" : "failed";
      } catch {
        return "failed";
      }
    },
    "minddy:code:live": () => deps.sessions.live().filter(deps.ownSession),
    "minddy:code:attach": (_event, input) => deps.ownSession(input.sessionId)
      ? deps.sessions.attach(input.sessionId, input.afterSeq) : null,
    "minddy:code:close": async (_event, sessionId) => {
      if (deps.ownSession(sessionId)) await deps.sessions.close(sessionId);
    },
    "minddy:code:delete-session": (_event, deletion) => deps.ownSession(deletion.sessionId) && deps.sessions.deleteSession(deletion),
    "minddy:code:worktrees:list": async (_event, input) => {
      try {
        return await deps.worktrees(input.size);
      } catch {
        return [];
      }
    },
    "minddy:code:worktrees:remove": async (_event, input): Promise<CodeWorktreeRemoval[]> => {
      try {
        return await deps.removeWorktrees(input);
      } catch (error) {
        const message = error instanceof Error ? error.message.slice(0, 2_000) : undefined;
        return input.ids.map((id) => ({ id, status: "failed" as const, ...(message ? { message } : {}) }));
      }
    },
  };
}
